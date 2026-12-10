import { describe, it, expect } from 'vitest'
import { validateDynamicForm } from '../formValidation'

describe('validateDynamicForm', () => {
  const schema = [
    { key: 'full_name', label: 'Full Name', type: 'short_text', required: true },
    { key: 'email', label: 'Email', type: 'email', required: true },
    { key: 'phone', label: 'Phone', type: 'phone', required: false },
    { key: 'interests', label: 'Interests', type: 'checkbox', required: true },
  ]

  it('passes valid input', () => {
    const res = validateDynamicForm(schema, {
      full_name: 'Jane Doe',
      email: 'jane@example.com',
      phone: '+91 98765 43210',
      interests: ['AI', 'Web'],
    })
    expect(res.isValid).toBe(true)
    expect(res.errors).toEqual({})
  })

  it('catches missing required fields and invalid email/phone', () => {
    const res = validateDynamicForm(schema, {
      full_name: '',
      email: 'not-an-email',
      phone: 'abc',
      interests: [],
    })
    expect(res.isValid).toBe(false)
    expect(res.errors.full_name).toBeDefined()
    expect(res.errors.email).toBeDefined()
    expect(res.errors.phone).toBeDefined()
    expect(res.errors.interests).toBeDefined()
  })
})
