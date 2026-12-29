import { Trophy } from 'lucide-react'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { DAYS } from '@/domain/plan'
import type { WorkoutDraft } from '@/domain/types'
import { formatWeight } from '@/domain/units'
import { countSets } from '@/domain/workout'
import { useApp } from '@/state/StoreProvider'
import type { WorkoutSummary } from '@/state/store'
import { ElapsedTime } from './ElapsedTime'
import { RestBar } from './RestBar'
import { WorkoutExercise } from './WorkoutExercise'

export default function WorkoutPage() {
  const draft = useApp((s) => s.draft)
  const [summary, setSummary] = useState<WorkoutSummary | null>(null)

  if (draft) return <ActiveWorkout draft={draft} onFinish={setSummary} />
  if (summary) return <Summary summary={summary} />
  return (
    <div className="py-16 text-center">
      <h1 className="font-bold text-2xl">No workout in progress</h1>
      <p className="mt-2 mb-6 text-muted-foreground">Pick a day in your plan and press Start.</p>
      <Button size="lg" asChild>
        <a href="#/plan">Go to plan</a>
      </Button>
    </div>
  )
}

interface ActiveProps {
  draft: WorkoutDraft
  onFinish: (summary: WorkoutSummary | null) => void
}

function ActiveWorkout({ draft, onFinish }: ActiveProps) {
  const finishWorkout = useApp((s) => s.finishWorkout)
  const discardWorkout = useApp((s) => s.discardWorkout)
  const { done, total } = countSets(draft.entries)
  const finish = async () => {
    const summary = await finishWorkout()
    window.scrollTo(0, 0)
    onFinish(summary)
    // Asks the browser not to clear the log when space runs low. It may decline.
    if (summary) await navigator.storage?.persist?.().catch(() => false)
  }

  return (
    <div className="pb-20">
      <div className="sticky top-0 z-30 -mx-4 bg-background/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-bold text-xl">{DAYS[draft.dayId].name}</h1>
            <p className="text-muted-foreground text-sm">
              {done} of {total} sets · <ElapsedTime since={draft.startedAt} />
            </p>
          </div>
          {done === total ? (
            <Button size="lg" onClick={finish} disabled={done === 0}>
              Finish
            </Button>
          ) : (
            <ConfirmDialog
              title="Finish this workout?"
              description={`${total - done} sets are not checked off and will not be saved.`}
              action="Finish"
              onConfirm={finish}
            >
              <Button size="lg" disabled={done === 0}>
                Finish
              </Button>
            </ConfirmDialog>
          )}
        </div>
        <div className="mt-3 h-1 rounded-full bg-muted" aria-hidden>
          <div
            className="h-1 rounded-full bg-primary transition-[width]"
            style={{ width: `${total ? (done / total) * 100 : 0}%` }}
          />
        </div>
      </div>

      <ol className="space-y-3 pt-2">
        {draft.entries.map((entry) => (
          <WorkoutExercise key={entry.exerciseId} entry={entry} />
        ))}
      </ol>

      <ConfirmDialog
        title="Discard this workout?"
        description="The sets you logged in it are deleted."
        action="Discard"
        destructive
        onConfirm={() => {
          discardWorkout()
          onFinish(null)
        }}
      >
        <Button variant="ghost" className="mt-6 w-full text-muted-foreground">
          Discard workout
        </Button>
      </ConfirmDialog>

      {draft.rest && <RestBar key={draft.rest.endsAt} rest={draft.rest} />}
    </div>
  )
}

function Summary({ summary: { workout, records } }: { summary: WorkoutSummary }) {
  const unit = useApp((s) => s.profile.settings.unit)
  const minutes = Math.max(
    1,
    Math.round((Date.parse(workout.finishedAt) - Date.parse(workout.startedAt)) / 60_000),
  )
  return (
    <div className="py-10 text-center">
      <h1 className="font-bold text-3xl text-primary">Workout saved</h1>
      <p className="mt-2 text-muted-foreground">
        {DAYS[workout.dayId].name} · {countSets(workout.entries).done} sets · {minutes} min
      </p>
      {records.length > 0 && (
        <section className="mt-8 rounded-lg border border-primary bg-card p-5 text-left">
          <h2 className="flex items-center gap-2 font-semibold text-lg">
            <Trophy aria-hidden className="size-5 text-primary" />
            {records.length === 1 ? 'New personal record' : 'New personal records'}
          </h2>
          <ul className="mt-3 space-y-2">
            {records.map((record) => (
              <li key={record.exerciseId} className="flex justify-between gap-4">
                <span>{record.exerciseName}</span>
                <span className="shrink-0">
                  <strong className="text-gold-light">{formatWeight(record.weight, unit)}</strong>
                  <span className="text-muted-foreground text-sm">
                    {' '}
                    from {formatWeight(record.previous, unit)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-8 flex justify-center gap-3">
        <Button size="lg" variant="outline" asChild>
          <a href="#/progress">See progress</a>
        </Button>
        <Button size="lg" asChild>
          <a href="#/plan">Done</a>
        </Button>
      </div>
    </div>
  )
}
