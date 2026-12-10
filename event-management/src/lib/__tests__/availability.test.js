import { describe, it, expect } from 'vitest'
import { getTicketAvailability } from '../availability'

describe('getTicketAvailability', () => {
  const baseEvent = {
    status: 'published',
    max_registrations: null,
    registration_start: null,
    registration_end: null,
  }

  const baseTickets = [
    { id: 't1', name: 'General', quantity: 50, registered_count: 10, is_active: true },
    { id: 't2', name: 'VIP', quantity: 10, registered_count: 10, is_active: true },
  ]

  it('computes remaining seats per category when event is open', () => {
    const res = getTicketAvailability(baseEvent, baseTickets, new Date('2026-12-01T10:00:00Z'))
    expect(res.isOpen).toBe(true)
    expect(res.totalRegistered).toBe(20)
    expect(res.effectiveRemaining).toBe(40)
    expect(res.categories[0].remaining).toBe(40)
    expect(res.categories[0].isSoldOut).toBe(false)
    expect(res.categories[1].remaining).toBe(0)
    expect(res.categories[1].isSoldOut).toBe(true)
  })

  it('respects event-level max_registrations cap', () => {
    const cappedEvent = { ...baseEvent, max_registrations: 25 }
    const res = getTicketAvailability(cappedEvent, baseTickets)
    expect(res.isOpen).toBe(true)
    expect(res.effectiveRemaining).toBe(5)
    expect(res.categories[0].remaining).toBe(5)
  })

  it('closes registrations when end date has passed', () => {
    const expiredEvent = {
      ...baseEvent,
      registration_end: '2026-11-01T00:00:00Z',
    }
    const res = getTicketAvailability(expiredEvent, baseTickets, new Date('2026-12-01T10:00:00Z'))
    expect(res.isOpen).toBe(false)
    expect(res.closedReason).toMatch(/deadline/i)
    expect(res.categories[0].remaining).toBe(0)
  })

  it('closes registrations when event status is not published', () => {
    const draftEvent = { ...baseEvent, status: 'draft' }
    const res = getTicketAvailability(draftEvent, baseTickets)
    expect(res.isOpen).toBe(false)
    expect(res.categories[0].isSoldOut).toBe(true)
  })
})
