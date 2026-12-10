import { useState } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { EVENT_CATEGORIES } from '../../lib/defaults'
import { slugify } from '../../lib/utils'
import { uploadMediaFile } from '../../lib/storage'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import { Label } from '../ui/label'
import { Select } from '../ui/select'

export function EventForm({
  initialData = {},
  organization,
  userId,
  onSubmit,
  submitLabel = 'Save Event',
}) {
  const [form, setForm] = useState({
    title: initialData.title || '',
    slug: initialData.slug || '',
    description: initialData.description || '',
    category: initialData.category || 'Conference',
    event_date: initialData.event_date || '',
    start_time: initialData.start_time ? initialData.start_time.slice(0, 5) : '10:00',
    end_time: initialData.end_time ? initialData.end_time.slice(0, 5) : '17:00',
    mode: initialData.mode || 'offline',
    venue_name: initialData.venue_name || '',
    venue_address: initialData.venue_address || '',
    meeting_url: initialData.meeting_url || '',
    organizer_name: initialData.organizer_name || organization?.name || '',
    contact_email: initialData.contact_email || organization?.email || '',
    contact_phone: initialData.contact_phone || organization?.phone || '',
    banner_url: initialData.banner_url || '',
    logo_url: initialData.logo_url || '',
  })

  const [slugEdited, setSlugEdited] = useState(Boolean(initialData.slug))
  const [bannerFile, setBannerFile] = useState(null)
  const [logoFile, setLogoFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value
    setForm((prev) => ({
      ...prev,
      title: nextTitle,
      slug: slugEdited ? prev.slug : slugify(nextTitle),
    }))
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name === 'slug') setSlugEdited(true)
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const cleanSlug = slugify(form.slug || form.title)
    if (!cleanSlug) {
      setError('Please enter a valid event title or URL slug.')
      return
    }

    if (form.end_time <= form.start_time) {
      setError('End time must be after start time.')
      return
    }

    setSaving(true)
    try {
      let bannerUrl = form.banner_url
      let logoUrl = form.logo_url

      if (bannerFile) {
        bannerUrl = await uploadMediaFile({
          bucket: 'event-media',
          userId,
          folder: 'banners',
          file: bannerFile,
        })
      }

      if (logoFile) {
        logoUrl = await uploadMediaFile({
          bucket: 'event-media',
          userId,
          folder: 'logos',
          file: logoFile,
        })
      }

      await onSubmit({
        ...form,
        slug: cleanSlug,
        banner_url: bannerUrl || null,
        logo_url: logoUrl || null,
      })
    } catch (err) {
      setError(err.message || 'Failed to save event.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Basic Info */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-slate-900">1. Basic Information</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="title">Event Name *</Label>
            <Input
              id="title"
              name="title"
              required
              value={form.title}
              onChange={handleTitleChange}
              placeholder="e.g. TechFest 2027"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="slug">Public URL Slug *</Label>
            <div className="flex items-center rounded-lg border border-slate-300 bg-slate-50 px-3">
              <span className="text-xs text-slate-500 whitespace-nowrap">/event/</span>
              <input
                id="slug"
                name="slug"
                required
                value={form.slug}
                onChange={handleChange}
                placeholder="techfest-2027"
                className="h-10 w-full bg-transparent px-1.5 text-sm text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category">Category *</Label>
            <Select id="category" name="category" value={form.category} onChange={handleChange}>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="description">Event Description *</Label>
            <Textarea
              id="description"
              name="description"
              required
              rows={4}
              value={form.description}
              onChange={handleChange}
              placeholder="Describe what your event is about, who should attend, and key highlights..."
            />
          </div>
        </div>
      </div>

      {/* Date, Time & Mode */}
      <div className="space-y-4 border-t border-slate-200 pt-6">
        <h3 className="text-base font-semibold text-slate-900">2. Schedule &amp; Location</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="event_date">Event Date *</Label>
            <Input
              id="event_date"
              name="event_date"
              type="date"
              required
              value={form.event_date}
              onChange={handleChange}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="start_time">Start Time *</Label>
            <Input
              id="start_time"
              name="start_time"
              type="time"
              required
              value={form.start_time}
              onChange={handleChange}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="end_time">End Time *</Label>
            <Input
              id="end_time"
              name="end_time"
              type="time"
              required
              value={form.end_time}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="mode">Event Mode *</Label>
            <Select id="mode" name="mode" value={form.mode} onChange={handleChange}>
              <option value="offline">Offline (In-Person)</option>
              <option value="online">Online (Virtual)</option>
              <option value="hybrid">Hybrid (In-Person + Online)</option>
            </Select>
          </div>

          {(form.mode === 'online' || form.mode === 'hybrid') && (
            <div className="space-y-1.5">
              <Label htmlFor="meeting_url">Meeting / Stream Link</Label>
              <Input
                id="meeting_url"
                name="meeting_url"
                type="url"
                value={form.meeting_url}
                onChange={handleChange}
                placeholder="https://meet.google.com/..."
              />
            </div>
          )}

          {(form.mode === 'offline' || form.mode === 'hybrid') && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="venue_name">Venue Name</Label>
                <Input
                  id="venue_name"
                  name="venue_name"
                  value={form.venue_name}
                  onChange={handleChange}
                  placeholder="Main Auditorium, Tech Park"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="venue_address">Venue Address</Label>
                <Input
                  id="venue_address"
                  name="venue_address"
                  value={form.venue_address}
                  onChange={handleChange}
                  placeholder="123 Innovation Drive, City"
                />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Organizer Contact */}
      <div className="space-y-4 border-t border-slate-200 pt-6">
        <h3 className="text-base font-semibold text-slate-900">3. Organizer &amp; Contact</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="organizer_name">Organizer Name *</Label>
            <Input
              id="organizer_name"
              name="organizer_name"
              required
              value={form.organizer_name}
              onChange={handleChange}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact_email">Contact Email *</Label>
            <Input
              id="contact_email"
              name="contact_email"
              type="email"
              required
              value={form.contact_email}
              onChange={handleChange}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact_phone">Contact Phone</Label>
            <Input
              id="contact_phone"
              name="contact_phone"
              value={form.contact_phone}
              onChange={handleChange}
            />
          </div>
        </div>
      </div>

      {/* Media */}
      <div className="space-y-4 border-t border-slate-200 pt-6">
        <h3 className="text-base font-semibold text-slate-900">4. Media</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Event Banner</Label>
            {form.banner_url && (
              <img
                src={form.banner_url}
                alt="Event banner preview"
                className="h-28 w-full rounded-lg border border-slate-200 object-cover"
              />
            )}
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3.5 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
              <Upload className="h-4 w-4 text-slate-400" />
              <span className="truncate">
                {bannerFile ? bannerFile.name : 'Upload banner image (max 5MB)'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setBannerFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="space-y-2">
            <Label>Event Logo</Label>
            {form.logo_url && (
              <img
                src={form.logo_url}
                alt="Event logo preview"
                className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
              />
            )}
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3.5 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
              <Upload className="h-4 w-4 text-slate-400" />
              <span className="truncate">
                {logoFile ? logoFile.name : 'Upload event logo (max 5MB)'}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  )
}
