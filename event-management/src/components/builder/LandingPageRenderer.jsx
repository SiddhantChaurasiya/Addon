import { Calendar, Clock, MapPin, Video, Mail, Phone, Globe } from 'lucide-react'
import { formatDate, formatTime } from '../../lib/utils'

export function LandingPageRenderer({ event, config, children }) {
  if (!event) return null

  const theme = config?.theme || {}
  const hero = config?.hero || {}
  const sections = (config?.sections || []).filter((s) => s.enabled !== false)

  const primaryColor = theme.primaryColor || '#2563eb'
  const accentColor = theme.accentColor || '#0f172a'
  const backgroundColor = theme.backgroundColor || '#ffffff'
  const fontFamily = theme.fontFamily || 'Inter, system-ui, sans-serif'

  return (
    <div style={{ backgroundColor, fontFamily }} className="min-h-screen text-slate-900">
      {/* Hero Section */}
      <header
        className="relative overflow-hidden border-b border-slate-200"
        style={{ backgroundColor: accentColor, color: '#ffffff' }}
      >
        {event.banner_url && (
          <img
            src={event.banner_url}
            alt={event.title}
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
        )}
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-4 mb-6">
            {event.logo_url && (
              <img
                src={event.logo_url}
                alt={event.organizer_name}
                className="h-14 w-14 rounded-xl border border-white/20 bg-white object-cover"
              />
            )}
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              {event.category} • {event.mode?.toUpperCase()}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            {hero.heading || event.title}
          </h1>
          {(hero.subheading || event.description) && (
            <p className="mt-4 max-w-2xl text-base text-slate-200 sm:text-lg">
              {hero.subheading || event.description}
            </p>
          )}

          {Array.isArray(hero.highlights) && hero.highlights.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {hero.highlights.filter(Boolean).map((item, idx) => (
                <span
                  key={idx}
                  className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs"
                >
                  {item}
                </span>
              ))}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-slate-200">
            <span className="inline-flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {formatDate(event.event_date)}
            </span>
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" />
              {formatTime(event.start_time)} – {formatTime(event.end_time)}
            </span>
            {event.venue_name && (
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                {event.venue_name}
              </span>
            )}
            {event.mode !== 'offline' && (
              <span className="inline-flex items-center gap-2">
                <Video className="h-4 w-4" />
                Online Access Available
              </span>
            )}
          </div>

          {children && (
            <div className="mt-8">
              <a
                href="#register-section"
                className="inline-flex items-center rounded-lg px-6 py-3 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-90"
                style={{ backgroundColor: primaryColor }}
              >
                {hero.ctaText || 'Register Now'}
              </a>
            </div>
          )}
        </div>
      </header>

      {/* Ordered JSON Sections */}
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-14">
        {sections.map((section) => (
          <section key={section.id} className="space-y-4">
            <div className="flex items-center gap-3">
              <span
                className="h-6 w-1.5 rounded-full"
                style={{ backgroundColor: primaryColor }}
              />
              <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            </div>

            {section.type === 'about' && (
              <div className="rounded-xl border border-slate-200 bg-white/80 p-6 text-slate-700 leading-relaxed whitespace-pre-line">
                {section.data?.content || event.description}
              </div>
            )}

            {section.type === 'schedule' && (
              <div className="space-y-3">
                {(section.data?.items || []).length === 0 ? (
                  <p className="text-sm text-slate-500">Schedule details coming soon.</p>
                ) : (
                  (section.data?.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <span
                        className="shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold text-white w-fit"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {item.time || 'TBA'}
                      </span>
                      <div>
                        <h3 className="font-semibold text-slate-900">{item.title}</h3>
                        {item.description && (
                          <p className="mt-1 text-sm text-slate-600">{item.description}</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {section.type === 'speakers' && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(section.data?.items || []).length === 0 ? (
                  <p className="text-sm text-slate-500">Speakers will be announced soon.</p>
                ) : (
                  (section.data?.items || []).map((spk, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
                    >
                      <div className="flex items-center gap-3">
                        {spk.imageUrl ? (
                          <img
                            src={spk.imageUrl}
                            alt={spk.name}
                            className="h-12 w-12 rounded-full object-cover border border-slate-200"
                          />
                        ) : (
                          <div
                            className="flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold text-white"
                            style={{ backgroundColor: primaryColor }}
                          >
                            {(spk.name || 'S')[0].toUpperCase()}
                          </div>
                        )}
                        <div>
                          <h3 className="font-semibold text-slate-900">{spk.name}</h3>
                          {spk.role && <p className="text-xs text-slate-500">{spk.role}</p>}
                        </div>
                      </div>
                      {spk.bio && <p className="text-sm text-slate-600">{spk.bio}</p>}
                    </div>
                  ))
                )}
              </div>
            )}

            {section.type === 'sponsors' && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(section.data?.items || []).length === 0 ? (
                  <p className="text-sm text-slate-500">Sponsors to be announced.</p>
                ) : (
                  (section.data?.items || []).map((sp, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"
                    >
                      {sp.logoUrl && (
                        <img
                          src={sp.logoUrl}
                          alt={sp.name}
                          className="h-12 w-12 rounded-lg object-contain border border-slate-100"
                        />
                      )}
                      <div>
                        <h3 className="font-semibold text-slate-900">{sp.name}</h3>
                        {sp.tier && (
                          <span className="text-xs font-medium text-slate-500">{sp.tier}</span>
                        )}
                        {sp.website && (
                          <a
                            href={sp.website}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 flex items-center gap-1 text-xs hover:underline"
                            style={{ color: primaryColor }}
                          >
                            <Globe className="h-3 w-3" />
                            Website
                          </a>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {section.type === 'venue' && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
                {event.venue_name && (
                  <p className="font-semibold text-slate-900">{event.venue_name}</p>
                )}
                {event.venue_address && (
                  <p className="text-sm text-slate-600">{event.venue_address}</p>
                )}
                {section.data?.note && (
                  <p className="text-sm text-slate-600 pt-1">{section.data.note}</p>
                )}
              </div>
            )}

            {section.type === 'faqs' && (
              <div className="space-y-3">
                {(section.data?.items || []).map((faq, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="font-semibold text-slate-900">{faq.question}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{faq.answer}</p>
                  </div>
                ))}
              </div>
            )}

            {section.type === 'contact' && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-2">
                <p className="font-semibold text-slate-900">{event.organizer_name}</p>
                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                  {(section.data?.email || event.contact_email) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-4 w-4" />
                      {section.data?.email || event.contact_email}
                    </span>
                  )}
                  {(section.data?.phone || event.contact_phone) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-4 w-4" />
                      {section.data?.phone || event.contact_phone}
                    </span>
                  )}
                </div>
                {section.data?.note && (
                  <p className="text-sm text-slate-500 pt-1">{section.data.note}</p>
                )}
              </div>
            )}
          </section>
        ))}

        {/* Ticket & Registration Slot */}
        {children && (
          <section id="register-section" className="border-t border-slate-200 pt-10">
            {children}
          </section>
        )}
      </main>
    </div>
  )
}
