import { type ComponentProps, useState } from 'react'
import { Input } from '@/components/ui/input'
import { parseNumber } from '@/domain/units'

type Props = Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  value: number | null
  onValueChange: (value: number | null) => void
  integer?: boolean
}

/** A number input that keeps what was typed, such as "82.", while it is being edited. */
export function NumberField({ value, onValueChange, integer, onBlur, ...props }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? (value === null ? '' : String(value))
  const invalid = text.trim() !== '' && parseNumber(text) === null

  return (
    <Input
      {...props}
      inputMode={integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      aria-invalid={invalid || undefined}
      value={text}
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        const next = event.target.value
        setDraft(next)
        const parsed = parseNumber(next)
        // Half-typed or invalid text never replaces a saved number.
        if (parsed === null && next.trim() !== '') return
        onValueChange(parsed !== null && integer ? Math.round(parsed) : parsed)
      }}
      onBlur={(event) => {
        setDraft(null)
        onBlur?.(event)
      }}
    />
  )
}
