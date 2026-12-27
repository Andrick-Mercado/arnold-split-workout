const short = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const long = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

/** Leaves the year out when it is the current one. */
export function formatDate(iso: string): string {
  const date = new Date(iso)
  return (date.getFullYear() === new Date().getFullYear() ? short : long).format(date)
}
