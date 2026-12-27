import type { Profile, Workout, WorkoutDraft } from '@/domain/types'

export interface UserData {
  profile: Profile
  /** Newest first. */
  workouts: Workout[]
}

export interface LoadedData extends UserData {
  draft: WorkoutDraft | null
  /** True when some saved data could not be read and was set aside. */
  damaged: boolean
}

/**
 * Where the app keeps its data. Screens and state only know this interface, so
 * moving to an account-backed API means adding one implementation of it.
 *
 * The methods match the planned storage: one profile record per user plus one
 * record per workout.
 */
export interface WorkoutRepository {
  load(): Promise<LoadedData>
  saveProfile(profile: Profile): Promise<void>
  saveWorkout(workout: Workout): Promise<void>
  deleteWorkout(id: string): Promise<void>
  /** The workout in progress belongs to this device, even once accounts exist. */
  saveDraft(draft: WorkoutDraft | null): Promise<void>
  /** Replaces the profile and all workouts, or changes nothing if it fails. */
  replaceAll(data: UserData): Promise<void>
  clear(): Promise<void>
  /** Calls back when the data changed somewhere else, such as another tab. */
  subscribe(onChange: () => void): () => void
}
