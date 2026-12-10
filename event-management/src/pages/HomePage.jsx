import { Link } from 'react-router-dom'
import { Calendar, CheckCircle2, LayoutTemplate, ShieldCheck, Users, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Button } from '../components/ui/button'

export function HomePage() {
  const { user } = useAuth()

  const features = [
    {
      icon: LayoutTemplate,
      title: 'No-Code Landing Page Builder',
      desc: 'Customize themes, fonts, banners, and reorderable sections with live preview before publishing.',
    },
    {
      icon: CheckCircle2,
      title: 'Dynamic Registration Forms',
      desc: 'Collect exactly what you need with text, dropdown, radio, checkbox, date, and validated fields.',
    },
    {
      icon: Users,
      title: 'Tickets, Capacity & CSV Export',
      desc: 'Manage multiple free ticket categories with atomic seat locking, participant search, and CSV export.',
    },
    {
      icon: ShieldCheck,
      title: 'Multi-Tenant Security',
      desc: 'PostgreSQL Row Level Security isolates every organization’s events and participant records on the server.',
    },
  ]

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Calendar className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">EventForge</span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard">
                <Button>
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost">Log in</Button>
                </Link>
                <Link to="/signup">
                  <Button>Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 text-center">
        <div className="mx-auto max-w-3xl space-y-6">
          <span className="inline-flex items-center rounded-full bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
            Free Event Management &amp; Registration Platform
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Build, publish, and manage event registrations in minutes.
          </h1>
          <p className="text-lg text-slate-600">
            Create custom event landing pages, design dynamic registration forms, control ticket
            capacities, and export participant lists — all from one organization dashboard.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link to={user ? '/dashboard' : '/signup'}>
              <Button size="lg">
                {user ? 'Open Organization Dashboard' : 'Create Organization Account'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {!user && (
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feat) => {
              const Icon = feat.icon
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
                >
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-slate-900">{feat.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{feat.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
