import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Copy,
  Check,
  Globe,
  Lock,
  Loader2,
  Trash2,
  Ban,
  Users,
  Ticket,
  LayoutTemplate,
  FileText,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { getTicketAvailability } from '../lib/availability'
import { EventWorkspaceNav } from '../components/layout/EventWorkspaceNav'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { formatDate, formatTime } from '../lib/utils'

export function EventOverviewPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [event, setEvent] = useState(null)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const { data: ev, error: evError } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .eq('organization_id', user.id)
        .maybeSingle()

      if (evError) throw evError
      if (!ev) {
        setError('Event not found.')
        setLoading(false)
        return
      }
      setEvent(ev)

      const { data: tc, error: tcError } = await supabase
        .from('ticket_categories')
        .select('*')
        .eq('event_id', id)
        .order('sort_order', { ascending: true })

      if (tcError) throw tcError
      setTickets(tc || [])
    } catch (err) {
      setError(err.message || 'Failed to load event overview.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.id) loadData()
  }, [id, user?.id])

  const updateStatus = async (nextStatus) => {
    setUpdatingStatus(true)
    setError('')
    try {
      const { error: updateErr } = await supabase
        .from('events')
        .update({ status: nextStatus })
        .eq('id', id)
        .eq('organization_id', user.id)

      if (updateErr) throw updateErr
      setEvent((prev) => ({ ...prev, status: nextStatus }))
    } catch (err) {
      setError(err.message || 'Failed to update event status.')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this event permanently? All ticket categories and registrations will be removed.')) {
      return
    }
    setUpdatingStatus(true)
    try {
      const { error: delErr } = await supabase
        .from('events')
        .delete()
        .eq('id', id)
        .eq('organization_id', user.id)
      if (delErr) throw delErr
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Failed to delete event.')
      setUpdatingStatus(false)
    }
  }

  const publicUrl = event ? `${window.location.origin}/event/${event.slug}` : ''

  const copyLink = async () => {
    await navigator.clipboard.writeText(publicUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading event overview...
      </div>
    )
  }

  if (error && !event) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    )
  }

  const availability = getTicketAvailability(event, tickets)

  return (
    <div>
      <EventWorkspaceNav event={event} />

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Publishing & Actions Banner */}
      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Public Event URL</p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded bg-slate-100 px-2.5 py-1 text-xs font-mono text-slate-800">
                {publicUrl}
              </code>
              <Button size="sm" variant="outline" onClick={copyLink}>
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {event.status !== 'published' && (
              <Button disabled={updatingStatus} onClick={() => updateStatus('published')}>
                <Globe className="h-4 w-4" />
                Publish Event
              </Button>
            )}
            {event.status === 'published' && (
              <>
                <Button variant="outline" disabled={updatingStatus} onClick={() => updateStatus('draft')}>
                  Unpublish
                </Button>
                <Button variant="secondary" disabled={updatingStatus} onClick={() => updateStatus('closed')}>
                  <Lock className="h-4 w-4" />
                  Close Registrations
                </Button>
              </>
            )}
            {event.status !== 'cancelled' && (
              <Button variant="outline" disabled={updatingStatus} onClick={() => updateStatus('cancelled')}>
                <Ban className="h-4 w-4" />
                Cancel Event
              </Button>
            )}
            <Button variant="destructive" disabled={updatingStatus} onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-slate-500">Total Registrations</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {availability.totalRegistered}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-slate-500">Seats Remaining</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {availability.effectiveRemaining}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-slate-500">Ticket Categories</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{tickets.length}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Ticket Breakdown */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Registrations by Ticket Category</CardTitle>
              <CardDescription>Live capacity and remaining seats.</CardDescription>
            </div>
            <Link to={`/events/${event.id}/tickets`}>
              <Button size="sm" variant="outline">
                <Ticket className="h-4 w-4" />
                Manage Tickets
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {tickets.length === 0 ? (
              <p className="text-sm text-slate-500">No ticket categories configured.</p>
            ) : (
              <div className="space-y-4">
                {tickets.map((tc) => {
                  const pct = tc.quantity > 0 ? Math.min(100, Math.round((tc.registered_count / tc.quantity) * 100)) : 0
                  const remaining = Math.max(0, tc.quantity - tc.registered_count)
                  return (
                    <div key={tc.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-900">{tc.name}</span>
                        <span className="text-slate-600">
                          {tc.registered_count} / {tc.quantity} ({remaining} left)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Setup Checklist */}
        <Card>
          <CardHeader>
            <CardTitle>Event Workspace</CardTitle>
            <CardDescription>
              {formatDate(event.event_date)} • {formatTime(event.start_time)} – {formatTime(event.end_time)} • {event.mode}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Link
              to={`/events/${event.id}/builder`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50"
            >
              <LayoutTemplate className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Landing Page Builder</p>
                <p className="text-xs text-slate-500">Design sections &amp; preview</p>
              </div>
            </Link>

            <Link
              to={`/events/${event.id}/form`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50"
            >
              <FileText className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Form Builder</p>
                <p className="text-xs text-slate-500">Customize participant fields</p>
              </div>
            </Link>

            <Link
              to={`/events/${event.id}/tickets`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50"
            >
              <Ticket className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Ticket Categories</p>
                <p className="text-xs text-slate-500">Set capacities &amp; dates</p>
              </div>
            </Link>

            <Link
              to={`/events/${event.id}/participants`}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50"
            >
              <Users className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">Participants</p>
                <p className="text-xs text-slate-500">Search, filter &amp; export CSV</p>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
