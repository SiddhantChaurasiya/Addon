import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Calendar, CheckCircle2, Loader2, Mail, MapPin, Ticket } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { formatDate, formatTime } from '../lib/utils'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'

export function RegistrationConfirmationPage() {
  const { slug, registrationCode } = useParams()
  const location = useLocation()
  const [confirmation, setConfirmation] = useState(location.state?.confirmation || null)
  const [loading, setLoading] = useState(!location.state?.confirmation)
  const [error, setError] = useState('')

  useEffect(() => {
    if (confirmation) return

    async function fetchConfirmation() {
      setLoading(true)
      const { data, error: rpcErr } = await supabase.rpc(
        'get_registration_confirmation',
        { p_registration_code: registrationCode }
      )
      if (rpcErr || !data) {
        setError(rpcErr?.message || 'Registration not found.')
      } else {
        setConfirmation(data)
      }
      setLoading(false)
    }

    fetchConfirmation()
  }, [registrationCode, confirmation])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading confirmation...
      </div>
    )
  }

  if (error || !confirmation) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Confirmation Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">{error || 'Invalid registration code.'}</p>
        <Link to={`/event/${slug}`} className="mt-4">
          <Button variant="outline">Back to Event</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <Card className="w-full max-w-xl">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl">Registration Confirmed!</CardTitle>
          <CardDescription>
            Thank you, {confirmation.participant_name}. Your spot is reserved.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Unique Registration ID
            </p>
            <p className="mt-1 text-2xl font-bold font-mono text-slate-900">
              {confirmation.registration_code}
            </p>
          </div>

          <div className="space-y-3 text-sm text-slate-700">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Event</span>
              <span className="font-semibold text-slate-900">{confirmation.event_title}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Ticket className="h-4 w-4" />
                Ticket Category
              </span>
              <Badge>{confirmation.ticket_name}</Badge>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                Date &amp; Time
              </span>
              <span>
                {formatDate(confirmation.event_date)} • {formatTime(confirmation.start_time)}
              </span>
            </div>
            {confirmation.venue_name && (
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  Venue
                </span>
                <span>{confirmation.venue_name}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Mail className="h-4 w-4" />
                Confirmation Email
              </span>
              <span className="text-xs font-medium text-slate-600">
                {confirmation.email_sent
                  ? `Sent to ${confirmation.participant_email}`
                  : `Registered for ${confirmation.participant_email}`}
              </span>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <Link to={`/event/${slug}`}>
              <Button variant="outline">Back to Event Page</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
