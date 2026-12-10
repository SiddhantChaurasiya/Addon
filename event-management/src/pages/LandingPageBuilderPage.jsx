import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import {
  createDefaultLandingPageConfig,
  FONT_OPTIONS,
  SECTION_TYPES,
} from '../lib/defaults'
import { EventWorkspaceNav } from '../components/layout/EventWorkspaceNav'
import { LandingPageRenderer } from '../components/builder/LandingPageRenderer'
import { SectionEditor } from '../components/builder/SectionEditor'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { Label } from '../components/ui/label'
import { Select } from '../components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'

export function LandingPageBuilderPage() {
  const { id } = useParams()
  const { user } = useAuth()

  const [event, setEvent] = useState(null)
  const [config, setConfig] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [newSectionType, setNewSectionType] = useState('about')
  const [previewMode, setPreviewMode] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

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
      const initialConfig =
        data.landing_page_config && Object.keys(data.landing_page_config).length > 0
          ? data.landing_page_config
          : createDefaultLandingPageConfig(data)
      setConfig(initialConfig)
      setLoading(false)
    }

    if (user?.id) load()
  }, [id, user?.id])

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const { error: updateErr } = await supabase
        .from('events')
        .update({ landing_page_config: config })
        .eq('id', id)
        .eq('organization_id', user.id)

      if (updateErr) throw updateErr
      setMessage('Landing page configuration saved!')
    } catch (err) {
      setError(err.message || 'Failed to save landing page.')
    } finally {
      setSaving(false)
    }
  }

  const updateTheme = (patch) => {
    setConfig((prev) => ({
      ...prev,
      theme: { ...prev.theme, ...patch },
    }))
  }

  const updateHero = (patch) => {
    setConfig((prev) => ({
      ...prev,
      hero: { ...prev.hero, ...patch },
    }))
  }

  const moveSection = (index, direction) => {
    const target = index + direction
    if (target < 0 || target >= config.sections.length) return
    const next = [...config.sections]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    setConfig((prev) => ({ ...prev, sections: next }))
  }

  const updateSection = (index, updated) => {
    const next = config.sections.map((s, i) => (i === index ? updated : s))
    setConfig((prev) => ({ ...prev, sections: next }))
  }

  const removeSection = (index) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== index),
    }))
  }

  const addSection = () => {
    const meta = SECTION_TYPES.find((s) => s.type === newSectionType)
    const newId = `sec_${newSectionType}_${Date.now()}`
    const defaultData =
      newSectionType === 'about'
        ? { content: '' }
        : newSectionType === 'venue'
        ? { note: '' }
        : newSectionType === 'contact'
        ? { email: event.contact_email || '', phone: event.contact_phone || '', note: '' }
        : { items: [] }

    const added = {
      id: newId,
      type: newSectionType,
      title: meta?.label || 'New Section',
      enabled: true,
      data: defaultData,
    }

    setConfig((prev) => ({
      ...prev,
      sections: [...(prev.sections || []), added],
    }))
    setExpandedId(newId)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
        Loading landing page builder...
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

  return (
    <div>
      <EventWorkspaceNav event={event} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant={previewMode ? 'default' : 'outline'}
            onClick={() => setPreviewMode((p) => !p)}
          >
            {previewMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {previewMode ? 'Back to Editor' : 'Full-Screen Preview'}
          </Button>
        </div>

        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Saving...' : 'Save Landing Page'}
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

      {previewMode ? (
        <div className="overflow-hidden rounded-xl border border-slate-300 shadow-lg">
          <LandingPageRenderer event={event} config={config} />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Editor Panel */}
          <div className="space-y-6 lg:col-span-5">
            {/* Appearance */}
            <Card>
              <CardHeader>
                <CardTitle>Theme &amp; Typography</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Primary</Label>
                    <Input
                      type="color"
                      className="h-10 p-1 cursor-pointer"
                      value={config.theme?.primaryColor || '#2563eb'}
                      onChange={(e) => updateTheme({ primaryColor: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Hero BG</Label>
                    <Input
                      type="color"
                      className="h-10 p-1 cursor-pointer"
                      value={config.theme?.accentColor || '#0f172a'}
                      onChange={(e) => updateTheme({ accentColor: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Page BG</Label>
                    <Input
                      type="color"
                      className="h-10 p-1 cursor-pointer"
                      value={config.theme?.backgroundColor || '#ffffff'}
                      onChange={(e) => updateTheme({ backgroundColor: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Font Family</Label>
                  <Select
                    value={config.theme?.fontFamily || FONT_OPTIONS[0].value}
                    onChange={(e) => updateTheme({ fontFamily: e.target.value })}
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Hero */}
            <Card>
              <CardHeader>
                <CardTitle>Hero &amp; Highlights</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Hero Heading</Label>
                  <Input
                    value={config.hero?.heading || ''}
                    onChange={(e) => updateHero({ heading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Hero Subheading</Label>
                  <Textarea
                    rows={2}
                    value={config.hero?.subheading || ''}
                    onChange={(e) => updateHero({ subheading: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Highlights (comma-separated)</Label>
                  <Input
                    value={(config.hero?.highlights || []).join(', ')}
                    onChange={(e) =>
                      updateHero({
                        highlights: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    placeholder="Free Entry, 20+ Speakers, Networking"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>CTA Button Text</Label>
                  <Input
                    value={config.hero?.ctaText || 'Register Now'}
                    onChange={(e) => updateHero({ ctaText: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Ordered Sections */}
            <Card>
              <CardHeader>
                <CardTitle>Page Sections (Ordered)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(config.sections || []).map((section, idx) => {
                  const isOpen = expandedId === section.id
                  return (
                    <div
                      key={section.id}
                      className="rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : section.id)}
                          className="text-left font-medium text-sm text-slate-900 hover:text-blue-600 truncate flex-1 cursor-pointer"
                        >
                          {section.title}
                        </button>

                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                            title="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={idx === config.sections.length - 1}
                            onClick={() => moveSection(idx, 1)}
                            title="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              updateSection(idx, { ...section, enabled: !section.enabled })
                            }
                          >
                            {section.enabled !== false ? 'On' : 'Off'}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeSection(idx)}
                            title="Remove section"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </div>
                      </div>

                      {isOpen && (
                        <SectionEditor
                          section={section}
                          userId={user?.id}
                          onChange={(updated) => updateSection(idx, updated)}
                        />
                      )}
                    </div>
                  )
                })}

                <div className="flex items-center gap-2 pt-2">
                  <Select
                    value={newSectionType}
                    onChange={(e) => setNewSectionType(e.target.value)}
                  >
                    {SECTION_TYPES.map((st) => (
                      <option key={st.type} value={st.type}>
                        {st.label}
                      </option>
                    ))}
                  </Select>
                  <Button type="button" variant="outline" onClick={addSection}>
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Live Preview Panel */}
          <div className="lg:col-span-7">
            <div className="sticky top-20 overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
              <div className="border-b border-slate-200 bg-slate-100 px-4 py-2 text-xs font-medium text-slate-600">
                Live Preview — /event/{event.slug}
              </div>
              <div className="max-h-[80vh] overflow-y-auto">
                <LandingPageRenderer event={event} config={config} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
