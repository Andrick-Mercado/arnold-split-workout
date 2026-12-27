import { findExercise } from './catalog'
import type { DayId, Exercise, Plan, PlannedExercise, Profile, Workout } from './types'
import { DAY_IDS } from './types'

export const DAYS: Record<DayId, { label: string; name: string }> = {
  day1: { label: 'Day 1', name: 'Chest & Back' },
  day2: { label: 'Day 2', name: 'Shoulders & Arms' },
  day3: { label: 'Day 3', name: 'Legs' },
}

export const MAX_SETS = 12

const DEFAULT_IDS: Record<DayId, string[]> = {
  day1: [
    'barbell-bench-press',
    'incline-dumbbell-press',
    'lat-pulldown',
    'chest-supported-t-bar-row',
    'dumbbell-flyes',
    'seated-cable-row',
  ],
  day2: [
    'barbell-overhead-press',
    'dumbbell-lateral-raises',
    'rear-delt-flyes',
    'barbell-curl',
    'tricep-pushdown',
    'hammer-curl',
    'overhead-tricep-extension',
  ],
  day3: [
    'barbell-squat',
    'leg-press',
    'romanian-deadlift',
    'leg-extensions',
    'lying-leg-curl',
    'standing-calf-raises',
  ],
}

export function planFromIds(ids: Record<DayId, readonly string[]>): Plan {
  const day = (dayId: DayId) =>
    [...new Set(ids[dayId])].flatMap((id) => {
      const exercise = findExercise(id)
      return exercise ? [toPlanned(exercise)] : []
    })
  return { day1: day('day1'), day2: day('day2'), day3: day('day3') }
}

export function defaultPlan(): Plan {
  return planFromIds(DEFAULT_IDS)
}

export function defaultProfile(): Profile {
  return {
    schemaVersion: 2,
    plan: defaultPlan(),
    baselines: {},
    customExercises: [],
    settings: { unit: 'lb', restSeconds: 90 },
  }
}

export function toPlanned(exercise: Exercise): PlannedExercise {
  return { exerciseId: exercise.id, sets: exercise.sets, reps: exercise.reps }
}

export function addToDay(plan: Plan, dayId: DayId, exercise: Exercise): Plan {
  if (plan[dayId].some((p) => p.exerciseId === exercise.id)) return plan
  return { ...plan, [dayId]: [...plan[dayId], toPlanned(exercise)] }
}

export function removeFromDay(plan: Plan, dayId: DayId, exerciseId: string): Plan {
  return { ...plan, [dayId]: plan[dayId].filter((p) => p.exerciseId !== exerciseId) }
}

export function moveInDay(plan: Plan, dayId: DayId, exerciseId: string, offset: -1 | 1): Plan {
  const day = [...plan[dayId]]
  const from = day.findIndex((p) => p.exerciseId === exerciseId)
  const to = from + offset
  const item = day[from]
  if (!item || to < 0 || to >= day.length) return plan
  day.splice(from, 1)
  day.splice(to, 0, item)
  return { ...plan, [dayId]: day }
}

export function updateInDay(
  plan: Plan,
  dayId: DayId,
  exerciseId: string,
  patch: Partial<Pick<PlannedExercise, 'sets' | 'reps'>>,
): Plan {
  return {
    ...plan,
    [dayId]: plan[dayId].map((p) => (p.exerciseId === exerciseId ? { ...p, ...patch } : p)),
  }
}

/** The day after the most recent workout, so the app opens where the user left off. */
export function nextDay(workouts: readonly Workout[]): DayId {
  const last = workouts[0]
  if (!last) return 'day1'
  return DAY_IDS[(DAY_IDS.indexOf(last.dayId) + 1) % DAY_IDS.length] ?? 'day1'
}
