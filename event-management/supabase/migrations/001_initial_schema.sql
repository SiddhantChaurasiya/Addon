-- =============================================================================
-- Event Management & Registration Platform - Initial Schema, RLS, Storage, RPCs
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  email text NOT NULL CHECK (char_length(trim(email)) > 0),
  phone text,
  logo_url text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text NOT NULL CHECK (char_length(trim(title)) > 0),
  description text,
  category text NOT NULL DEFAULT 'Conference',
  event_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  mode text NOT NULL DEFAULT 'offline' CHECK (mode IN ('online', 'offline', 'hybrid')),
  venue_name text,
  venue_address text,
  meeting_url text,
  organizer_name text NOT NULL CHECK (char_length(trim(organizer_name)) > 0),
  contact_email text NOT NULL CHECK (char_length(trim(contact_email)) > 0),
  contact_phone text,
  banner_url text,
  logo_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed', 'cancelled')),
  max_registrations integer CHECK (max_registrations IS NULL OR max_registrations > 0),
  registration_start timestamptz,
  registration_end timestamptz,
  landing_page_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  form_schema jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ticket_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  description text,
  quantity integer NOT NULL CHECK (quantity >= 0),
  registered_count integer NOT NULL DEFAULT 0 CHECK (registered_count >= 0 AND registered_count <= quantity),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_code text NOT NULL UNIQUE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_category_id uuid NOT NULL REFERENCES public.ticket_categories(id) ON DELETE RESTRICT,
  participant_name text NOT NULL CHECK (char_length(trim(participant_name)) > 0),
  participant_email text NOT NULL CHECK (char_length(trim(participant_email)) > 0),
  participant_phone text,
  form_responses jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  email_sent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_events_organization_id ON public.events(organization_id);
CREATE INDEX IF NOT EXISTS idx_events_slug ON public.events(slug);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);
CREATE INDEX IF NOT EXISTS idx_ticket_categories_event_id ON public.ticket_categories(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_event_id ON public.registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_ticket_category_id ON public.registrations(ticket_category_id);
CREATE INDEX IF NOT EXISTS idx_registrations_created_at ON public.registrations(created_at DESC);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ticket_categories_updated_at ON public.ticket_categories;
CREATE TRIGGER trg_ticket_categories_updated_at
  BEFORE UPDATE ON public.ticket_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

-- Organizations policies
DROP POLICY IF EXISTS orgs_select_own ON public.organizations;
CREATE POLICY orgs_select_own ON public.organizations
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS orgs_insert_own ON public.organizations;
CREATE POLICY orgs_insert_own ON public.organizations
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS orgs_update_own ON public.organizations;
CREATE POLICY orgs_update_own ON public.organizations
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Events policies
DROP POLICY IF EXISTS events_owner_all ON public.events;
CREATE POLICY events_owner_all ON public.events
  FOR ALL TO authenticated
  USING (auth.uid() = organization_id)
  WITH CHECK (auth.uid() = organization_id);

DROP POLICY IF EXISTS events_public_read ON public.events;
CREATE POLICY events_public_read ON public.events
  FOR SELECT TO anon, authenticated
  USING (status IN ('published', 'closed'));

-- Ticket Categories policies
DROP POLICY IF EXISTS tickets_owner_all ON public.ticket_categories;
CREATE POLICY tickets_owner_all ON public.ticket_categories
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = ticket_categories.event_id
        AND e.organization_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = ticket_categories.event_id
        AND e.organization_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS tickets_public_read ON public.ticket_categories;
CREATE POLICY tickets_public_read ON public.ticket_categories
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = ticket_categories.event_id
        AND e.status IN ('published', 'closed')
    )
  );

-- Registrations policies (no direct public insert/select; handled via RPCs)
DROP POLICY IF EXISTS registrations_owner_select ON public.registrations;
CREATE POLICY registrations_owner_select ON public.registrations
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = registrations.event_id
        AND e.organization_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS registrations_owner_update ON public.registrations;
CREATE POLICY registrations_owner_update ON public.registrations
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = registrations.event_id
        AND e.organization_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = registrations.event_id
        AND e.organization_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 3. Storage Buckets & Policies
