import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { createDefaultFormSchema, FIELD_TYPES } from '../lib/defaults'
import { slugify } from '../lib/utils'
import { EventWorkspaceNav } from '../components/layout/EventWorkspaceNav'
import { DynamicFormRenderer } from '../components/forms/DynamicFormRenderer'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Select } from '../components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Badge } from '../components/ui/badge'

const OPTION_FIELD_TYPES = ['dropdown', 'radio', 'checkbox']

export function FormBuilderPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [event, setEvent] = useState(null)
  const [schema, setSchema] = useState([])
  const [newField, setNewField] = useState({
    label: '',
    type: 'short_text',
    required: false,
    placeholder: '',
    optionsText: '',
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [previewValues, setPreviewValues] = useState({})

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data, error: fetchErr } = await supabase
        .from('events')
        .select('*')
        .eq('id', id)
        .eq('organization_id', user.id)
        .maybeSingle()

      if (fetchErr || !data) {
        setError(fetchErr?.message || 'Event not found.')
        setLoading(false)
        return
      }

      setEvent(data)
      setSchema(
        Array.isArray(data.form_schema) && data.form_schema.length > 0
          ? data.form_schema
          : createDefaultFormSchema()
      )
      setLoading(false)
    }

    if (user?.id) load()
  }, [id, user?.id])

  const handleSave = async () => {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const { error: updateErr } = await supabase
        .from('events')
        .update({ form_schema: schema })
        .eq('id', id)
        .eq('organization_id', user.id)

      if (updateErr) throw updateErr
      setMessage('Registration form schema saved!')
    } catch (err) {
      setError(err.message || 'Failed to save form.')
    } finally {
      setSaving(false)
    }
  }

  const handleAddField = (e) => {
    e.preventDefault()
    if (!newField.label.trim()) return

    const baseKey = slugify(newField.label).replace(/-/g, '_') || 'custom_field'
    const uniqueKey = schema.some((f) => f.key === baseKey)
      ? `${baseKey}_${Date.now().toString().slice(-4)}`
      : baseKey

    const options = OPTION_FIELD_TYPES.includes(newField.type)
      ? newField.optionsText
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean)
      : []

    if (OPTION_FIELD_TYPES.includes(newField.type) && options.length === 0) {
      setError('Please provide comma-separated options for dropdown, radio, or checkbox fields.')
      return
    }

    setError('')
    setSchema((prev) => [
      ...prev,
      {
        id: `fld_${Date.now()}`,
        key: uniqueKey,
        label: newField.label.trim(),
        type: newField.type,
        required: newField.required,
        system: false,
        placeholder: newField.placeholder.trim(),
        options,
      },
    ])

    setNewField({
      label: '',
      type: 'short_text',
      required: false,
      placeholder: '',
      optionsText: '',
    })
  }

  const moveField = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= schema.length) return
    const next = [...schema]
    const [moved] = next.splice(idx, 1)
    next.splice(target, 0, moved)
    setSchema(next)
  }

  const toggleRequired = (idx) => {
    setSchema((prev) =>
      prev.map((f, i) => (i === idx ? { ...f, required: !f.required } : f))
    )
  }

  const removeField = (idx) => {
    setSchema((prev) => prev.filter((_, i) => i !== idx))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading form builder...
      </div>
    )
  }

  return (
    <div>
      <EventWorkspaceNav event={event} />

      <div className="mb-4 flex justify-end">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Saving...' : 'Save Form'}
        </Button>
      </div>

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

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Existing Fields */}
          <Card>
            <CardHeader>
              <CardTitle>Registration Fields</CardTitle>
              <CardDescription>
                Configure the fields participants fill out on your public event page.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {schema.map((field, idx) => (
                <div
                  key={field.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-slate-900">{field.label}</span>
                      <Badge variant="secondary">{field.type}</Badge>
                      {field.required && <Badge variant="destructive">Required</Badge>}
                    </div>
                    {field.options?.length > 0 && (
                      <p className="text-xs text-slate-500">
                        Options: {field.options.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => moveField(idx, -1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={idx === schema.length - 1}
                      onClick={() => moveField(idx, 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    {!['full_name', 'email'].includes(field.key) && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => toggleRequired(idx)}>
                          {field.required ? 'Make Optional' : 'Make Required'}
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => removeField(idx)}>
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Add Field */}
          <Card>
            <CardHeader>
              <CardTitle>Add Custom Field</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddField} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Field Label *</Label>
                    <Input
                      required
                      placeholder="e.g. College / University"
                      value={newField.label}
                      onChange={(e) => setNewField((p) => ({ ...p, label: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Field Type</Label>
                    <Select
                      value={newField.type}
                      onChange={(e) => setNewField((p) => ({ ...p, type: e.target.value }))}
                    >
                      {FIELD_TYPES.map((ft) => (
                        <option key={ft.value} value={ft.value}>
                          {ft.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Placeholder (optional)</Label>
                  <Input
                    placeholder="Hint text shown inside input"
                    value={newField.placeholder}
                    onChange={(e) => setNewField((p) => ({ ...p, placeholder: e.target.value }))}
                  />
                </div>

                {OPTION_FIELD_TYPES.includes(newField.type) && (
                  <div className="space-y-1.5">
                    <Label>Options (comma-separated) *</Label>
                    <Input
                      placeholder="Option 1, Option 2, Option 3"
                      value={newField.optionsText}
                      onChange={(e) => setNewField((p) => ({ ...p, optionsText: e.target.value }))}
                    />
                  </div>
                )}

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newField.required}
                    onChange={(e) => setNewField((p) => ({ ...p, required: e.target.checked }))}
                    className="h-4 w-4 rounded text-blue-600"
                  />
                  Mark this field as mandatory
                </label>

                <Button type="submit" variant="outline">
                  <Plus className="h-4 w-4" />
                  Add Field
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Live Form Preview */}
        <div className="lg:col-span-5">
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle>Live Form Preview</CardTitle>
              <CardDescription>How visitors will see the registration form.</CardDescription>
            </CardHeader>
            <CardContent>
              <DynamicFormRenderer
                schema={schema}
                values={previewValues}
                onChange={(key, val) =>
                  setPreviewValues((prev) => ({ ...prev, [key]: val }))
                }
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
