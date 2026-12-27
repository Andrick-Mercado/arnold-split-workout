import { findExercise } from './catalog'
import type { DayId, Profile, Workout, WorkoutDraft, WorkoutEntry, WorkoutSet } from './types'

const emptySet = (): WorkoutSet => ({ weight: null, reps: null, done: false })

export function createDraft(profile: Profile, dayId: DayId, now = new Date()): WorkoutDraft {
  return {
    id: crypto.randomUUID(),
    dayId,
    startedAt: now.toISOString(),
    rest: null,
    entries: profile.plan[dayId].flatMap((planned) => {
      const exercise = findExercise(planned.exerciseId, profile.customExercises)
      if (!exercise) return []
      return [
        {
          exerciseId: exercise.id,
          exerciseName: exercise.name,
          targetReps: planned.reps,
          sets: Array.from({ length: planned.sets }, emptySet),
        },
      ]
    }),
  }
}

function mapEntry(
  draft: WorkoutDraft,
  exerciseId: string,
  change: (entry: WorkoutEntry) => WorkoutEntry,
): WorkoutDraft {
  return {
    ...draft,
    entries: draft.entries.map((e) => (e.exerciseId === exerciseId ? change(e) : e)),
  }
}

export function updateSet(
  draft: WorkoutDraft,
  exerciseId: string,
  index: number,
  patch: Partial<WorkoutSet>,
): WorkoutDraft {
  return mapEntry(draft, exerciseId, (entry) => ({
    ...entry,
    sets: entry.sets.map((set, i) => (i === index ? { ...set, ...patch } : set)),
  }))
}

export function addSet(draft: WorkoutDraft, exerciseId: string): WorkoutDraft {
  return mapEntry(draft, exerciseId, (e) => ({ ...e, sets: [...e.sets, emptySet()] }))
}

export function removeLastSet(draft: WorkoutDraft, exerciseId: string): WorkoutDraft {
  return mapEntry(draft, exerciseId, (e) =>
    e.sets.length > 1 ? { ...e, sets: e.sets.slice(0, -1) } : e,
  )
}

/** What a blank set is assumed to be: the set above it, or the same set last time. */
export function suggestSet(
  entry: WorkoutEntry,
  index: number,
  last: readonly WorkoutSet[],
): Pick<WorkoutSet, 'weight' | 'reps'> {
  const above = entry.sets.slice(0, index).findLast((s) => s.done)
  const before = last[index] ?? last.at(-1)
  return {
    weight: above?.weight ?? before?.weight ?? null,
    reps: before?.reps ?? above?.reps ?? null,
  }
}

export function countSets(entries: readonly WorkoutEntry[]) {
  const sets = entries.flatMap((e) => e.sets)
  return { done: sets.filter((s) => s.done).length, total: sets.length }
}

/** Keeps only completed sets. Returns null when nothing was completed. */
export function finishDraft(draft: WorkoutDraft, now = new Date()): Workout | null {
  const { rest: _, ...rest } = draft
  const entries = draft.entries
    .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
    .filter((e) => e.sets.length > 0)
  if (entries.length === 0) return null
  return { ...rest, entries, finishedAt: now.toISOString() }
}
