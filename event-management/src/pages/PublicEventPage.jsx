import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Loader2, Ticket } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { getTicketAvailability } from '../lib/availability'
import { validateDynamicForm } from '../lib/formValidation'
import { createDefaultFormSchema, createDefaultLandingPageConfig } from '../lib/defaults'
import { LandingPageRenderer } from '../components/builder/LandingPageRenderer'
import { DynamicFormRenderer } from '../components/forms/DynamicFormRenderer'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'

export function PublicEventPage() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const [event, setEvent] = useState(null)
  const [tickets, setTickets] = useState([])
  const [selectedTicketId, setSelectedTicketId] = useState('')
  const [formValues, setFormValues] = useState({})
  const [formErrors, setFormErrors] = useState({})

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    async function loadPublicEvent() {
      setLoading(true)
      setNotFound(false)

      const { data: ev, error: evErr } = await supabase
        .from('events')
        .select('*')
        .eq('slug', slug)
        .maybeSingle()

      if (evErr || !ev) {
        setNotFound(true)
        setLoading(false)
        return
      }

      setEvent(ev)

      const { data: cats } = await supabase
        .from('ticket_categories')
        .select('*')
        .eq('event_id', ev.id)
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      const list = cats || []
      setTickets(list)

      const firstAvailable = list.find((c) => c.quantity - c.registered_count > 0)
      if (firstAvailable) {
        setSelectedTicketId(firstAvailable.id)
      }

      setLoading(false)
    }

    loadPublicEvent()
  }, [slug])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading event...
      </div>
    )
  }

  if (notFound || !event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Event Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This event may have been unpublished or the link is incorrect.
        </p>
      </div>
    )
  }

  const config =
    event.landing_page_config && Object.keys(event.landing_page_config).length > 0
      ? event.landing_page_config
      : createDefaultLandingPageConfig(event)

  const formSchema =
    Array.isArray(event.form_schema) && event.form_schema.length > 0
      ? event.form_schema
      : createDefaultFormSchema()

  const availability = getTicketAvailability(event, tickets)

  const handleFieldChange = (key, val) => {
    setFormValues((prev) => ({ ...prev, [key]: val }))
    if (formErrors[key]) {
      setFormErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')

    if (!availability.isOpen) {
      setSubmitError(availability.closedReason || 'Registrations are closed.')
      return
    }

    if (!selectedTicketId) {
      setSubmitError('Please select an available ticket category.')
      return
    }

    const validation = validateDynamicForm(formSchema, formValues)
    if (!validation.isValid) {
      setFormErrors(validation.errors)
      setSubmitError('Please fix the highlighted form errors.')
      return
    }

    setSubmitting(true)
    try {
      const participantName =
        formValues.full_name || formValues.name || 'Participant'
      const participantEmail = formValues.email || ''
      const participantPhone = formValues.phone || ''

      const { data: regResult, error: rpcError } = await supabase.rpc(
        'register_participant',
        {
          p_event_id: event.id,
          p_ticket_category_id: selectedTicketId,
          p_participant_name: String(participantName),
          p_participant_email: String(participantEmail),
          p_participant_phone: participantPhone ? String(participantPhone) : null,
          p_form_responses: formValues,
        }
      )

      if (rpcError) throw rpcError

      // Trigger confirmation email via Vercel Serverless Function (non-blocking if sandbox fails)
      let emailStatus = { sent: false }
      try {
        const res = await fetch('/api/send-confirmation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            registrationCode: regResult.registration_code,
          }),
        })
        if (res.ok) {
          emailStatus = await res.json()
        }
      } catch {
        // Non-fatal: registration itself succeeded atomically
      }

      navigate(`/event/${event.slug}/confirmation/${regResult.registration_code}`, {
        state: {
          confirmation: {
            ...regResult,
            email_sent: Boolean(emailStatus.sent),
          },
        },
      })
    } catch (err) {
      setSubmitError(err.message || 'Could not complete registration. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <LandingPageRenderer event={event} config={config}>
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Ticket Selection */}
        <div className="space-y-4 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-blue-600" />
            <h2 className="text-2xl font-bold text-slate-900">Select Ticket</h2>
          </div>
          <p className="text-sm text-slate-600">
            All registrations are free. Choose a ticket category to continue.
          </p>

          {!availability.isOpen && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
              <span>{availability.closedReason}</span>
            </div>
          )}

          <div className="space-y-3">
            {availability.categories.map((cat) => {
              const isSelected = selectedTicketId === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={cat.isSoldOut || !availability.isOpen}
                  onClick={() => setSelectedTicketId(cat.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{cat.name}</span>
                    <Badge variant={cat.isSoldOut ? 'destructive' : 'success'}>
                      {cat.isSoldOut ? 'Sold Out' : `${cat.remaining} seats left`}
                    </Badge>
                  </div>
                  {cat.description && (
                    <p className="mt-1 text-xs text-slate-600">{cat.description}</p>
                  )}
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>Free</span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 font-medium text-blue-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Selected
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Dynamic Registration Form */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Participant Registration</CardTitle>
              <CardDescription>
                Fill out your details below to reserve your seat.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                {submitError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                    {submitError}
                  </div>
                )}

                <DynamicFormRenderer
                  schema={formSchema}
                  values={formValues}
                  errors={formErrors}
                  onChange={handleFieldChange}
                />

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={submitting || !availability.isOpen || !selectedTicketId}
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Completing Registration...' : 'Complete Registration'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </LandingPageRenderer>
  )
}
