import { set, workout } from '@/test/fixtures'
import { exerciseHistory, lastSets, newRecords, personalRecord, topSet } from './records'

const BENCH = 'barbell-bench-press'
const baseline = (pr: number | null) => ({ startingWeight: null, pr, lastUpdated: null })

describe('records', () => {
  it('picks the heaviest completed set, then the most reps', () => {
    expect(topSet([set(135, 10), set(155, 5), set(155, 6), set(200, 1, false)])).toEqual({
      weight: 155,
      reps: 6,
    })
  })

  it('has no top set for bodyweight work', () => {
    expect(topSet([set(null, 12)])).toBeNull()
  })

  it('uses the better of the typed and the logged PR', () => {
    const logs = [workout(1, [set(185, 5)])]
    expect(personalRecord(logs, baseline(200), BENCH)).toBe(200)
    expect(personalRecord(logs, baseline(150), BENCH)).toBe(185)
    expect(personalRecord([], undefined, BENCH)).toBeNull()
  })

  it('reports a record only when an earlier one was beaten', () => {
    const now = workout(9, [set(190, 3)])
    expect(newRecords(now, [workout(1, [set(185, 5)])], {})).toMatchObject([
      { weight: 190, previous: 185 },
    ])
    expect(newRecords(now, [], {})).toEqual([])
    expect(newRecords(now, [], { [BENCH]: baseline(190) })).toEqual([])
  })

  it('lists history oldest first and finds the latest sets', () => {
    const logs = [workout(8, [set(145, 8)]), workout(1, [set(135, 8)])]
    expect(exerciseHistory(logs, BENCH).map((p) => p.weight)).toEqual([135, 145])
    expect(lastSets(logs, BENCH)).toEqual([set(145, 8)])
    expect(lastSets(logs, 'other')).toEqual([])
  })
})
