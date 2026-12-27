export const DAY_IDS = ['day1', 'day2', 'day3'] as const
export type DayId = (typeof DAY_IDS)[number]

export const MUSCLES = [
  'Abs',
  'Back',
  'Biceps',
  'Calves',
  'Chest',
  'Glutes',
  'Hamstrings',
  'Quads',
  'Shoulders',
  'Triceps',
] as const
export type Muscle = (typeof MUSCLES)[number]

export type Unit = 'lb' | 'kg'

export interface Exercise {
  id: string
  name: string
  muscle: Muscle
  equipment: string
  tip: string
  /** Path inside the GIF library, or null when there is no demo. */
  gif: string | null
  /** Default prescription, copied into the plan when the exercise is added. */
  sets: number
  reps: string
}

export interface PlannedExercise {
  exerciseId: string
  sets: number
  reps: string
}

export type Plan = Record<DayId, PlannedExercise[]>

/** Numbers the user typed in by hand, as opposed to ones from logged workouts. */
export interface Baseline {
  startingWeight: number | null
  pr: number | null
  lastUpdated: string | null
}

export interface Settings {
  unit: Unit
  restSeconds: number
}

/** Everything about a user except their workouts. All weights are in pounds. */
export interface Profile {
  schemaVersion: 2
  plan: Plan
  baselines: Record<string, Baseline>
  customExercises: Exercise[]
  settings: Settings
}

export interface WorkoutSet {
  weight: number | null
  reps: number | null
  done: boolean
}

export interface WorkoutEntry {
  exerciseId: string
  /** Kept with the log so history still reads well if the exercise is deleted. */
  exerciseName: string
  targetReps: string
  sets: WorkoutSet[]
}

export interface Workout {
  id: string
  dayId: DayId
  startedAt: string
  finishedAt: string
  entries: WorkoutEntry[]
}

export interface RestTimer {
  endsAt: number
  seconds: number
}

/** A workout in progress. */
export interface WorkoutDraft extends Omit<Workout, 'finishedAt'> {
  rest: RestTimer | null
}
