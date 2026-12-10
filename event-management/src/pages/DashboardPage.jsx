import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  PlusCircle,
  Users,
  Clock,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'
import { formatDate, formatDateTime, formatTime } from '../lib/utils'

const STATUS_BADGE = {
  draft: { label: 'Draft', variant: 'secondary' },
  published: { label: 'Published', variant: 'success' },
  closed: { label: 'Closed', variant: 'warning' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
}

export function DashboardPage() {
  const { user, organization } = useAuth()
  const [events, setEvents] = useState([])
  const [recentRegistrations, setRecentRegistrations] = useState([])
  const [totalRegistrations, setTotalRegistrations] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user?.id) return

    async function loadDashboard() {
      setLoading(true)
      setError('')
      try {
        const { data: eventsData, error: eventsError } = await supabase
          .from('events')
          .select('*, ticket_categories(id, quantity, registered_count)')
          .eq('organization_id', user.id)
          .order('event_date', { ascending: true })

        if (eventsError) throw eventsError

        const eventList = eventsData || []
        setEvents(eventList)

        const eventIds = eventList.map((e) => e.id)
        if (eventIds.length > 0) {
          const { count, error: countError } = await supabase
            .from('registrations')
            .select('id', { count: 'exact', head: true })
            .in('event_id', eventIds)

          if (countError) throw countError
          setTotalRegistrations(count || 0)

          const { data: recentData, error: recentError } = await supabase
            .from('registrations')
            .select('id, registration_code, participant_name, participant_email, created_at, events(title), ticket_categories(name)')
            .in('event_id', eventIds)
            .order('created_at', { ascending: false })
            .limit(8)

          if (recentError) throw recentError
          setRecentRegistrations(recentData || [])
        } else {
          setTotalRegistrations(0)
          setRecentRegistrations([])
        }
      } catch (err) {
        setError(err.message || 'Failed to load dashboard.')
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [user?.id])

  const todayStr = new Date().toISOString().slice(0, 10)
  const upcomingEvents = events.filter((e) => e.event_date >= todayStr && e.status !== 'cancelled')
  const pastEvents = events.filter((e) => e.event_date < todayStr || e.status === 'cancelled')
  const activeEventsCount = events.filter((e) => e.status === 'published').length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading dashboard...
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {organization?.name || 'Organizer'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your events, landing pages, ticket capacities, and participant lists.
          </p>
        </div>

        <Link to="/events/new">
          <Button>
            <PlusCircle className="h-4 w-4" />
            Create New Event
          </Button>
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Events Created</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{events.length}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Calendar className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">Active Published Events</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{activeEventsCount}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm font-medium text-slate-500">Total Registrations</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{totalRegistrations}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Events Lists */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Upcoming Events</CardTitle>
                <CardDescription>Events scheduled for today or later.</CardDescription>
              </div>
              <Badge variant="secondary">{upcomingEvents.length}</Badge>
            </CardHeader>
            <CardContent>
              {upcomingEvents.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                  <p className="text-sm text-slate-600">No upcoming events yet.</p>
                  <Link to="/events/new" className="mt-3 inline-block">
                    <Button size="sm" variant="outline">
                      Create your first event
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((ev) => {
                    const badge = STATUS_BADGE[ev.status] || STATUS_BADGE.draft
                    const regCount = (ev.ticket_categories || []).reduce(
                      (sum, tc) => sum + Number(tc.registered_count || 0),
                      0
                    )
                    return (
                      <div
                        key={ev.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 p-4 hover:bg-slate-50"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/events/${ev.id}`}
                              className="font-semibold text-slate-900 hover:text-blue-600 truncate"
                            >
                              {ev.title}
                            </Link>
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                          </div>
                          <p className="text-xs text-slate-500">
                            {formatDate(ev.event_date)} • {formatTime(ev.start_time)} • {ev.mode} •{' '}
                            {regCount} registered
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {(ev.status === 'published' || ev.status === 'closed') && (
                            <a
                              href={`/event/${ev.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-white"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Public
                            </a>
                          )}
                          <Link to={`/events/${ev.id}`}>
                            <Button size="sm" variant="outline">
                              Manage
                            </Button>
                          </Link>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Past &amp; Cancelled Events</CardTitle>
                <CardDescription>Completed or cancelled events.</CardDescription>
              </div>
              <Badge variant="secondary">{pastEvents.length}</Badge>
            </CardHeader>
            <CardContent>
              {pastEvents.length === 0 ? (
                <p className="text-sm text-slate-500">No past events.</p>
              ) : (
                <div className="space-y-3">
                  {pastEvents.map((ev) => {
                    const badge = STATUS_BADGE[ev.status] || STATUS_BADGE.draft
                    return (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/events/${ev.id}`}
                              className="font-medium text-slate-900 hover:text-blue-600 truncate"
                            >
                              {ev.title}
                            </Link>
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                          </div>
                          <p className="text-xs text-slate-500">{formatDate(ev.event_date)}</p>
                        </div>
                        <Link to={`/events/${ev.id}`}>
                          <Button size="sm" variant="ghost">
                            View
                          </Button>
                        </Link>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Registrations */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Recent Registrations</CardTitle>
              <CardDescription>Latest sign-ups across your events.</CardDescription>
            </CardHeader>
            <CardContent>
              {recentRegistrations.length === 0 ? (
                <p className="text-sm text-slate-500">No registrations yet.</p>
              ) : (
                <div className="space-y-4">
                  {recentRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      className="border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 truncate">
                          {reg.participant_name}
                        </p>
                        <span className="text-xs font-mono text-slate-500">
                          {reg.registration_code}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate">
                        {reg.events?.title} • {reg.ticket_categories?.name}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(reg.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
