import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { WeightField } from './WeightField'

function Harness({
  start,
  onChange,
}: {
  start: number | null
  onChange: (n: number | null) => void
}) {
  const [pounds, setPounds] = useState(start)
  return (
    <WeightField
      aria-label="Weight"
      unit="kg"
      pounds={pounds}
      onPoundsChange={(next) => {
        setPounds(next)
        onChange(next)
      }}
    />
  )
}

it('lets a decimal be typed in kilograms and stores pounds', async () => {
  const onChange = vi.fn()
  render(<Harness start={null} onChange={onChange} />)
  const input = screen.getByLabelText('Weight')
  await userEvent.type(input, '82.5')
  expect(input).toHaveValue('82.5')
  expect(onChange.mock.lastCall?.[0]).toBeCloseTo(181.88, 2)
})

it('does not save invalid text and goes back to the saved value', async () => {
  const onChange = vi.fn()
  render(<Harness start={220.46226218} onChange={onChange} />)
  const input = screen.getByLabelText('Weight')
  await userEvent.click(input)
  await userEvent.keyboard('x')
  expect(input).toHaveAttribute('aria-invalid', 'true')
  await userEvent.tab()
  expect(onChange).not.toHaveBeenCalled()
  expect(input).toHaveValue('100')
})
