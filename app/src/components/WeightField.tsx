import type { ComponentProps } from 'react'
import type { Unit } from '@/domain/types'
import { fromPounds, toPounds } from '@/domain/units'
import { NumberField } from './NumberField'

type Props = Omit<ComponentProps<typeof NumberField>, 'value' | 'onValueChange'> & {
  pounds: number | null
  unit: Unit
  onPoundsChange: (pounds: number | null) => void
}

/** Shows and edits a weight in the user's unit while storing pounds. */
export function WeightField({ pounds, unit, onPoundsChange, ...props }: Props) {
  return (
    <NumberField
      {...props}
      value={pounds === null ? null : fromPounds(pounds, unit)}
      onValueChange={(value) => onPoundsChange(value === null ? null : toPounds(value, unit))}
    />
  )
}
