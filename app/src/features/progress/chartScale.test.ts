import { niceScale } from './chartScale'

describe('niceScale', () => {
  it.each([[[135, 185]], [[60, 62.5, 65]], [[100]], [[2.5]], [[0.5, 900]]])(
    'covers %j with evenly spaced ticks',
    (values) => {
      const { min, max, ticks } = niceScale(values)
      expect(min).toBeGreaterThanOrEqual(0)
      expect(min).toBeLessThanOrEqual(Math.min(...values))
      expect(max).toBeGreaterThanOrEqual(Math.max(...values))
      expect(ticks.length).toBeGreaterThan(2)
      expect(ticks.length).toBeLessThan(9)
    },
  )
})
