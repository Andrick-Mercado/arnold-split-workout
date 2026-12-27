import type { Workout, WorkoutSet } from '@/domain/types'

export const set = (weight: number | null, reps: number | null, done = true): WorkoutSet => ({
  weight,
  reps,
  done,
})

/** A workout with one exercise, on the given day of January 2026. */
export function workout(day: number, sets: WorkoutSet[], patch: Partial<Workout> = {}): Workout {
  const date = `2026-01-${String(day).padStart(2, '0')}`
  return {
    id: `w${day}`,
    dayId: 'day1',
    startedAt: `${date}T10:00:00.000Z`,
    finishedAt: `${date}T11:00:00.000Z`,
    entries: [
      {
        exerciseId: 'barbell-bench-press',
        exerciseName: 'Barbell Bench Press',
        targetReps: '8-12',
        sets,
      },
    ],
    ...patch,
  }
}
