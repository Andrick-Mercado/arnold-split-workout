import { workout } from '@/test/fixtures'
import { CATALOG, findExercise, gifUrl } from './catalog'
import { addToDay, defaultPlan, moveInDay, nextDay, removeFromDay, updateInDay } from './plan'
import { DAY_IDS, type Exercise } from './types'

const ids = (plan: ReturnType<typeof defaultPlan>) => plan.day1.map((p) => p.exerciseId)
const curl = findExercise('barbell-curl') as Exercise

describe('catalog', () => {
  it('has unique ids', () => {
    expect(new Set(CATALOG.map((e) => e.id)).size).toBe(CATALOG.length)
  })

  it('pins the GIF library to a release', () => {
    expect(gifUrl(curl)).toContain('@v1.1.0/biceps/barbell-curl.gif')
  })
})

describe('plan', () => {
  it('starts with every default exercise present in the catalog', () => {
    const plan = defaultPlan()
    expect(DAY_IDS.map((d) => plan[d].length)).toEqual([6, 7, 6])
  })

  it('adds an exercise once, with its default sets and reps', () => {
    const once = addToDay(defaultPlan(), 'day1', curl)
    expect(once.day1.at(-1)).toEqual({ exerciseId: 'barbell-curl', sets: 3, reps: '8-12' })
    expect(addToDay(once, 'day1', curl)).toBe(once)
  })

  it('removes, edits and reorders without touching other days', () => {
    const plan = defaultPlan()
    expect(ids(removeFromDay(plan, 'day1', 'lat-pulldown'))).not.toContain('lat-pulldown')
    expect(updateInDay(plan, 'day1', 'lat-pulldown', { sets: 6 }).day1[2]?.sets).toBe(6)
    const moved = moveInDay(plan, 'day1', 'lat-pulldown', -1)
    expect(ids(moved).slice(1, 3)).toEqual(['lat-pulldown', 'incline-dumbbell-press'])
    expect(moved.day2).toBe(plan.day2)
  })

  it('ignores moves past either end', () => {
    const plan = defaultPlan()
    expect(moveInDay(plan, 'day1', 'barbell-bench-press', -1)).toBe(plan)
    expect(moveInDay(plan, 'day1', 'seated-cable-row', 1)).toBe(plan)
  })

  it('suggests the day after the last workout and wraps around', () => {
    expect(nextDay([])).toBe('day1')
    expect(nextDay([workout(1, [])])).toBe('day2')
    expect(nextDay([workout(1, [], { dayId: 'day3' })])).toBe('day1')
  })
})
