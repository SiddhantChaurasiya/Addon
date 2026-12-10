import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Calendar, Loader2, Upload } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { uploadMediaFile } from '../lib/storage'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

export function SignupPage() {
  const navigate = useNavigate()
  const { refreshOrganization } = useAuth()

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    description: '',
  })
  const [logoFile, setLogoFile] = useState(null)
  const [error, setError] = useState('')
  const [infoMessage, setInfoMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfoMessage('')

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    try {
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            organization_name: form.name.trim(),
          },
        },
      })

      if (signUpError) throw signUpError

      const userId = authData.user?.id
      if (!userId) {
        throw new Error('Could not create user account.')
      }

      if (!authData.session) {
        setInfoMessage(
          'Account created! Please check your email to verify your address, then sign in.'
        )
        setSubmitting(false)
        return
      }

      let logoUrl = null
      if (logoFile) {
        logoUrl = await uploadMediaFile({
          bucket: 'org-logos',
          userId,
          file: logoFile,
        })
      }

      const { error: orgError } = await supabase.from('organizations').insert({
        id: userId,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim() || null,
        description: form.description.trim() || null,
        logo_url: logoUrl,
      })

      if (orgError) throw orgError

      await refreshOrganization()
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.message || 'Failed to register organization.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link to="/" className="mb-8 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
          <Calendar className="h-5 w-5" />
        </div>
        <span className="text-xl font-bold tracking-tight text-slate-900">EventForge</span>
      </Link>

      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Create Organization Account</CardTitle>
          <CardDescription>
            Register your organization to start creating events and collecting registrations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                {infoMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="name">Organization Name *</Label>
              <Input
                id="name"
                name="name"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="Acme Tech Community"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="hello@acme.org"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="logo">Organization Logo</Label>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 px-3.5 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
                <Upload className="h-4 w-4 text-slate-400" />
                <span className="truncate">
                  {logoFile ? logoFile.name : 'Upload PNG/JPG logo (optional, max 5MB)'}
                </span>
                <input
                  id="logo"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Organization Description</Label>
              <Textarea
                id="description"
                name="description"
                rows={3}
                value={form.description}
                onChange={handleChange}
                placeholder="Tell attendees about your organization..."
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Creating account...' : 'Create Account'}
            </Button>

            <p className="text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-blue-600 hover:underline">
                Log in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
