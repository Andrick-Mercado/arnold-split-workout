import { formatClock, useNow } from './useNow'

export function ElapsedTime({ since }: { since: string }) {
  const now = useNow(1000)
  return <span className="tabular-nums">{formatClock((now - Date.parse(since)) / 1000)}</span>
}
