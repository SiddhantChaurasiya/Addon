export function getTicketAvailability(event, categories = [], now = new Date()) {
  const activeCategories = categories.filter((cat) => cat.is_active !== false)
  const totalRegistered = categories.reduce(
    (sum, cat) => sum + Number(cat.registered_count || 0),
    0
  )
  const totalCategoryCapacity = activeCategories.reduce(
    (sum, cat) => sum + Number(cat.quantity || 0),
    0
  )

  const eventRemaining =
    event?.max_registrations != null
      ? Math.max(0, Number(event.max_registrations) - totalRegistered)
      : Infinity

  const categoryRemainingTotal = activeCategories.reduce(
    (sum, cat) => sum + Math.max(0, Number(cat.quantity || 0) - Number(cat.registered_count || 0)),
    0
  )

  const effectiveRemaining = Math.min(eventRemaining, categoryRemainingTotal)

  const start = event?.registration_start ? new Date(event.registration_start) : null
  const end = event?.registration_end ? new Date(event.registration_end) : null

  let closedReason = null
  if (!event) {
    closedReason = 'Event not found.'
  } else if (event.status === 'closed') {
    closedReason = 'Registrations have been closed by the organizer.'
  } else if (event.status === 'cancelled') {
    closedReason = 'This event has been cancelled.'
  } else if (event.status !== 'published') {
    closedReason = 'This event is not published yet.'
  } else if (start && now < start) {
    closedReason = `Registration opens on ${start.toLocaleString()}.`
  } else if (end && now > end) {
    closedReason = 'Registration deadline has passed.'
  } else if (activeCategories.length === 0) {
    closedReason = 'No ticket categories are currently available.'
  } else if (effectiveRemaining <= 0) {
    closedReason = 'All seats are sold out.'
  }

  const categoriesWithAvailability = activeCategories.map((cat) => {
    const catRem = Math.max(0, Number(cat.quantity || 0) - Number(cat.registered_count || 0))
    const available = closedReason ? 0 : Math.min(catRem, eventRemaining)
    return {
      ...cat,
      remaining: available,
      isSoldOut: available <= 0,
    }
  })

  return {
    isOpen: closedReason === null,
    closedReason,
    totalRegistered,
    totalCategoryCapacity,
    effectiveRemaining: Number.isFinite(effectiveRemaining) ? effectiveRemaining : categoryRemainingTotal,
    categories: categoriesWithAvailability,
  }
}
