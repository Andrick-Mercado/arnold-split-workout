import type { Unit } from './types'

const LB_PER_KG = 2.2046226218

const round = (value: number) => Math.round(value * 100) / 100

/** Weights are stored in pounds without rounding, so 60 kg reads back as 60 kg. */
export function fromPounds(pounds: number, unit: Unit): number {
  return round(unit === 'kg' ? pounds / LB_PER_KG : pounds)
}

export function toPounds(value: number, unit: Unit): number {
  return unit === 'kg' ? value * LB_PER_KG : value
}

export function formatWeight(pounds: number, unit: Unit): string {
  return `${fromPounds(pounds, unit)} ${unit}`
}

/** Reads a typed number. Accepts a decimal comma; returns null for blank or invalid text. */
export function parseNumber(text: string): number | null {
  const cleaned = text.trim().replace(',', '.')
  if (!/^(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null
  const value = Number(cleaned)
  return value <= 9999 ? value : null
}
