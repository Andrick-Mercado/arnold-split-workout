import type * as z from 'zod/mini'
import { defaultProfile } from '@/domain/plan'
import { sortWorkouts } from '@/domain/records'
import type { Workout } from '@/domain/types'
import { LEGACY_KEYS, migrateLegacy } from './legacy'
import type { UserData, WorkoutRepository } from './repository'
import { draftSchema, profileSchema, workoutSchema } from './schema'

// The site can share its web address with other projects, so every key is prefixed.
const PREFIX = 'arnoldSplit:v2:'
const PROFILE = `${PREFIX}profile`
const DRAFT = `${PREFIX}draft`
const WORKOUT = `${PREFIX}workout:`
const DAMAGED = 'arnoldSplit:damaged:'

function parseJson(raw: string | null): unknown {
  if (raw === null) return undefined
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

export function createLocalStorageRepository(storage: Storage): WorkoutRepository {
  const keys = (prefix: string) =>
    Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? '').filter((k) =>
      k.startsWith(prefix),
    )

  let damaged = false

  /** Reads a value. One that does not parse is moved aside, never overwritten. */
  function read<T>(key: string, schema: z.ZodMiniType<T>): T | null {
    const raw = storage.getItem(key)
    if (raw === null) return null
    const result = schema.safeParse(parseJson(raw))
    if (result.success) return result.data
    damaged = true
    storage.setItem(DAMAGED + key, raw)
    storage.removeItem(key)
    return null
  }

  const write = (key: string, value: unknown) => storage.setItem(key, JSON.stringify(value))

  function loadProfile() {
    const saved = read(PROFILE, profileSchema)
    if (saved) return saved
    const plan = storage.getItem(LEGACY_KEYS.plan)
    const progress = storage.getItem(LEGACY_KEYS.progress)
    if (plan === null && progress === null) return defaultProfile()
    // The old keys stay in place, so the previous version still works if it is restored.
    const migrated = migrateLegacy(parseJson(plan), parseJson(progress))
    write(PROFILE, migrated)
    return migrated
  }

  return {
    async load() {
      damaged = false
      const profile = loadProfile()
      const workouts = keys(WORKOUT)
        .map((key) => read(key, workoutSchema))
        .filter((w): w is Workout => w !== null)
      const draft = read(DRAFT, draftSchema)
      return { profile, workouts: sortWorkouts(workouts), draft, damaged }
    },

    async saveProfile(profile) {
      write(PROFILE, profile)
    },

    async saveWorkout(workout) {
      write(WORKOUT + workout.id, workout)
    },

    async deleteWorkout(id) {
      storage.removeItem(WORKOUT + id)
    },

    async saveDraft(draft) {
      if (draft) write(DRAFT, draft)
      else storage.removeItem(DRAFT)
    },

    async replaceAll({ profile, workouts }: UserData) {
      const before = [PROFILE, ...keys(WORKOUT)].map((k) => [k, storage.getItem(k)] as const)
      try {
        for (const [key] of before) storage.removeItem(key)
        write(PROFILE, profile)
        for (const workout of workouts) write(WORKOUT + workout.id, workout)
      } catch (error) {
        for (const key of [PROFILE, ...keys(WORKOUT)]) storage.removeItem(key)
        for (const [key, value] of before) if (value !== null) storage.setItem(key, value)
        throw error
      }
    },

    async clear() {
      // Includes the old version's keys, which would otherwise be migrated again.
      const all = [...keys(PREFIX), ...keys(DAMAGED), ...Object.values(LEGACY_KEYS)]
      for (const key of all) storage.removeItem(key)
    },

    subscribe(onChange) {
      const listener = (event: StorageEvent) => {
        if (event.storageArea !== storage) return
        if (event.key === null || event.key.startsWith(PREFIX)) onChange()
      }
      window.addEventListener('storage', listener)
      return () => window.removeEventListener('storage', listener)
    },
  }
}
