import { cn } from 'cn'
import { ChartLine, Dumbbell, ListChecks, Settings } from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { PlanPage } from '@/features/plan/PlanPage'
import { useApp } from '@/state/StoreProvider'
import { type Route, useRoute } from './useRoute'

const WorkoutPage = lazy(() => import('@/features/workout/WorkoutPage'))
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))

const NAV = [
  { page: 'plan', label: 'Plan', Icon: ListChecks },
  { page: 'workout', label: 'Workout', Icon: Dumbbell },
  { page: 'progress', label: 'Progress', Icon: ChartLine },
  { page: 'settings', label: 'Settings', Icon: Settings },
] as const

export function App() {
  const route = useRoute()
  const ready = useApp((s) => s.ready)

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the page changes
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route.page])

  return (
    <div className="mx-auto min-h-dvh max-w-3xl px-4 pb-28 md:pb-10">
      <header className="flex items-center justify-between pt-[max(1rem,env(safe-area-inset-top))] pb-4">
        <a href="#/plan" className="font-black text-lg text-primary uppercase tracking-widest">
          Arnold Split
        </a>
        <Nav current={route.page} />
      </header>
      <main>
        <ErrorBoundary key={route.page}>
          <Suspense fallback={null}>{ready && <Page route={route} />}</Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case 'plan':
      return <PlanPage dayId={route.dayId} />
    case 'workout':
      return <WorkoutPage />
    case 'progress':
      return <ProgressPage exerciseId={route.exerciseId} />
    case 'settings':
      return <SettingsPage />
  }
}

function Nav({ current }: { current: Route['page'] }) {
  const active = useApp((s) => s.draft !== null)
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:static md:border-0 md:pb-0"
    >
      <ul className="mx-auto flex max-w-3xl md:gap-1">
        {NAV.map(({ page, label, Icon }) => (
          <li key={page} className="flex-1">
            <a
              href={`#/${page}`}
              aria-current={current === page ? 'page' : undefined}
              className={cn(
                'relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-md text-muted-foreground text-xs md:min-h-10 md:flex-row md:gap-2 md:px-3 md:text-sm',
                'hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-primary',
              )}
            >
              <span className="relative">
                <Icon aria-hidden className="size-5 md:size-4" />
                {page === 'workout' && active && (
                  <span className="absolute -top-1 -right-1.5 size-2.5 rounded-full bg-success" />
                )}
              </span>
              {label}
              {page === 'workout' && active && <span className="sr-only">(in progress)</span>}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
