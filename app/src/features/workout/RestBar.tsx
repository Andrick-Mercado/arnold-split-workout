import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import type { RestTimer } from '@/domain/types'
import { useApp } from '@/state/StoreProvider'
import { formatClock, useNow } from './useNow'

const EXTRA_SECONDS = 15

export function RestBar({ rest }: { rest: RestTimer }) {
  const updateDraft = useApp((s) => s.updateDraft)
  const now = useNow(250)
  const left = Math.ceil((rest.endsAt - now) / 1000)
  const over = left <= 0

  useEffect(() => {
    // Skip the buzz when the app is reopened long after the rest ended.
    if (over && Date.now() - rest.endsAt < 2000) navigator.vibrate?.([200, 100, 200])
  }, [over, rest.endsAt])

  return (
    <section
      aria-label="Rest timer"
      className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 px-4 pb-3 md:bottom-0"
    >
      <div className="relative mx-auto flex max-w-3xl items-center gap-3 overflow-hidden rounded-lg border border-primary bg-card p-3 shadow-lg">
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 bg-primary/20"
          style={{ width: `${Math.min(100, Math.max(0, (left / rest.seconds) * 100))}%` }}
        />
        <div className="relative flex-1">
          <p className="text-muted-foreground text-xs" role="status">
            {over ? 'Rest over, next set' : 'Rest'}
          </p>
          <p className="font-bold text-xl tabular-nums" role="timer">
            {formatClock(left)}
          </p>
        </div>
        {!over && (
          <Button
            variant="outline"
            size="lg"
            className="relative"
            onClick={() =>
              updateDraft((d) => ({
                ...d,
                rest: {
                  endsAt: rest.endsAt + EXTRA_SECONDS * 1000,
                  seconds: rest.seconds + EXTRA_SECONDS,
                },
              }))
            }
          >
            +{EXTRA_SECONDS} s
          </Button>
        )}
        <Button
          size="lg"
          className="relative"
          onClick={() => updateDraft((d) => ({ ...d, rest: null }))}
        >
          {over ? 'Close' : 'Skip'}
        </Button>
      </div>
    </section>
  )
}
