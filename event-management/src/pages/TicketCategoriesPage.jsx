import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Loader2, Plus, Trash2, Save } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { EventWorkspaceNav } from '../components/layout/EventWorkspaceNav'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'

function toDatetimeLocal(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export function TicketCategoriesPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [event, setEvent] = useState(null)
  const [categories, setCategories] = useState([])
  const [maxRegistrations, setMaxRegistrations] = useState('')
  const [regStart, setRegStart] = useState('')
  const [regEnd, setRegEnd] = useState('')

  const [newTicket, setNewTicket] = useState({
    name: '',
    description: '',
    quantity: 50,
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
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
      setMaxRegistrations(ev.max_registrations ?? '')
      setRegStart(toDatetimeLocal(ev.registration_start))
      setRegEnd(toDatetimeLocal(ev.registration_end))

      const { data: cats, error: catErr } = await supabase
        .from('ticket_categories')
        .select('*')
        .eq('event_id', id)
        .order('sort_order', { ascending: true })

      if (catErr) setError(catErr.message)
      else setCategories(cats || [])
      setLoading(false)
    }

    if (user?.id) load()
  }, [id, user?.id])

  const handleSaveSettings = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (regStart && regEnd && new Date(regEnd) <= new Date(regStart)) {
      setError('Registration end date must be after the start date.')
      return
    }

    setSaving(true)
    try {
      const { error: updateErr } = await supabase
        .from('events')
        .update({
          max_registrations: maxRegistrations ? Number(maxRegistrations) : null,
          registration_start: regStart ? new Date(regStart).toISOString() : null,
          registration_end: regEnd ? new Date(regEnd).toISOString() : null,
        })
        .eq('id', id)
        .eq('organization_id', user.id)

      if (updateErr) throw updateErr
      setMessage('Event capacity & registration dates saved.')
    } catch (err) {
      setError(err.message || 'Failed to save settings.')
    } finally {
      setSaving(false)
    }
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!newTicket.name.trim()) return

    setSaving(true)
    try {
      const { data, error: insertErr } = await supabase
        .from('ticket_categories')
        .insert({
          event_id: id,
          name: newTicket.name.trim(),
          description: newTicket.description.trim() || null,
          quantity: Math.max(0, Number(newTicket.quantity) || 0),
          sort_order: categories.length,
          is_active: true,
        })
        .select()
        .single()

      if (insertErr) throw insertErr
      setCategories((prev) => [...prev, data])
      setNewTicket({ name: '', description: '', quantity: 50 })
      setMessage('Ticket category added.')
    } catch (err) {
      setError(err.message || 'Failed to add ticket category.')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateCategory = async (cat, updates) => {
    setError('')
    setMessage('')
    try {
      const { data, error: updateErr } = await supabase
        .from('ticket_categories')
        .update(updates)
        .eq('id', cat.id)
        .select()
        .single()

      if (updateErr) throw updateErr
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? data : c)))
      setMessage('Ticket category updated.')
    } catch (err) {
      setError(err.message || 'Failed to update ticket category.')
    }
  }

  const handleDeleteCategory = async (cat) => {
    if (cat.registered_count > 0) {
      setError('Cannot delete a ticket category that already has registrations. Disable it instead.')
      return
    }
    setError('')
    try {
      const { error: delErr } = await supabase
        .from('ticket_categories')
        .delete()
        .eq('id', cat.id)
      if (delErr) throw delErr
      setCategories((prev) => prev.filter((c) => c.id !== cat.id))
      setMessage('Ticket category removed.')
    } catch (err) {
      setError(err.message || 'Failed to delete ticket category.')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading ticket categories...
      </div>
    )
  }

  return (
    <div>
      <EventWorkspaceNav event={event} />

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Event-level Limits */}
        <Card>
          <CardHeader>
            <CardTitle>Registration Window &amp; Cap</CardTitle>
            <CardDescription>
              Set an overall registration cap and optional start/end dates.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="max_reg">Max Total Registrations (optional)</Label>
                <Input
                  id="max_reg"
                  type="number"
                  min={1}
                  placeholder="Unlimited (sum of categories)"
                  value={maxRegistrations}
                  onChange={(e) => setMaxRegistrations(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg_start">Registration Start (optional)</Label>
                <Input
                  id="reg_start"
                  type="datetime-local"
                  value={regStart}
                  onChange={(e) => setRegStart(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reg_end">Registration End (optional)</Label>
                <Input
                  id="reg_end"
                  type="datetime-local"
                  value={regEnd}
                  onChange={(e) => setRegEnd(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full" disabled={saving}>
                <Save className="h-4 w-4" />
                Save Window &amp; Cap
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Ticket Categories */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Free Ticket Categories</CardTitle>
              <CardDescription>
                Create multiple ticket tiers (e.g., General, Student Pass, VIP) with seat limits.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {categories.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No ticket categories yet. Add at least one below so visitors can register.
                </p>
              ) : (
                <div className="space-y-3">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 p-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{cat.name}</span>
                          <Badge variant={cat.is_active ? 'success' : 'secondary'}>
                            {cat.is_active ? 'Active' : 'Disabled'}
                          </Badge>
                        </div>
                        {cat.description && (
                          <p className="text-xs text-slate-500">{cat.description}</p>
                        )}
                        <p className="text-xs text-slate-600">
                          {cat.registered_count} registered •{' '}
                          {Math.max(0, cat.quantity - cat.registered_count)} remaining
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          min={cat.registered_count}
                          className="w-24 h-8 text-xs"
                          defaultValue={cat.quantity}
                          onBlur={(e) => {
                            const val = Number(e.target.value)
                            if (!Number.isNaN(val) && val !== cat.quantity) {
                              handleUpdateCategory(cat, { quantity: val })
                            }
                          }}
                          aria-label={`Quantity for ${cat.name}`}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateCategory(cat, { is_active: !cat.is_active })}
                        >
                          {cat.is_active ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDeleteCategory(cat)}
                          aria-label={`Delete ${cat.name}`}
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Ticket Category Form */}
              <form
                onSubmit={handleAddCategory}
                className="mt-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 space-y-3"
              >
                <p className="text-sm font-semibold text-slate-900">Add Ticket Category</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Input
                    required
                    placeholder="Category name (e.g. VIP)"
                    value={newTicket.name}
                    onChange={(e) => setNewTicket((p) => ({ ...p, name: e.target.value }))}
                  />
                  <Input
                    placeholder="Short description (optional)"
                    value={newTicket.description}
                    onChange={(e) => setNewTicket((p) => ({ ...p, description: e.target.value }))}
                  />
                  <Input
                    type="number"
                    required
                    min={1}
                    placeholder="Quantity"
                    value={newTicket.quantity}
                    onChange={(e) => setNewTicket((p) => ({ ...p, quantity: e.target.value }))}
                  />
                </div>
                <Button type="submit" size="sm" disabled={saving}>
                  <Plus className="h-4 w-4" />
                  Add Category
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
