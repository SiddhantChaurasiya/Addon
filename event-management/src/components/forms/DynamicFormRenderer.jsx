import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'
import { Label } from '../ui/label'
import { Select } from '../ui/select'

export function DynamicFormRenderer({ schema = [], values = {}, errors = {}, onChange }) {
  const handleCheckboxToggle = (fieldKey, optionValue) => {
    const current = Array.isArray(values[fieldKey]) ? values[fieldKey] : []
    const exists = current.includes(optionValue)
    const next = exists
      ? current.filter((item) => item !== optionValue)
      : [...current, optionValue]
    onChange(fieldKey, next)
  }

  return (
    <div className="space-y-4">
      {schema.map((field) => {
        const val = values[field.key]
        const err = errors[field.key]

        return (
          <div key={field.id} className="space-y-1.5">
            <Label htmlFor={`dyn_${field.key}`}>
              {field.label}
              {field.required && <span className="ml-1 text-red-600">*</span>}
            </Label>

            {field.type === 'short_text' && (
              <Input
                id={`dyn_${field.key}`}
                type="text"
                placeholder={field.placeholder || ''}
                value={val || ''}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}

            {field.type === 'email' && (
              <Input
                id={`dyn_${field.key}`}
                type="email"
                placeholder={field.placeholder || 'name@example.com'}
                value={val || ''}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}

            {field.type === 'phone' && (
              <Input
                id={`dyn_${field.key}`}
                type="tel"
                placeholder={field.placeholder || '+91 98765 43210'}
                value={val || ''}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}

            {field.type === 'number' && (
              <Input
                id={`dyn_${field.key}`}
                type="number"
                placeholder={field.placeholder || ''}
                value={val ?? ''}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}

            {field.type === 'date' && (
              <Input
                id={`dyn_${field.key}`}
                type="date"
                value={val || ''}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}

            {field.type === 'long_text' && (
              <Textarea
                id={`dyn_${field.key}`}
                rows={3}
                placeholder={field.placeholder || ''}
                value={val || ''}
                onChange={(e) => onChange(field.key, e.target.value)}
              />
            )}

            {field.type === 'dropdown' && (
              <Select
                id={`dyn_${field.key}`}
                value={val || ''}
                onChange={(e) => onChange(field.key, e.target.value)}
              >
                <option value="">Select an option...</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            )}

            {field.type === 'radio' && (
              <div className="space-y-2 pt-1">
                {(field.options || []).map((opt) => (
                  <label key={opt} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name={`dyn_${field.key}`}
                      value={opt}
                      checked={val === opt}
                      onChange={() => onChange(field.key, opt)}
                      className="h-4 w-4 text-blue-600"
                    />
                    {opt}
                  </label>
                ))}
              </div>
            )}

            {field.type === 'checkbox' && (
              <div className="space-y-2 pt-1">
                {(field.options || []).map((opt) => {
                  const checked = Array.isArray(val) && val.includes(opt)
                  return (
                    <label key={opt} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleCheckboxToggle(field.key, opt)}
                        className="h-4 w-4 rounded text-blue-600"
                      />
                      {opt}
                    </label>
                  )
                })}
              </div>
            )}

            {err && <p className="text-xs text-red-600">{err}</p>}
          </div>
        )
      })}
    </div>
  )
}
