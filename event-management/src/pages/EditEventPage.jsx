import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { EventWorkspaceNav } from '../components/layout/EventWorkspaceNav'
import { EventForm } from '../components/events/EventForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

export function EditEventPage() {
  const { id } = useParams()
  const { user, organization } = useAuth()
  const navigate = useNavigate()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data, error: fetchError } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .eq('organization_id', user.id)
        .maybeSingle()

      if (fetchError) setError(fetchError.message)
      else if (!data) setError('Event not found.')
      else setEvent(data)
      setLoading(false)
    }
    if (user?.id) load()
  }, [id, user?.id])

  const handleUpdate = async (values) => {
    const { error: updateError } = await supabase
      .from('events')
      .update({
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
      })
      .eq('id', id)
      .eq('organization_id', user.id)

    if (updateError) {
      if (updateError.code === '23505') {
        throw new Error('This URL slug is already taken. Please choose another.')
      }
      throw updateError
    }

    navigate(`/events/${id}`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading event...
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || 'Event not found.'}
      </div>
    )
  }

  return (
    <div>
      <EventWorkspaceNav event={event} />
      <Card className="mx-auto max-w-4xl">
        <CardHeader>
          <CardTitle>Edit Event Details</CardTitle>
          <CardDescription>Update basic information, schedule, venue, and media.</CardDescription>
        </CardHeader>
        <CardContent>
          <EventForm
            initialData={event}
            organization={organization}
            userId={user.id}
            onSubmit={handleUpdate}
            submitLabel="Save Changes"
          />
        </CardContent>
      </Card>
    </div>
  )
}
