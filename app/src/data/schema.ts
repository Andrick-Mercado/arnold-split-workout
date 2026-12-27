import * as z from 'zod/mini'
import { DAY_IDS, MUSCLES, type Profile, type Workout, type WorkoutDraft } from '@/domain/types'

const text = (max: number) => z.string().check(z.maxLength(max))
const amount = z.nullable(z.number().check(z.minimum(0), z.maximum(100_000)))
const date = z.string().check(z.refine((s) => !Number.isNaN(Date.parse(s))))
const setCount = z.int().check(z.minimum(1), z.maximum(50))

const planned = z.object({ exerciseId: text(100), sets: setCount, reps: text(20) })

const exercise = z.object({
  id: text(100),
  name: text(80),
  muscle: z.enum(MUSCLES),
  equipment: text(200),
  tip: text(1000),
  gif: z.nullable(text(300)),
  sets: setCount,
  reps: text(20),
})

export const profileSchema: z.ZodMiniType<Profile> = z.object({
  schemaVersion: z.literal(2),
  plan: z.object({ day1: z.array(planned), day2: z.array(planned), day3: z.array(planned) }),
  baselines: z.record(
    z.string(),
    z.object({ startingWeight: amount, pr: amount, lastUpdated: z.nullable(z.string()) }),
  ),
  customExercises: z.array(exercise),
  settings: z.object({
    unit: z.enum(['lb', 'kg']),
    restSeconds: z.int().check(z.minimum(0), z.maximum(900)),
  }),
})

const workoutFields = {
  id: text(100),
  dayId: z.enum(DAY_IDS),
  startedAt: date,
  entries: z.array(
    z.object({
      exerciseId: text(100),
      exerciseName: text(80),
      targetReps: text(20),
      sets: z.array(z.object({ weight: amount, reps: amount, done: z.boolean() })),
    }),
  ),
}

export const workoutSchema: z.ZodMiniType<Workout> = z.object({
  ...workoutFields,
  finishedAt: date,
})

export const draftSchema: z.ZodMiniType<WorkoutDraft> = z.object({
  ...workoutFields,
  rest: z.nullable(z.object({ endsAt: z.number(), seconds: z.number() })),
})
