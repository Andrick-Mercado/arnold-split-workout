import { formatWeight, fromPounds, parseNumber, toPounds } from './units'

describe('units', () => {
  it.each([20, 60, 61.25, 82.5, 100, 142.5])('keeps %s kg exact after storing pounds', (kg) => {
    expect(fromPounds(toPounds(kg, 'kg'), 'kg')).toBe(kg)
  })

  it('formats in the chosen unit', () => {
    expect(formatWeight(185, 'lb')).toBe('185 lb')
    expect(formatWeight(185, 'kg')).toBe('83.91 kg')
  })

  it('reads typed numbers, including a decimal comma', () => {
    expect(parseNumber('82.5')).toBe(82.5)
    expect(parseNumber('82,5')).toBe(82.5)
    expect(parseNumber(' 80. ')).toBe(80)
  })

  it.each(['', 'abc', '-5', '1e3', '1.2.3', '10000'])('rejects %j', (text) => {
    expect(parseNumber(text)).toBeNull()
  })
})
