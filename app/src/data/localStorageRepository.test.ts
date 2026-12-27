import { defaultPlan, defaultProfile } from '@/domain/plan'
import { set, workout } from '@/test/fixtures'
import { LEGACY_KEYS } from './legacy'
import { createLocalStorageRepository } from './localStorageRepository'

const repo = () => createLocalStorageRepository(localStorage)

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('localStorage repository', () => {
  it('returns defaults when nothing is saved', async () => {
    const data = await repo().load()
    expect(data).toEqual({ profile: defaultProfile(), workouts: [], draft: null, damaged: false })
  })

  it('reads back what it saved, newest workout first', async () => {
    const profile = { ...defaultProfile(), settings: { unit: 'kg' as const, restSeconds: 60 } }
    await repo().saveProfile(profile)
    await repo().saveWorkout(workout(1, [set(135, 8)]))
    await repo().saveWorkout(workout(5, [set(145, 8)]))
    const data = await repo().load()
    expect(data.profile).toEqual(profile)
    expect(data.workouts.map((w) => w.id)).toEqual(['w5', 'w1'])
    await repo().deleteWorkout('w5')
    expect((await repo().load()).workouts.map((w) => w.id)).toEqual(['w1'])
  })

  it('brings over data from the original app and leaves the old copy alone', async () => {
    const oldPlan = JSON.stringify({ day1: ['pull-ups', 'gone'], day2: [], day3: ['leg-press'] })
    localStorage.setItem(LEGACY_KEYS.plan, oldPlan)
    localStorage.setItem(
      LEGACY_KEYS.progress,
      JSON.stringify({
        exercises: {
          'pull-ups': { startingWeight: 10, pr: 45, lastUpdated: '2026-01-01T00:00:00Z' },
          'leg-press': { startingWeight: null, pr: null, lastUpdated: null },
        },
      }),
    )
    const { profile } = await repo().load()
    expect(profile.plan.day1).toEqual([{ exerciseId: 'pull-ups', sets: 3, reps: 'AMRAP' }])
    expect(profile.plan.day2).toEqual([])
    expect(profile.baselines).toEqual({
      'pull-ups': { startingWeight: 10, pr: 45, lastUpdated: '2026-01-01T00:00:00Z' },
    })
    expect(localStorage.getItem(LEGACY_KEYS.plan)).toBe(oldPlan)
  })

  it('migrates only once', async () => {
    localStorage.setItem(LEGACY_KEYS.plan, JSON.stringify({ day1: [], day2: [], day3: [] }))
    await repo().load()
    await repo().saveProfile(defaultProfile())
    expect((await repo().load()).profile.plan).toEqual(defaultPlan())
  })

  it('sets unreadable data aside instead of losing it', async () => {
    localStorage.setItem('arnoldSplit:v2:profile', '{broken')
    await repo().saveWorkout(workout(1, [set(135, 8)]))
    const data = await repo().load()
    expect(data.damaged).toBe(true)
    expect(data.profile).toEqual(defaultProfile())
    expect(data.workouts).toHaveLength(1)
    expect(localStorage.getItem('arnoldSplit:damaged:arnoldSplit:v2:profile')).toBe('{broken')
  })

  it('restores the previous data when a replacement does not fit', async () => {
    await repo().saveWorkout(workout(1, [set(135, 8)]))
    const setItem = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key.endsWith('w9')) throw new DOMException('full', 'QuotaExceededError')
      setItem.call(this, key, value)
    })
    const data = { profile: defaultProfile(), workouts: [workout(8, []), workout(9, [])] }
    await expect(repo().replaceAll(data)).rejects.toThrow()
    expect((await repo().load()).workouts.map((w) => w.id)).toEqual(['w1'])
  })

  it('clears its own data, old and new, and nothing else', async () => {
    localStorage.setItem('another-project', 'keep')
    localStorage.setItem(LEGACY_KEYS.plan, '{}')
    await repo().saveProfile(defaultProfile())
    await repo().clear()
    expect(Object.keys(localStorage)).toEqual(['another-project'])
  })

  it('reports changes from other tabs', () => {
    const onChange = vi.fn()
    const stop = repo().subscribe(onChange)
    const change = (key: string) =>
      window.dispatchEvent(new StorageEvent('storage', { key, storageArea: localStorage }))
    change('arnoldSplit:v2:profile')
    change('another-project')
    stop()
    change('arnoldSplit:v2:profile')
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
