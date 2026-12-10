import { useEffect, useState } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { uploadMediaFile } from '../lib/storage'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

export function OrgSettingsPage() {
  const { user, organization, refreshOrganization } = useAuth()
  const [form, setForm] = useState({
    name: '',
    phone: '',
    description: '',
    logo_url: '',
  })
  const [logoFile, setLogoFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (organization) {
      setForm({
        name: organization.name || '',
        phone: organization.phone || '',
        description: organization.description || '',
        logo_url: organization.logo_url || '',
      })
    }
  }, [organization])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)

    try {
      let nextLogoUrl = form.logo_url
      if (logoFile) {
        nextLogoUrl = await uploadMediaFile({
          bucket: 'org-logos',
          userId: user.id,
          file: logoFile,
        })
      }

      const { error: updateError } = await supabase
        .from('organizations')
        .upsert({
          id: user.id,
          email: organization?.email || user.email,
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          description: form.description.trim() || null,
          logo_url: nextLogoUrl || null,
        })

      if (updateError) throw updateError

      await refreshOrganization()
      setLogoFile(null)
      setMessage('Organization profile updated successfully.')
    } catch (err) {
      setError(err.message || 'Failed to update organization settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Organization Settings</CardTitle>
          <CardDescription>
            Update your organization profile details and branding.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}
            {message && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                {message}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="org-name">Organization Name *</Label>
              <Input
                id="org-name"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-phone">Phone Number</Label>
              <Input
                id="org-phone"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Organization Logo</Label>
              <div className="flex items-center gap-4">
                {form.logo_url && (
                  <img
                    src={form.logo_url}
                    alt="Organization logo"
                    className="h-14 w-14 rounded-lg border border-slate-200 object-cover"
                  />
                )}
                <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 px-3.5 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
                  <Upload className="h-4 w-4 text-slate-400" />
                  <span className="truncate">
                    {logoFile ? logoFile.name : 'Upload new logo (max 5MB)'}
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

            <div className="space-y-1.5">
              <Label htmlFor="org-desc">Description</Label>
              <Textarea
                id="org-desc"
                rows={4}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
