const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^[+]?[\d\s\-().]{7,20}$/

export function validateDynamicForm(schema = [], values = {}) {
  const errors = {}

  for (const field of schema) {
    const rawValue = values[field.key]
    const isEmpty =
      rawValue === undefined ||
      rawValue === null ||
      (typeof rawValue === 'string' && rawValue.trim() === '') ||
      (Array.isArray(rawValue) && rawValue.length === 0)

    if (field.required && isEmpty) {
      errors[field.key] = `${field.label} is required.`
      continue
    }

    if (isEmpty) continue

    if (field.type === 'email' && !EMAIL_REGEX.test(String(rawValue).trim())) {
      errors[field.key] = 'Please enter a valid email address.'
    } else if (field.type === 'phone' && !PHONE_REGEX.test(String(rawValue).trim())) {
      errors[field.key] = 'Please enter a valid phone number.'
    } else if (field.type === 'number' && Number.isNaN(Number(rawValue))) {
      errors[field.key] = 'Please enter a valid number.'
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  }
}
