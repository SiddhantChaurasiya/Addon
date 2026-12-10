import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { registrationCode } = req.body || {}
  if (!registrationCode) {
    return res.status(400).json({ error: 'registrationCode is required' })
  }

  const resendApiKey = process.env.RESEND_API_KEY
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'EventForge <onboarding@resend.dev>'
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!resendApiKey || !supabaseUrl || !serviceRoleKey) {
    return res.status(200).json({
      sent: false,
      warning: 'Email service not configured on server.',
    })
  }

  try {
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    const { data: reg, error: fetchError } = await supabaseAdmin
      .from('registrations')
      .select(
        'id, registration_code, participant_name, participant_email, email_sent, ticket_categories(name), events(title, event_date, start_time, end_time, mode, venue_name, meeting_url, organizer_name, contact_email)'
      )
      .eq('registration_code', registrationCode)
      .maybeSingle()

    if (fetchError || !reg) {
      return res.status(404).json({ error: 'Registration not found' })
    }

    if (reg.email_sent) {
      return res.status(200).json({ sent: true, alreadySent: true })
    }

    const ev = reg.events
    const ticketName = reg.ticket_categories?.name || 'General'

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #2563eb;">Registration Confirmed!</h2>
        <p>Hi ${reg.participant_name},</p>
        <p>Your registration for <strong>${ev?.title || 'the event'}</strong> is confirmed.</p>
        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
          <p style="margin: 0 0 8px;"><strong>Registration ID:</strong> ${reg.registration_code}</p>
          <p style="margin: 0 0 8px;"><strong>Ticket Category:</strong> ${ticketName}</p>
          <p style="margin: 0 0 8px;"><strong>Date:</strong> ${ev?.event_date || ''} (${ev?.start_time || ''} - ${ev?.end_time || ''})</p>
          ${ev?.venue_name ? `<p style="margin: 0 0 8px;"><strong>Venue:</strong> ${ev.venue_name}</p>` : ''}
          ${ev?.meeting_url ? `<p style="margin: 0;"><strong>Meeting Link:</strong> ${ev.meeting_url}</p>` : ''}
        </div>
        <p style="font-size: 13px; color: #475569;">
          Organized by ${ev?.organizer_name || 'Event Organizer'} (${ev?.contact_email || ''})
        </p>
      </div>
    `

    const resendResp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [reg.participant_email],
        subject: `Registration Confirmed: ${ev?.title || 'Event'} (${reg.registration_code})`,
        html,
      }),
    })

    if (!resendResp.ok) {
      const errBody = await resendResp.text()
      return res.status(200).json({
        sent: false,
        warning: `Resend rejected email: ${errBody}`,
      })
    }

    await supabaseAdmin
      .from('registrations')
      .update({ email_sent: true })
      .eq('id', reg.id)

    return res.status(200).json({ sent: true })
  } catch (err) {
    return res.status(200).json({
      sent: false,
      warning: err.message || 'Email delivery failed.',
    })
  }
}
