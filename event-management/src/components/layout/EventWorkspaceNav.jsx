import { NavLink, Link } from 'react-router-dom'
import {
  ArrowLeft,
  BarChart3,
  Edit3,
  ExternalLink,
  FileText,
  LayoutTemplate,
  Ticket,
  Users,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { Badge } from '../ui/badge'

const STATUS_BADGE = {
  draft: { label: 'Draft', variant: 'secondary' },
  published: { label: 'Published', variant: 'success' },
  closed: { label: 'Closed', variant: 'warning' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
}

export function EventWorkspaceNav({ event }) {
  if (!event) return null

  const badge = STATUS_BADGE[event.status] || STATUS_BADGE.draft

  const tabs = [
    { to: `/events/${event.id}`, label: 'Overview', icon: BarChart3, end: true },
    { to: `/events/${event.id}/edit`, label: 'Details & Media', icon: Edit3 },
    { to: `/events/${event.id}/builder`, label: 'Landing Page', icon: LayoutTemplate },
    { to: `/events/${event.id}/form`, label: 'Registration Form', icon: FileText },
    { to: `/events/${event.id}/tickets`, label: 'Tickets & Capacity', icon: Ticket },
    { to: `/events/${event.id}/participants`, label: 'Participants', icon: Users },
  ]

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>
          <span className="text-slate-300">/</span>
          <h1 className="text-xl font-bold text-slate-900 truncate max-w-md">
            {event.title}
          </h1>
          <Badge variant={badge.variant}>{badge.label}</Badge>
        </div>

        {(event.status === 'published' || event.status === 'closed') && (
          <a
            href={`/event/${event.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View Public Page
          </a>
        )}
      </div>

      <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                )
              }
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </NavLink>
          )
        })}
      </div>
    </div>
  )
}
