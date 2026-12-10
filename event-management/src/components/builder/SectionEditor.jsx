import { Plus, Trash2, Upload } from 'lucide-react'
import { uploadMediaFile } from '../../lib/storage'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import { Label } from '../ui/label'

export function SectionEditor({ section, userId, onChange }) {
  const data = section.data || {}
  const items = Array.isArray(data.items) ? data.items : []

  const updateData = (patch) => {
    onChange({ ...section, data: { ...data, ...patch } })
  }

  const updateItem = (idx, patch) => {
    const next = items.map((it, i) => (i === idx ? { ...it, ...patch } : it))
    updateData({ items: next })
  }

  const addItem = (emptyItem) => {
    updateData({ items: [...items, emptyItem] })
  }

  const removeItem = (idx) => {
    updateData({ items: items.filter((_, i) => i !== idx) })
  }

  const handleImageUpload = async (idx, fieldName, file) => {
    if (!file || !userId) return
    try {
      const url = await uploadMediaFile({
        bucket: 'event-media',
        userId,
        folder: 'sections',
        file,
      })
      updateItem(idx, { [fieldName]: url })
    } catch (err) {
      alert(err.message || 'Image upload failed.')
    }
  }

  return (
    <div className="space-y-4 pt-3 border-t border-slate-200">
      <div className="space-y-1.5">
        <Label>Section Heading</Label>
        <Input
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
        />
      </div>

      {section.type === 'about' && (
        <div className="space-y-1.5">
          <Label>About Content</Label>
          <Textarea
            rows={4}
            value={data.content || ''}
            onChange={(e) => updateData({ content: e.target.value })}
          />
        </div>
      )}

      {section.type === 'venue' && (
        <div className="space-y-1.5">
          <Label>Venue / Joining Note</Label>
          <Textarea
            rows={3}
            value={data.note || ''}
            onChange={(e) => updateData({ note: e.target.value })}
          />
        </div>
      )}

      {section.type === 'contact' && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Contact Email</Label>
              <Input
                value={data.email || ''}
                onChange={(e) => updateData({ email: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Contact Phone</Label>
              <Input
                value={data.phone || ''}
                onChange={(e) => updateData({ phone: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label>Contact Note</Label>
            <Input
              value={data.note || ''}
              onChange={(e) => updateData({ note: e.target.value })}
            />
          </div>
        </div>
      )}

      {section.type === 'schedule' && (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Input
                  placeholder="Time (e.g. 10:00 AM)"
                  value={item.time || ''}
                  onChange={(e) => updateItem(idx, { time: e.target.value })}
                />
                <Button size="icon" variant="ghost" onClick={() => removeItem(idx)}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
              <Input
                placeholder="Session title"
                value={item.title || ''}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
              />
              <Input
                placeholder="Short description"
                value={item.description || ''}
                onChange={(e) => updateItem(idx, { description: e.target.value })}
              />
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => addItem({ time: '', title: '', description: '' })}
          >
            <Plus className="h-4 w-4" />
            Add Schedule Item
          </Button>
        </div>
      )}

      {section.type === 'speakers' && (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Input
                  placeholder="Speaker Name"
                  value={item.name || ''}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                />
                <Button size="icon" variant="ghost" onClick={() => removeItem(idx)}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
              <Input
                placeholder="Role / Company"
                value={item.role || ''}
                onChange={(e) => updateItem(idx, { role: e.target.value })}
              />
              <Textarea
                rows={2}
                placeholder="Short bio"
                value={item.bio || ''}
                onChange={(e) => updateItem(idx, { bio: e.target.value })}
              />
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-blue-600 hover:underline">
                <Upload className="h-3.5 w-3.5" />
                {item.imageUrl ? 'Change Speaker Photo' : 'Upload Speaker Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(idx, 'imageUrl', e.target.files?.[0])}
                />
              </label>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => addItem({ name: '', role: '', bio: '', imageUrl: '' })}
          >
            <Plus className="h-4 w-4" />
            Add Speaker
          </Button>
        </div>
      )}

      {section.type === 'sponsors' && (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Input
                  placeholder="Sponsor Name"
                  value={item.name || ''}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                />
                <Button size="icon" variant="ghost" onClick={() => removeItem(idx)}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  placeholder="Tier (e.g. Gold Sponsor)"
                  value={item.tier || ''}
                  onChange={(e) => updateItem(idx, { tier: e.target.value })}
                />
                <Input
                  placeholder="Website URL"
                  value={item.website || ''}
                  onChange={(e) => updateItem(idx, { website: e.target.value })}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-blue-600 hover:underline">
                <Upload className="h-3.5 w-3.5" />
                {item.logoUrl ? 'Change Sponsor Logo' : 'Upload Sponsor Logo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(idx, 'logoUrl', e.target.files?.[0])}
                />
              </label>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => addItem({ name: '', tier: '', website: '', logoUrl: '' })}
          >
            <Plus className="h-4 w-4" />
            Add Sponsor
          </Button>
        </div>
      )}

      {section.type === 'faqs' && (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Input
                  placeholder="Question"
                  value={item.question || ''}
                  onChange={(e) => updateItem(idx, { question: e.target.value })}
                />
                <Button size="icon" variant="ghost" onClick={() => removeItem(idx)}>
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
              <Textarea
                rows={2}
                placeholder="Answer"
                value={item.answer || ''}
                onChange={(e) => updateItem(idx, { answer: e.target.value })}
              />
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={() => addItem({ question: '', answer: '' })}
          >
            <Plus className="h-4 w-4" />
            Add FAQ
          </Button>
        </div>
      )}
    </div>
  )
}
