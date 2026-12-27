import { defaultProfile } from '@/domain/plan'
import { set, workout } from '@/test/fixtures'
import { createBackup, parseBackup } from './backup'

describe('backup', () => {
  it('restores what it exported', () => {
    const data = { profile: defaultProfile(), workouts: [workout(1, [set(135, 8)])] }
    expect(parseBackup(createBackup(data))).toEqual(data)
  })

  it('accepts a backup from the original app', () => {
    const file = JSON.stringify({
      plan: { day1: ['pull-ups'], day2: [], day3: [] },
      progress: { exercises: { 'pull-ups': { startingWeight: 0, pr: 25 } }, meta: { version: 1 } },
      exportedAt: '2026-01-01T00:00:00Z',
    })
    const { profile, workouts } = parseBackup(file)
    expect(profile.plan.day1.map((p) => p.exerciseId)).toEqual(['pull-ups'])
    expect(profile.baselines['pull-ups']?.pr).toBe(25)
    expect(workouts).toEqual([])
  })

  it.each(['nonsense', '{}', '[]', '{"version":2,"profile":{}}'])('rejects %s', (text) => {
    expect(() => parseBackup(text)).toThrow()
  })
})
