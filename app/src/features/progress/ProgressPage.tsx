import { Trash2 } from 'lucide-react'
import { useMemo } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { findExercise } from '@/domain/catalog'
import { DAYS } from '@/domain/plan'
import { exerciseHistory, personalRecord } from '@/domain/records'
import type { Workout } from '@/domain/types'
import { formatWeight } from '@/domain/units'
import { countSets } from '@/domain/workout'
import { useApp } from '@/state/StoreProvider'
import { navigate } from '@/useRoute'
import { formatDate } from './formatDate'
import { ProgressChart } from './ProgressChart'

export default function ProgressPage({ exerciseId }: { exerciseId: string | null }) {
  const workouts = useApp((s) => s.workouts)
  return (
    <>
      <h1 className="pb-4 font-bold text-2xl">Progress</h1>
      <ExerciseProgress requested={exerciseId} />
      <section className="mt-10">
        <h2 className="pb-3 font-semibold text-lg">Workout history</h2>
        {workouts.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            Finished workouts appear here.
          </p>
        ) : (
          <ul className="space-y-2">
            {workouts.map((workout) => (
              <HistoryItem key={workout.id} workout={workout} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function ExerciseProgress({ requested }: { requested: string | null }) {
  const workouts = useApp((s) => s.workouts)
  const { baselines, customExercises, settings } = useApp((s) => s.profile)

  /** Everything with a number to show, by name. */
  const options = useMemo(() => {
    const names = new Map<string, string>()
    for (const workout of workouts) {
      for (const e of workout.entries) {
        if (!names.has(e.exerciseId)) names.set(e.exerciseId, e.exerciseName)
      }
    }
    for (const id of [...Object.keys(baselines), ...(requested ? [requested] : [])]) {
      const exercise = findExercise(id, customExercises)
      if (exercise) names.set(id, exercise.name)
    }
    return [...names].sort((a, b) => a[1].localeCompare(b[1]))
  }, [workouts, baselines, customExercises, requested])

  const recent = workouts[0]?.entries[0]?.exerciseId
  const selected = options.find(([id]) => id === (requested ?? recent)) ?? options[0]
  if (!selected) return null

  const [id, name] = selected
  const history = exerciseHistory(workouts, id)
  const pr = personalRecord(workouts, baselines[id], id)
  const start = baselines[id]?.startingWeight ?? history[0]?.weight ?? null
  const latest = history.at(-1)

  return (
    <section className="rounded-lg border bg-card p-4">
      <select
        aria-label="Exercise"
        value={id}
        onChange={(event) => navigate(`/progress/${event.target.value}`)}
        className="h-11 w-full rounded-md border border-input bg-card px-3 font-semibold"
      >
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <dl className="grid grid-cols-3 gap-2 py-5">
        {[
          ['Start', start],
          ['Latest', latest?.weight ?? null],
          ['PR', pr],
        ].map(([label, pounds]) => (
          <div key={label}>
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="font-bold text-xl">
              {typeof pounds === 'number' ? formatWeight(pounds, settings.unit) : '–'}
            </dd>
          </div>
        ))}
      </dl>

      {history.length > 0 ? (
        <ProgressChart name={name} points={history} unit={settings.unit} />
      ) : (
        <p className="py-6 text-center text-muted-foreground text-sm">
          Log this exercise with a weight to see its chart.
        </p>
      )}
    </section>
  )
}

function HistoryItem({ workout }: { workout: Workout }) {
  const unit = useApp((s) => s.profile.settings.unit)
  const deleteWorkout = useApp((s) => s.deleteWorkout)
  const saveWorkout = useApp((s) => s.saveWorkout)

  const remove = async () => {
    await deleteWorkout(workout.id)
    toast('Workout deleted', { action: { label: 'Undo', onClick: () => saveWorkout(workout) } })
  }

  return (
    <li>
      <details className="rounded-lg border bg-card">
        <summary className="flex min-h-14 items-center justify-between gap-4 px-4 py-2">
          <span className="font-medium">{DAYS[workout.dayId].name}</span>
          <span className="text-right text-muted-foreground text-sm">
            {formatDate(workout.startedAt)} · {countSets(workout.entries).done} sets
          </span>
        </summary>
        <div className="border-t p-4">
          <ul className="space-y-2 text-sm">
            {workout.entries.map((entry) => (
              <li key={entry.exerciseId}>
                <span className="font-medium">{entry.exerciseName}</span>
                <span className="block text-muted-foreground">
                  {entry.sets
                    .map((s) => `${s.weight ? `${formatWeight(s.weight, unit)} × ` : ''}${s.reps}`)
                    .join(', ')}
                </span>
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="sm" className="mt-3" onClick={remove}>
            <Trash2 aria-hidden /> Delete workout
          </Button>
        </div>
      </details>
    </li>
  )
}
