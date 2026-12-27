import * as z from 'zod/mini'
import { sortWorkouts } from '@/domain/records'
import { migrateLegacy } from './legacy'
import type { UserData } from './repository'
import { profileSchema, workoutSchema } from './schema'

const backupSchema = z.object({
  version: z.literal(2),
  profile: profileSchema,
  workouts: z.array(workoutSchema),
})

const legacySchema = z.object({
  plan: z.optional(z.record(z.string(), z.unknown())),
  progress: z.optional(z.record(z.string(), z.unknown())),
})

export function createBackup(data: UserData, now = new Date()): string {
  const { profile, workouts } = data
  return JSON.stringify({ version: 2, exportedAt: now.toISOString(), profile, workouts }, null, 2)
}

/** Reads a backup from this version or the original app. Throws if it is neither. */
export function parseBackup(text: string): UserData {
  const json: unknown = JSON.parse(text)
  const current = backupSchema.safeParse(json)
  if (current.success) {
    const { profile, workouts } = current.data
    return { profile, workouts: sortWorkouts(workouts) }
  }
  const legacy = legacySchema.safeParse(json)
  if (legacy.success && (legacy.data.plan || legacy.data.progress)) {
    return { profile: migrateLegacy(legacy.data.plan, legacy.data.progress), workouts: [] }
  }
  throw new Error('This file is not an Arnold Split backup.')
}
