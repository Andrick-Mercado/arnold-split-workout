import type { Baseline, Workout, WorkoutSet } from './types'

/** Workouts are always kept newest first. */
export function sortWorkouts(workouts: readonly Workout[]): Workout[] {
  return [...workouts].sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

/** The heaviest completed set, or null for bodyweight-only work. */
export function topSet(sets: readonly WorkoutSet[]): { weight: number; reps: number } | null {
  let top: { weight: number; reps: number } | null = null
  for (const { weight, reps, done } of sets) {
    if (!done || !weight || !reps) continue
    if (!top || weight > top.weight || (weight === top.weight && reps > top.reps)) {
      top = { weight, reps }
    }
  }
  return top
}

export function lastSets(workouts: readonly Workout[], exerciseId: string): WorkoutSet[] {
  for (const workout of workouts) {
    const entry = workout.entries.find((e) => e.exerciseId === exerciseId)
    if (entry) return entry.sets
  }
  return []
}

export interface HistoryPoint {
  workoutId: string
  date: string
  weight: number
  reps: number
}

/** The top set of each session, oldest first. */
export function exerciseHistory(workouts: readonly Workout[], exerciseId: string): HistoryPoint[] {
  return workouts
    .flatMap((w) => {
      const entry = w.entries.find((e) => e.exerciseId === exerciseId)
      const top = entry && topSet(entry.sets)
      return top ? [{ workoutId: w.id, date: w.startedAt, ...top }] : []
    })
    .reverse()
}

/**
 * The better of the PR typed in by hand and the best logged set. It is worked out
 * each time, so deleting a mistaken workout also corrects the PR.
 */
export function personalRecord(
  workouts: readonly Workout[],
  baseline: Baseline | undefined,
  exerciseId: string,
): number | null {
  const weights = exerciseHistory(workouts, exerciseId).map((p) => p.weight)
  if (baseline?.pr) weights.push(baseline.pr)
  return weights.length > 0 ? Math.max(...weights) : null
}

export interface NewRecord {
  exerciseId: string
  exerciseName: string
  weight: number
  previous: number
}

/** Records this workout beat. A first-ever log is a starting point, not a record. */
export function newRecords(
  workout: Workout,
  earlier: readonly Workout[],
  baselines: Record<string, Baseline>,
): NewRecord[] {
  return workout.entries.flatMap(({ exerciseId, exerciseName, sets }) => {
    const top = topSet(sets)
    const previous = personalRecord(earlier, baselines[exerciseId], exerciseId)
    if (!top || previous === null || top.weight <= previous) return []
    return [{ exerciseId, exerciseName, weight: top.weight, previous }]
  })
}
