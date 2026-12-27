import { Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { findExercise } from '@/domain/catalog'
import { DAYS, moveInDay, nextDay, removeFromDay } from '@/domain/plan'
import { DAY_IDS, type DayId } from '@/domain/types'
import { useApp } from '@/state/StoreProvider'
import { navigate } from '@/useRoute'
import { AddExerciseDialog } from './AddExerciseDialog'
import { ExerciseRow } from './ExerciseRow'

export function PlanPage({ dayId }: { dayId: DayId | null }) {
  const upNext = useApp((s) => nextDay(s.workouts))
  const day = dayId ?? upNext
  const plan = useApp((s) => s.profile.plan)
  const custom = useApp((s) => s.profile.customExercises)
  const draft = useApp((s) => s.draft)
  const updatePlan = useApp((s) => s.updatePlan)
  const startWorkout = useApp((s) => s.startWorkout)
  const [adding, setAdding] = useState(false)
  const [replacing, setReplacing] = useState(false)

  const items = plan[day].flatMap((planned) => {
    const exercise = findExercise(planned.exerciseId, custom)
    return exercise ? [{ planned, exercise }] : []
  })
  const sets = items.reduce((total, { planned }) => total + planned.sets, 0)

  const start = () => {
    startWorkout(day)
    navigate('/workout')
  }

  const remove = (id: string, name: string) => {
    const before = plan[day]
    updatePlan((p) => removeFromDay(p, day, id))
    toast(`${name} removed`, {
      action: {
        label: 'Undo',
        onClick: () => updatePlan((p) => ({ ...p, [day]: before })),
      },
    })
  }

  return (
    <>
      <nav aria-label="Workout days" className="grid grid-cols-3 gap-2">
        {DAY_IDS.map((id) => (
          <a
            key={id}
            href={`#/plan/${id}`}
            aria-current={id === day ? 'true' : undefined}
            className="flex min-h-14 flex-col items-center justify-center rounded-lg border bg-card px-1 text-center text-muted-foreground text-xs leading-tight hover:text-foreground aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground"
          >
            <span className="font-bold text-sm">{DAYS[id].label}</span>
            {DAYS[id].name}
          </a>
        ))}
      </nav>

      <div className="flex items-end justify-between gap-4 pt-6 pb-4">
        <div>
          <h1 className="font-bold text-2xl">{DAYS[day].name}</h1>
          <p className="text-muted-foreground text-sm">
            {items.length} {items.length === 1 ? 'exercise' : 'exercises'} · {sets} sets
            {day === upNext && ' · Up next'}
          </p>
        </div>
        {draft?.dayId === day ? (
          <Button size="lg" onClick={() => navigate('/workout')}>
            <Play aria-hidden /> Resume
          </Button>
        ) : (
          <Button
            size="lg"
            disabled={items.length === 0}
            onClick={() => (draft ? setReplacing(true) : start())}
          >
            <Play aria-hidden /> Start workout
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          No exercises on this day yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map(({ planned, exercise }, index) => (
            <ExerciseRow
              key={`${day}-${exercise.id}`}
              dayId={day}
              planned={planned}
              exercise={exercise}
              isFirst={index === 0}
              isLast={index === items.length - 1}
              onMove={(offset) => updatePlan((p) => moveInDay(p, day, exercise.id, offset))}
              onRemove={() => remove(exercise.id, exercise.name)}
            />
          ))}
        </ul>
      )}

      <Button variant="outline" size="lg" className="mt-4 w-full" onClick={() => setAdding(true)}>
        <Plus aria-hidden /> Add exercise
      </Button>

      <AddExerciseDialog dayId={day} open={adding} onOpenChange={setAdding} />
      <ConfirmDialog
        open={replacing}
        onOpenChange={setReplacing}
        title="Discard the workout in progress?"
        description={`You have an unfinished ${draft ? DAYS[draft.dayId].name : ''} workout. Starting a new one deletes its sets.`}
        action="Discard and start"
        destructive
        onConfirm={start}
      />
    </>
  )
}
