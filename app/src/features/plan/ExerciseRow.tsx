import { ArrowDown, ArrowUp, ChartLine, ChevronDown, Trash2 } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { ExerciseDemo } from '@/components/ExerciseDemo'
import { NumberField } from '@/components/NumberField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { WeightField } from '@/components/WeightField'
import { MAX_SETS, updateInDay } from '@/domain/plan'
import { personalRecord } from '@/domain/records'
import type { DayId, Exercise, PlannedExercise } from '@/domain/types'
import { formatWeight } from '@/domain/units'
import { useApp } from '@/state/StoreProvider'

interface Props {
  dayId: DayId
  planned: PlannedExercise
  exercise: Exercise
  isFirst: boolean
  isLast: boolean
  onMove: (offset: -1 | 1) => void
  onRemove: () => void
}

export function ExerciseRow(props: Props) {
  const { planned, exercise } = props
  const [open, setOpen] = useState(false)
  const id = useId()
  const workouts = useApp((s) => s.workouts)
  const baseline = useApp((s) => s.profile.baselines[exercise.id])
  const unit = useApp((s) => s.profile.settings.unit)
  const pr = useMemo(
    () => personalRecord(workouts, baseline, exercise.id),
    [workouts, baseline, exercise.id],
  )

  return (
    <li className="overflow-hidden rounded-lg border bg-card">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left -outline-offset-2!"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{exercise.name}</span>
          <span className="block text-muted-foreground text-sm">
            {planned.sets} × {planned.reps} · {exercise.muscle}
          </span>
        </span>
        {pr !== null && (
          <span className="shrink-0 text-right text-sm">
            <span className="block text-muted-foreground text-xs">PR</span>
            <span className="font-semibold text-gold-light">{formatWeight(pr, unit)}</span>
          </span>
        )}
        <ChevronDown
          aria-hidden
          className={`size-5 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div id={id} className="border-t p-4">
          <Details {...props} />
        </div>
      )}
    </li>
  )
}

function Details({ dayId, planned, exercise, isFirst, isLast, onMove, onRemove }: Props) {
  const id = useId()
  const unit = useApp((s) => s.profile.settings.unit)
  const baseline = useApp((s) => s.profile.baselines[exercise.id])
  const setBaseline = useApp((s) => s.setBaseline)
  const updatePlan = useApp((s) => s.updatePlan)
  const update = (patch: Partial<PlannedExercise>) =>
    updatePlan((p) => updateInDay(p, dayId, exercise.id, patch))

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        <ExerciseDemo exercise={exercise} />
        <div className="space-y-2 text-sm">
          {exercise.equipment && <p className="text-primary">{exercise.equipment}</p>}
          {exercise.tip && <p className="text-muted-foreground leading-relaxed">{exercise.tip}</p>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        <Field id={`${id}-sets`} label="Sets">
          <NumberField
            id={`${id}-sets`}
            integer
            value={planned.sets}
            onValueChange={(sets) => {
              if (sets) update({ sets: Math.min(sets, MAX_SETS) })
            }}
          />
        </Field>
        <Field id={`${id}-reps`} label="Reps">
          <Input
            id={`${id}-reps`}
            value={planned.reps}
            maxLength={20}
            onChange={(event) => update({ reps: event.target.value })}
          />
        </Field>
        <Field id={`${id}-start`} label={`Starting weight (${unit})`}>
          <WeightField
            id={`${id}-start`}
            unit={unit}
            pounds={baseline?.startingWeight ?? null}
            onPoundsChange={(startingWeight) => setBaseline(exercise.id, { startingWeight })}
          />
        </Field>
        <Field id={`${id}-pr`} label={`My PR (${unit})`}>
          <WeightField
            id={`${id}-pr`}
            unit={unit}
            pounds={baseline?.pr ?? null}
            onPoundsChange={(pr) => setBaseline(exercise.id, { pr })}
          />
        </Field>
      </div>
      <p className="text-muted-foreground text-xs">
        Heavier sets you log in a workout raise your PR automatically.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="icon-lg" disabled={isFirst} onClick={() => onMove(-1)}>
          <ArrowUp aria-hidden />
          <span className="sr-only">Move {exercise.name} up</span>
        </Button>
        <Button variant="outline" size="icon-lg" disabled={isLast} onClick={() => onMove(1)}>
          <ArrowDown aria-hidden />
          <span className="sr-only">Move {exercise.name} down</span>
        </Button>
        <Button variant="outline" size="lg" asChild>
          <a href={`#/progress/${exercise.id}`}>
            <ChartLine aria-hidden /> Progress
          </a>
        </Button>
        <Button variant="ghost" size="lg" className="ml-auto" onClick={onRemove}>
          <Trash2 aria-hidden /> Remove
        </Button>
      </div>
    </div>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-end gap-1.5">
      <Label htmlFor={id} className="text-muted-foreground text-xs">
        {label}
      </Label>
      {children}
    </div>
  )
}
