import { parseRoute } from './useRoute'

it.each([
  ['', { page: 'plan', dayId: null }],
  ['#/plan/day2', { page: 'plan', dayId: 'day2' }],
  ['#/plan/day9', { page: 'plan', dayId: null }],
  ['#day3', { page: 'plan', dayId: 'day3' }],
  ['#/workout', { page: 'workout' }],
  ['#/progress/leg-press', { page: 'progress', exerciseId: 'leg-press' }],
  ['#/unknown', { page: 'plan', dayId: null }],
])('reads %j', (hash, route) => {
  expect(parseRoute(hash)).toEqual(route)
})
