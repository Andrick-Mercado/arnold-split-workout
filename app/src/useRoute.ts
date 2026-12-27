import { useSyncExternalStore } from 'react'
import { DAY_IDS, type DayId } from '@/domain/types'

export type Route =
  | { page: 'plan'; dayId: DayId | null }
  | { page: 'workout' }
  | { page: 'progress'; exerciseId: string | null }
  | { page: 'settings' }

const isDay = (value: string | undefined): value is DayId => DAY_IDS.some((d) => d === value)

/** Also understands the `#day1` style links from the original site. */
export function parseRoute(hash: string): Route {
  const [page, param] = hash.replace(/^#\/?/, '').split('/')
  if (page === 'workout' || page === 'settings') return { page }
  if (page === 'progress') return { page, exerciseId: param || null }
  if (isDay(page)) return { page: 'plan', dayId: page }
  return { page: 'plan', dayId: isDay(param) ? param : null }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** Hash routes work on any static host without rewrite rules. */
export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash))
}

export function navigate(path: string) {
  window.location.hash = path
}
