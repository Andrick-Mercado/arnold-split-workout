import { createLocalStorageRepository } from '@/data/localStorageRepository'
import type { WorkoutRepository } from '@/data/repository'
import { findExercise } from '@/domain/catalog'
import { addToDay } from '@/domain/plan'
import type { Exercise } from '@/domain/types'
import { updateSet } from '@/domain/workout'
import { set } from '@/test/fixtures'
import { createAppStore } from './store'

const BENCH = 'barbell-bench-press'
const events = { onSaveError: vi.fn(), onDamagedData: vi.fn() }

async function setup(patch: Partial<WorkoutRepository> = {}) {
  const repository = { ...createLocalStorageRepository(localStorage), ...patch }
  const store = createAppStore(repository, events)
  await store.getState().load()
  return { store, app: store.getState, saved: () => repository.load() }
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
})

describe('app store', () => {
  it('saves plan, baseline and settings changes', async () => {
    const { app, saved } = await setup()
    app().updatePlan((p) => addToDay(p, 'day1', findExercise('pull-ups') as Exercise))
    app().setBaseline(BENCH, { pr: 185 })
    app().setBaseline(BENCH, { startingWeight: 95 })
    app().updateSettings({ unit: 'kg' })
    const { profile } = await saved()
    expect(profile).toEqual(app().profile)
    expect(profile.plan.day1.at(-1)?.exerciseId).toBe('pull-ups')
    expect(profile.baselines[BENCH]).toMatchObject({ pr: 185, startingWeight: 95 })
    expect(profile.settings).toEqual({ unit: 'kg', restSeconds: 90 })
  })

  it('logs a workout and reports the record', async () => {
    const { app, saved } = await setup()
    app().setBaseline(BENCH, { pr: 185 })
    app().startWorkout('day1')
    app().updateDraft((d) => updateSet(d, BENCH, 0, set(190, 5)))
    expect((await saved()).draft).toEqual(app().draft)
    const summary = await app().finishWorkout()
    expect(summary?.records).toMatchObject([{ exerciseId: BENCH, weight: 190, previous: 185 }])
    expect(app().draft).toBeNull()
    expect((await saved()).workouts).toEqual(app().workouts)
  })

  it('keeps the workout in progress when saving it fails', async () => {
    const { app } = await setup({ saveWorkout: () => Promise.reject(new Error('full')) })
    app().startWorkout('day1')
    app().updateDraft((d) => updateSet(d, BENCH, 0, set(190, 5)))
    expect(await app().finishWorkout()).toBeNull()
    expect(app().draft?.entries[0]?.sets[0]?.weight).toBe(190)
    expect(events.onSaveError).toHaveBeenCalledOnce()
  })

  it('reports a failed save', async () => {
    const { app } = await setup({ saveProfile: () => Promise.reject(new Error('full')) })
    app().updateSettings({ unit: 'kg' })
    await vi.waitFor(() => expect(events.onSaveError).toHaveBeenCalledOnce())
  })

  it('deletes and restores a workout', async () => {
    const { app, saved } = await setup()
    app().startWorkout('day1')
    app().updateDraft((d) => updateSet(d, BENCH, 0, set(190, 5)))
    const summary = await app().finishWorkout()
    if (!summary) throw new Error('expected a workout')
    await app().deleteWorkout(summary.workout.id)
    expect((await saved()).workouts).toEqual([])
    await app().saveWorkout(summary.workout)
    expect((await saved()).workouts).toEqual([summary.workout])
  })

  it('adds a custom exercise and deletes it from every day', async () => {
    const { app } = await setup()
    const exercise = { ...(findExercise('pull-ups') as Exercise), id: 'custom-1', name: 'Ring row' }
    app().addCustomExercise('day1', exercise)
    app().updatePlan((p) => addToDay(p, 'day2', exercise))
    app().startWorkout('day1')
    expect(app().draft?.entries.at(-1)?.exerciseName).toBe('Ring row')
    app().deleteCustomExercise('custom-1')
    const { plan, customExercises } = app().profile
    expect(customExercises).toEqual([])
    expect(JSON.stringify(plan)).not.toContain('custom-1')
  })

  it('replaces and clears everything', async () => {
    const { app, saved } = await setup()
    app().startWorkout('day2')
    app().discardWorkout()
    expect(app().draft).toBeNull()
    const other = { ...app().profile, settings: { unit: 'kg' as const, restSeconds: 30 } }
    await app().replaceAll({ profile: other, workouts: [] })
    expect((await saved()).profile.settings.unit).toBe('kg')
    await app().clearAll()
    expect((await saved()).profile.settings.unit).toBe('lb')
  })

  it('tells the user about damaged data', async () => {
    localStorage.setItem('arnoldSplit:v2:profile', '{broken')
    await setup()
    expect(events.onDamagedData).toHaveBeenCalledOnce()
  })
})
