import { set } from '@/test/fixtures'
import { defaultProfile } from './plan'
import type { WorkoutEntry } from './types'
import { addSet, createDraft, finishDraft, removeLastSet, suggestSet, updateSet } from './workout'

const BENCH = 'barbell-bench-press'
const start = () => createDraft(defaultProfile(), 'day1', new Date('2026-01-01T10:00:00Z'))

describe('workout draft', () => {
  it('copies the plan for the day', () => {
    const draft = start()
    expect(draft.entries).toHaveLength(6)
    expect(draft.entries[0]).toMatchObject({ exerciseId: BENCH, targetReps: '8-12' })
    expect(draft.entries[0]?.sets).toHaveLength(4)
  })

  it('adds and removes sets but always keeps one', () => {
    let draft = addSet(start(), BENCH)
    expect(draft.entries[0]?.sets).toHaveLength(5)
    for (let i = 0; i < 9; i++) draft = removeLastSet(draft, BENCH)
    expect(draft.entries[0]?.sets).toHaveLength(1)
  })

  it('saves only completed sets', () => {
    let draft = updateSet(start(), BENCH, 0, set(135, 10))
    draft = updateSet(draft, BENCH, 1, { weight: 145 })
    const finished = finishDraft(draft, new Date('2026-01-01T11:00:00Z'))
    expect(finished?.entries).toHaveLength(1)
    expect(finished?.entries[0]?.sets).toEqual([set(135, 10)])
    expect(finished).not.toHaveProperty('rest')
  })

  it('has nothing to save when no set was completed', () => {
    expect(finishDraft(start())).toBeNull()
  })
})

describe('suggestSet', () => {
  const entry = (sets: WorkoutEntry['sets']): WorkoutEntry => ({
    exerciseId: BENCH,
    exerciseName: 'Bench',
    targetReps: '8-12',
    sets,
  })
  const blank = set(null, null, false)

  it('uses the same set from last time', () => {
    const last = [set(135, 10), set(145, 8)]
    expect(suggestSet(entry([blank, blank]), 1, last)).toEqual({ weight: 145, reps: 8 })
  })

  it('follows the weight just lifted over last time', () => {
    const last = [set(135, 10), set(135, 9)]
    const now = entry([set(140, 10), blank])
    expect(suggestSet(now, 1, last)).toEqual({ weight: 140, reps: 9 })
  })

  it('suggests nothing the first time', () => {
    expect(suggestSet(entry([blank]), 0, [])).toEqual({ weight: null, reps: null })
  })
})
