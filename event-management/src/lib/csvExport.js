const FORMULA_PREFIXES = ['=', '+', '-', '@', '\t', '\r']

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""'
  let str = Array.isArray(value) ? value.join('; ') : String(value)

  // Neutralize spreadsheet formula injection
  if (str.length > 0 && FORMULA_PREFIXES.includes(str[0])) {
    str = `'${str}`
  }

  const escaped = str.replace(/"/g, '""')
  return `"${escaped}"`
}

export function buildParticipantsCsv(registrations = [], formSchema = [], ticketMap = {}) {
  const customFields = formSchema.filter(
    (f) => !['full_name', 'email', 'phone'].includes(f.key)
  )

  const headers = [
    'Registration Code',
    'Status',
    'Ticket Category',
    'Participant Name',
    'Email',
    'Phone',
    'Registered At',
    ...customFields.map((f) => f.label),
  ]

  const rows = registrations.map((reg) => {
    const responses = reg.form_responses || {}
    const ticketName = ticketMap[reg.ticket_category_id] || reg.ticket_name || ''
    return [
      reg.registration_code,
      reg.status,
      ticketName,
      reg.participant_name,
      reg.participant_email,
      reg.participant_phone || '',
      reg.created_at ? new Date(reg.created_at).toISOString() : '',
      ...customFields.map((f) => responses[f.key] ?? ''),
    ]
      .map(escapeCsvCell)
      .join(',')
  })

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')
}

export function downloadCsv(filename, csvContent) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
