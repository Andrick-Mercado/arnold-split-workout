import { defaultPlan, defaultProfile, planFromIds } from '@/domain/plan'
import type { Baseline, Profile } from '@/domain/types'

/** localStorage keys used by the original single-page version of the app. */
export const LEGACY_KEYS = {
  plan: 'arnoldSplitPlan_v1',
  progress: 'arnoldSplitProgress_v1',
} as const

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const ids = (value: unknown) =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []

const weight = (value: unknown) =>
  typeof value === 'number' && value >= 0 && value <= 100_000 ? value : null

/** Converts version 1 data, skipping anything unreadable. Its weights were in pounds. */
export function migrateLegacy(plan: unknown, progress: unknown): Profile {
  const hasPlan = isRecord(plan) && plan.day1 && plan.day2 && plan.day3
  const exercises = isRecord(progress) && isRecord(progress.exercises) ? progress.exercises : {}
  const baselines: Record<string, Baseline> = {}
  for (const [id, value] of Object.entries(exercises)) {
    if (!isRecord(value)) continue
    const startingWeight = weight(value.startingWeight)
    const pr = weight(value.pr)
    if (startingWeight === null && pr === null) continue
    const lastUpdated = typeof value.lastUpdated === 'string' ? value.lastUpdated : null
    baselines[id] = { startingWeight, pr, lastUpdated }
  }
  return {
    ...defaultProfile(),
    plan: hasPlan
      ? planFromIds({ day1: ids(plan.day1), day2: ids(plan.day2), day3: ids(plan.day3) })
      : defaultPlan(),
    baselines,
  }
}
