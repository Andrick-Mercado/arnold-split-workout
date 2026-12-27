import { Check, Info, Minus, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ExerciseDemo } from '@/components/ExerciseDemo'
import { NumberField } from '@/components/NumberField'
import { Button } from '@/components/ui/button'
import { WeightField } from '@/components/WeightField'
import { findExercise } from '@/domain/catalog'
import { MAX_SETS } from '@/domain/plan'
import { lastSets } from '@/domain/records'
import type { WorkoutEntry, WorkoutSet } from '@/domain/types'
import { formatWeight, fromPounds } from '@/domain/units'
import { addSet, removeLastSet, suggestSet, updateSet } from '@/domain/workout'
import { useApp } from '@/state/StoreProvider'

export function WorkoutExercise({ entry }: { entry: WorkoutEntry }) {
  const [showDemo, setShowDemo] = useState(false)
  const workouts = useApp((s) => s.workouts)
  const custom = useApp((s) => s.profile.customExercises)
  const settings = useApp((s) => s.profile.settings)
  const updateDraft = useApp((s) => s.updateDraft)
  const last = useMemo(() => lastSets(workouts, entry.exerciseId), [workouts, entry.exerciseId])
  const exercise = findExercise(entry.exerciseId, custom)
  const { unit, restSeconds } = settings

  const change = (index: number, patch: Partial<WorkoutSet>) =>
    updateDraft((d) => updateSet(d, entry.exerciseId, index, patch))

  const toggle = (index: number, set: WorkoutSet) => {
    if (set.done) return change(index, { done: false })
    const suggestion = suggestSet(entry, index, last)
    updateDraft((d) => ({
      ...updateSet(d, entry.exerciseId, index, {
        weight: set.weight ?? suggestion.weight,
        reps: set.reps ?? suggestion.reps,
        done: true,
      }),
      rest:
        restSeconds > 0 ? { endsAt: Date.now() + restSeconds * 1000, seconds: restSeconds } : null,
    }))
  }

  return (
    <li className="rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold text-lg leading-tight">{entry.exerciseName}</h2>
          <p className="text-muted-foreground text-sm">Target {entry.targetReps} reps</p>
        </div>
        {exercise && (exercise.gif || exercise.tip) && (
          <Button
            variant="ghost"
            size="icon-lg"
            aria-expanded={showDemo}
            onClick={() => setShowDemo(!showDemo)}
          >
            <Info aria-hidden />
            <span className="sr-only">How to do {entry.exerciseName}</span>
          </Button>
        )}
      </div>

      {showDemo && exercise && (
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <ExerciseDemo exercise={exercise} />
          <p className="text-muted-foreground text-sm">{exercise.tip}</p>
        </div>
      )}

      <table className="mt-3 w-full table-fixed text-center">
        <thead className="text-muted-foreground text-xs">
          <tr>
            <th className="w-8 font-normal">Set</th>
            <th className="font-normal">Last time</th>
            <th className="font-normal">Weight ({unit})</th>
            <th className="font-normal">Reps</th>
            <th className="w-14 font-normal">Done</th>
          </tr>
        </thead>
        <tbody>
          {entry.sets.map((set, index) => {
            const suggestion = suggestSet(entry, index, last)
            const before = last[index]
            const label = `${entry.exerciseName} set ${index + 1}`
            const missingReps = !(set.reps ?? suggestion.reps)
            return (
              // Sets have no identity of their own; they are only added or removed at the end.
              // biome-ignore lint/suspicious/noArrayIndexKey: see above
              <tr key={index} className={set.done ? 'text-success' : undefined}>
                <td className="font-semibold">{index + 1}</td>
                <td className="text-muted-foreground text-sm">
                  {before
                    ? `${before.weight ? `${formatWeight(before.weight, unit)} × ` : ''}${before.reps ?? '–'}`
                    : '–'}
                </td>
                <td className="p-1">
                  <WeightField
                    aria-label={`${label} weight`}
                    className="h-11 px-1 text-center"
                    unit={unit}
                    pounds={set.weight}
                    placeholder={
                      suggestion.weight === null ? '' : String(fromPounds(suggestion.weight, unit))
                    }
                    onPoundsChange={(weight) => change(index, { weight })}
                  />
                </td>
                <td className="p-1">
                  <NumberField
                    aria-label={`${label} reps`}
                    className="h-11 px-1 text-center"
                    integer
                    value={set.reps}
                    placeholder={suggestion.reps === null ? '' : String(suggestion.reps)}
                    onValueChange={(reps) => change(index, { reps })}
                  />
                </td>
                <td className="p-1">
                  <Button
                    size="icon"
                    variant={set.done ? 'default' : 'outline'}
                    className={`size-11 ${set.done ? 'bg-success hover:bg-success/90' : ''}`}
                    aria-pressed={set.done}
                    disabled={!set.done && missingReps}
                    title={!set.done && missingReps ? 'Enter reps first' : undefined}
                    onClick={() => toggle(index, set)}
                  >
                    <Check aria-hidden className="size-5" />
                    <span className="sr-only">{label} done</span>
                  </Button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="mt-2 flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={entry.sets.length >= MAX_SETS}
          onClick={() => updateDraft((d) => addSet(d, entry.exerciseId))}
        >
          <Plus aria-hidden /> Add set
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={entry.sets.length <= 1 || entry.sets.at(-1)?.done}
          onClick={() => updateDraft((d) => removeLastSet(d, entry.exerciseId))}
        >
          <Minus aria-hidden /> Remove set
        </Button>
      </div>
    </li>
  )
}
