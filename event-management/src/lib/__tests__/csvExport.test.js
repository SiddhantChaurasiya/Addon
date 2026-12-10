import { describe, it, expect } from 'vitest'
import { buildParticipantsCsv, escapeCsvCell } from '../csvExport'

describe('csvExport', () => {
  it('escapes quotes and neutralizes formula injection', () => {
    expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""')
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"')
    expect(escapeCsvCell('+cmd')).toBe('"\'+cmd"')
  })

  it('builds CSV with custom form fields', () => {
    const schema = [
      { key: 'full_name', label: 'Full Name' },
      { key: 'college', label: 'College' },
    ]
    const regs = [
      {
        registration_code: 'REG-1234',
        status: 'confirmed',
        ticket_category_id: 't1',
        participant_name: 'Alice',
        participant_email: 'alice@example.com',
        participant_phone: '9999999999',
        created_at: '2026-12-09T10:00:00Z',
        form_responses: { full_name: 'Alice', college: 'MIT' },
      },
    ]
    const csv = buildParticipantsCsv(regs, schema, { t1: 'Student Pass' })
    const lines = csv.split('\r\n')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toContain('"College"')
    expect(lines[1]).toContain('"Student Pass"')
    expect(lines[1]).toContain('"MIT"')
  })
})
