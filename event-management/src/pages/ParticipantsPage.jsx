import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Eye, Loader2, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { buildParticipantsCsv, downloadCsv } from '../lib/csvExport'
import { formatDateTime } from '../lib/utils'
import { EventWorkspaceNav } from '../components/layout/EventWorkspaceNav'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Select } from '../components/ui/select'
import { Badge } from '../components/ui/badge'
import { Dialog } from '../components/ui/dialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

export function ParticipantsPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [event, setEvent] = useState(null)
  const [tickets, setTickets] = useState([])
  const [registrations, setRegistrations] = useState([])

  const [search, setSearch] = useState('')
  const [ticketFilter, setTicketFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedParticipant, setSelectedParticipant] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data: ev, error: evErr } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .eq('organization_id', user.id)
        .maybeSingle()

      if (evErr || !ev) {
        setError(evErr?.message || 'Event not found.')
        setLoading(false)
        return
      }
      setEvent(ev)

      const [{ data: cats }, { data: regs, error: regErr }] = await Promise.all([
        supabase.from('ticket_categories').select('*').eq('event_id', id),
        supabase
          .from('registrations')
          .select('*')
          .eq('event_id', id)
          .order('created_at', { ascending: false }),
      ])

      if (regErr) setError(regErr.message)
      setTickets(cats || [])
      setRegistrations(regs || [])
      setLoading(false)
    }

    if (user?.id) load()
  }, [id, user?.id])

  const ticketMap = useMemo(() => {
    const map = {}
    for (const t of tickets) map[t.id] = t.name
    return map
  }, [tickets])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return registrations.filter((reg) => {
      if (q) {
        const hay = `${reg.participant_name} ${reg.participant_email} ${reg.participant_phone || ''} ${reg.registration_code}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      if (ticketFilter && reg.ticket_category_id !== ticketFilter) {
        return false
      }
      if (dateFrom) {
        const regDay = reg.created_at.slice(0, 10)
        if (regDay < dateFrom) return false
      }
      if (dateTo) {
        const regDay = reg.created_at.slice(0, 10)
        if (regDay > dateTo) return false
      }
      return true
    })
  }, [registrations, search, ticketFilter, dateFrom, dateTo])

  const handleExportCsv = () => {
    const csv = buildParticipantsCsv(filtered, event?.form_schema || [], ticketMap)
    downloadCsv(`${event?.slug || 'participants'}-registrations.csv`, csv)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading participants...
      </div>
    )
  }

  const formSchema = Array.isArray(event?.form_schema) ? event.form_schema : []

  return (
    <div>
      <EventWorkspaceNav event={event} />

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Participants ({filtered.length})</CardTitle>
            <CardDescription>
              Search, filter by ticket category or date, inspect responses, and export to CSV.
            </CardDescription>
          </div>

          <Button onClick={handleExportCsv} disabled={filtered.length === 0}>
            <Download className="h-4 w-4" />
            Export CSV ({filtered.length})
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                className="pl-9"
                placeholder="Search name, email, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Select value={ticketFilter} onChange={(e) => setTicketFilter(e.target.value)}>
              <option value="">All Ticket Categories</option>
              {tickets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>

            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Filter from date"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Filter to date"
            />
          </div>

          {/* Table */}
          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              No matching participants found.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Reg ID</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Registered At</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filtered.map((reg) => (
                    <tr key={reg.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        {reg.registration_code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{reg.participant_name}</p>
                        <p className="text-xs text-slate-500">{reg.participant_email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {reg.participant_phone || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="secondary">
                          {ticketMap[reg.ticket_category_id] || 'Ticket'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(reg.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedParticipant(reg)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Participant Details Modal */}
      <Dialog
        open={Boolean(selectedParticipant)}
        onClose={() => setSelectedParticipant(null)}
        title={selectedParticipant?.participant_name || 'Participant Details'}
        description={`Registration ID: ${selectedParticipant?.registration_code || ''}`}
      >
        {selectedParticipant && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3">
              <div>
                <p className="text-xs text-slate-500">Ticket Category</p>
                <p className="font-medium text-slate-900">
                  {ticketMap[selectedParticipant.ticket_category_id] || '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Registered At</p>
                <p className="font-medium text-slate-900">
                  {formatDateTime(selectedParticipant.created_at)}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-slate-900">Submitted Form Responses</h4>
              {formSchema.map((field) => {
                const rawVal = selectedParticipant.form_responses?.[field.key]
                const displayVal = Array.isArray(rawVal)
                  ? rawVal.join(', ')
                  : rawVal ?? '—'
                return (
                  <div key={field.id} className="border-b border-slate-100 pb-2">
                    <p className="text-xs text-slate-500">{field.label}</p>
                    <p className="mt-0.5 text-slate-900">{String(displayVal || '—')}</p>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
