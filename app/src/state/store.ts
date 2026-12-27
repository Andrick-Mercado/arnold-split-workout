import { createStore } from 'zustand/vanilla'
import type { UserData, WorkoutRepository } from '@/data/repository'
import * as plans from '@/domain/plan'
import { type NewRecord, newRecords, sortWorkouts } from '@/domain/records'
import type {
  Baseline,
  DayId,
  Exercise,
  Plan,
  Profile,
  Settings,
  Workout,
  WorkoutDraft,
} from '@/domain/types'
import { createDraft, finishDraft } from '@/domain/workout'

export interface WorkoutSummary {
  workout: Workout
  records: NewRecord[]
}

export interface AppState {
  ready: boolean
  profile: Profile
  workouts: Workout[]
  draft: WorkoutDraft | null

  load(): Promise<void>
  updatePlan(change: (plan: Plan) => Plan): void
  addCustomExercise(dayId: DayId, exercise: Exercise): void
  deleteCustomExercise(id: string): void
  setBaseline(exerciseId: string, patch: Partial<Baseline>): void
  updateSettings(patch: Partial<Settings>): void

  startWorkout(dayId: DayId): void
  updateDraft(change: (draft: WorkoutDraft) => WorkoutDraft): void
  discardWorkout(): void
  /** Resolves to null when there was nothing to save or saving failed. */
  finishWorkout(): Promise<WorkoutSummary | null>
  saveWorkout(workout: Workout): Promise<void>
  deleteWorkout(id: string): Promise<void>

  replaceAll(data: UserData): Promise<void>
  clearAll(): Promise<void>
}

export interface StoreEvents {
  onSaveError(): void
  onDamagedData(): void
}

export function createAppStore(repository: WorkoutRepository, events: StoreEvents) {
  const save = (work: Promise<void>) => {
    work.catch(events.onSaveError)
  }

  return createStore<AppState>()((set, get) => {
    const setProfile = (patch: Partial<Profile>) => {
      const profile = { ...get().profile, ...patch }
      set({ profile })
      save(repository.saveProfile(profile))
    }

    const setDraft = (draft: WorkoutDraft | null) => {
      set({ draft })
      save(repository.saveDraft(draft))
    }

    return {
      ready: false,
      profile: plans.defaultProfile(),
      workouts: [],
      draft: null,

      async load() {
        const { damaged, ...data } = await repository.load()
        set({ ...data, ready: true })
        if (damaged) events.onDamagedData()
      },

      updatePlan(change) {
        setProfile({ plan: change(get().profile.plan) })
      },

      addCustomExercise(dayId, exercise) {
        const { customExercises, plan } = get().profile
        setProfile({
          customExercises: [...customExercises, exercise],
          plan: plans.addToDay(plan, dayId, exercise),
        })
      },

      deleteCustomExercise(id) {
        const { customExercises, plan } = get().profile
        setProfile({
          customExercises: customExercises.filter((e) => e.id !== id),
          plan: {
            day1: plan.day1.filter((p) => p.exerciseId !== id),
            day2: plan.day2.filter((p) => p.exerciseId !== id),
            day3: plan.day3.filter((p) => p.exerciseId !== id),
          },
        })
      },

      setBaseline(exerciseId, patch) {
        const { baselines } = get().profile
        const current = baselines[exerciseId] ?? { startingWeight: null, pr: null }
        const lastUpdated = new Date().toISOString()
        setProfile({
          baselines: { ...baselines, [exerciseId]: { ...current, ...patch, lastUpdated } },
        })
      },

      updateSettings(patch) {
        setProfile({ settings: { ...get().profile.settings, ...patch } })
      },

      startWorkout(dayId) {
        setDraft(createDraft(get().profile, dayId))
      },

      updateDraft(change) {
        const { draft } = get()
        if (draft) setDraft(change(draft))
      },

      discardWorkout() {
        setDraft(null)
      },

      async finishWorkout() {
        const { draft, workouts, profile } = get()
        const workout = draft && finishDraft(draft)
        if (!workout) return null
        try {
          await repository.saveWorkout(workout)
        } catch {
          // Keep the draft, so nothing is lost and the user can try again.
          events.onSaveError()
          return null
        }
        set({ workouts: sortWorkouts([workout, ...workouts]) })
        setDraft(null)
        return { workout, records: newRecords(workout, workouts, profile.baselines) }
      },

      async saveWorkout(workout) {
        const others = get().workouts.filter((w) => w.id !== workout.id)
        set({ workouts: sortWorkouts([workout, ...others]) })
        await repository.saveWorkout(workout).catch(events.onSaveError)
      },

      async deleteWorkout(id) {
        set({ workouts: get().workouts.filter((w) => w.id !== id) })
        await repository.deleteWorkout(id).catch(events.onSaveError)
      },

      async replaceAll(data) {
        await repository.replaceAll(data)
        set({ ...data })
      },

      async clearAll() {
        await repository.clear()
        set({ profile: plans.defaultProfile(), workouts: [], draft: null })
      },
    }
  })
}

export type AppStore = ReturnType<typeof createAppStore>
