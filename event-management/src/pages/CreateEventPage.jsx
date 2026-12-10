import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { createDefaultFormSchema, createDefaultLandingPageConfig } from '../lib/defaults'
import { EventForm } from '../components/events/EventForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

export function CreateEventPage() {
  const { user, organization } = useAuth()
  const navigate = useNavigate()

  const handleCreate = async (values) => {
    const landingPageConfig = createDefaultLandingPageConfig(values)
    const formSchema = createDefaultFormSchema()

    const { data: eventData, error: insertError } = await supabase
      .from('events')
      .insert({
        organization_id: user.id,
        slug: values.slug,
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category,
        event_date: values.event_date,
        start_time: values.start_time,
        end_time: values.end_time,
        mode: values.mode,
        venue_name: values.venue_name?.trim() || null,
        venue_address: values.venue_address?.trim() || null,
        meeting_url: values.meeting_url?.trim() || null,
        organizer_name: values.organizer_name.trim(),
        contact_email: values.contact_email.trim(),
        contact_phone: values.contact_phone?.trim() || null,
        banner_url: values.banner_url,
        logo_url: values.logo_url,
        status: 'draft',
        landing_page_config: landingPageConfig,
        form_schema: formSchema,
      })
      .select()
      .single()

    if (insertError) {
      if (insertError.code === '23505') {
        throw new Error('This URL slug is already taken. Please choose a different slug.')
      }
      throw insertError
    }

    // Seed a default free General Admission ticket category
    await supabase.from('ticket_categories').insert({
      event_id: eventData.id,
      name: 'General Admission',
      description: 'Standard free entry pass',
      quantity: 100,
      sort_order: 0,
      is_active: true,
    })

    navigate(`/events/${eventData.id}/builder`)
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>Create New Event</CardTitle>
          <CardDescription>
            Enter your event details and media. Next, you can customize the landing page,
            registration form, and ticket categories.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EventForm
            organization={organization}
            userId={user?.id}
            onSubmit={handleCreate}
            submitLabel="Create Event & Open Builder"
          />
        </CardContent>
      </Card>
    </div>
  )
}