-- -----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('org-logos', 'org-logos', true),
  ('event-media', 'event-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS media_public_read ON storage.objects;
CREATE POLICY media_public_read ON storage.objects
  FOR SELECT TO public
  USING (bucket_id IN ('org-logos', 'event-media'));

DROP POLICY IF EXISTS media_owner_insert ON storage.objects;
CREATE POLICY media_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('org-logos', 'event-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS media_owner_update ON storage.objects;
CREATE POLICY media_owner_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('org-logos', 'event-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS media_owner_delete ON storage.objects;
CREATE POLICY media_owner_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('org-logos', 'event-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- -----------------------------------------------------------------------------
-- 4. Atomic Registration & Confirmation RPCs
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.register_participant(
  p_event_id uuid,
  p_ticket_category_id uuid,
  p_participant_name text,
  p_participant_email text,
  p_participant_phone text DEFAULT NULL,
  p_form_responses jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.events%ROWTYPE;
  v_ticket public.ticket_categories%ROWTYPE;
  v_total_confirmed integer;
  v_field jsonb;
  v_field_key text;
  v_field_val jsonb;
  v_code text;
  v_reg_id uuid;
  v_created_at timestamptz;
BEGIN
  -- 1. Lock the event row to serialize concurrent capacity checks
  SELECT * INTO v_event
  FROM public.events
  WHERE id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_event.status <> 'published' THEN
    RAISE EXCEPTION 'Registrations are currently closed for this event.' USING ERRCODE = 'P0001';
  END IF;

  IF v_event.registration_start IS NOT NULL AND now() < v_event.registration_start THEN
    RAISE EXCEPTION 'Registration has not opened yet.' USING ERRCODE = 'P0001';
  END IF;

  IF v_event.registration_end IS NOT NULL AND now() > v_event.registration_end THEN
    RAISE EXCEPTION 'Registration deadline has passed.' USING ERRCODE = 'P0001';
  END IF;

  -- 2. Check event-wide capacity limit if configured
  IF v_event.max_registrations IS NOT NULL THEN
    SELECT count(*) INTO v_total_confirmed
    FROM public.registrations
    WHERE event_id = p_event_id
      AND status = 'confirmed';

    IF v_total_confirmed >= v_event.max_registrations THEN
      RAISE EXCEPTION 'This event has reached its maximum registration limit.' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- 3. Lock and validate ticket category
  SELECT * INTO v_ticket
  FROM public.ticket_categories
  WHERE id = p_ticket_category_id
    AND event_id = p_event_id
    AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected ticket category is unavailable.' USING ERRCODE = 'P0002';
  END IF;

  IF v_ticket.registered_count >= v_ticket.quantity THEN
    RAISE EXCEPTION 'The selected ticket category is sold out.' USING ERRCODE = 'P0001';
  END IF;

  -- 4. Validate participant name & email
  IF p_participant_name IS NULL OR char_length(trim(p_participant_name)) = 0 THEN
    RAISE EXCEPTION 'Participant name is required.' USING ERRCODE = '22023';
  END IF;

  IF p_participant_email IS NULL OR trim(p_participant_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'A valid email address is required.' USING ERRCODE = '22023';
  END IF;

  -- 5. Validate required dynamic fields from form_schema
  IF jsonb_typeof(v_event.form_schema) = 'array' THEN
    FOR v_field IN SELECT * FROM jsonb_array_elements(v_event.form_schema)
    LOOP
      IF COALESCE((v_field->>'required')::boolean, false) THEN
        v_field_key := v_field->>'key';
        v_field_val := p_form_responses -> v_field_key;

        IF v_field_val IS NULL
           OR v_field_val = 'null'::jsonb
           OR (jsonb_typeof(v_field_val) = 'string' AND char_length(trim(v_field_val #>> '{}')) = 0)
           OR (jsonb_typeof(v_field_val) = 'array' AND jsonb_array_length(v_field_val) = 0) THEN
          RAISE EXCEPTION 'Missing required field: %', COALESCE(v_field->>'label', v_field_key) USING ERRCODE = '22023';
        END IF;
      END IF;
    END LOOP;
  END IF;

  -- 6. Generate unique registration code
  v_code := 'REG-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  -- 7. Insert registration and increment ticket count atomically
  INSERT INTO public.registrations (
    registration_code,
    event_id,
    ticket_category_id,
    participant_name,
    participant_email,
    participant_phone,
    form_responses,
    status
  ) VALUES (
    v_code,
    p_event_id,
    p_ticket_category_id,
    trim(p_participant_name),
    lower(trim(p_participant_email)),
    NULLIF(trim(COALESCE(p_participant_phone, '')), ''),
    COALESCE(p_form_responses, '{}'::jsonb),
    'confirmed'
  )
  RETURNING id, created_at INTO v_reg_id, v_created_at;

  UPDATE public.ticket_categories
  SET registered_count = registered_count + 1
  WHERE id = p_ticket_category_id;

  RETURN jsonb_build_object(
    'registration_id', v_reg_id,
    'registration_code', v_code,
    'event_id', v_event.id,
    'event_title', v_event.title,
    'event_slug', v_event.slug,
    'event_date', v_event.event_date,
    'start_time', v_event.start_time,
    'end_time', v_event.end_time,
    'mode', v_event.mode,
    'venue_name', v_event.venue_name,
    'venue_address', v_event.venue_address,
    'meeting_url', v_event.meeting_url,
    'ticket_name', v_ticket.name,
    'participant_name', trim(p_participant_name),
    'participant_email', lower(trim(p_participant_email)),
    'created_at', v_created_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_participant(uuid, uuid, text, text, text, jsonb) TO anon, authenticated;

-- Confirmation lookup RPC (scoped to a single registration_code)
CREATE OR REPLACE FUNCTION public.get_registration_confirmation(p_registration_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'registration_code', r.registration_code,
    'status', r.status,
    'email_sent', r.email_sent,
    'created_at', r.created_at,
    'participant_name', r.participant_name,
    'participant_email', r.participant_email,
    'ticket_name', tc.name,
    'event_title', e.title,
    'event_slug', e.slug,
    'event_date', e.event_date,
    'start_time', e.start_time,
    'end_time', e.end_time,
    'mode', e.mode,
    'venue_name', e.venue_name,
    'venue_address', e.venue_address,
    'meeting_url', e.meeting_url,
    'organizer_name', e.organizer_name,
    'contact_email', e.contact_email
  ) INTO v_result
  FROM public.registrations r
  JOIN public.ticket_categories tc ON tc.id = r.ticket_category_id
  JOIN public.events e ON e.id = r.event_id
  WHERE r.registration_code = p_registration_code;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_registration_confirmation(text) TO anon, authenticated;
