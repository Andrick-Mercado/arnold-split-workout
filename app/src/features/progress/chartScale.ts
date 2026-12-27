export interface Scale {
  min: number
  max: number
  ticks: number[]
}

/** Round-numbered axis covering the values. It does not start at zero: this is a trend line. */
export function niceScale(values: readonly number[], target = 4): Scale {
  const low = Math.min(...values)
  const high = Math.max(...values)
  const span = high - low || Math.max(high * 0.2, 1)
  const rough = span / target
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = ([1, 2, 5, 10].find((m) => m * power >= rough) ?? 10) * power
  const min = Math.max(0, Math.floor((low - step / 2) / step) * step)
  const max = Math.ceil((high + step / 2) / step) * step
  const count = Math.round((max - min) / step)
  const ticks = Array.from({ length: count + 1 }, (_, i) => Number((min + i * step).toFixed(4)))
  return { min, max, ticks }
}
