import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { type FormEvent, useId, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ExerciseDemo } from '@/components/ExerciseDemo'
import { ExerciseThumbnail } from '@/components/ExerciseThumbnail'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CATALOG } from '@/domain/catalog'
import { addToDay, DAYS } from '@/domain/plan'
import { type DayId, type Exercise, MUSCLES, type Muscle } from '@/domain/types'
import { useApp } from '@/state/StoreProvider'

interface Props {
  dayId: DayId
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AddExerciseDialog({ dayId, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[85dvh] flex-col sm:max-w-xl">
        <Content dayId={dayId} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

function Content({ dayId, close }: { dayId: DayId; close: () => void }) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<Muscle | null>(null)
  const [creating, setCreating] = useState(false)
  const [previewing, setPreviewing] = useState<Exercise | null>(null)
  const list = useRef<HTMLUListElement>(null)
  const returnTo = useRef<{ id: string; scrollTop: number } | null>(null)
  const custom = useApp((s) => s.profile.customExercises)
  const planned = useApp((s) => s.profile.plan[dayId])
  const updatePlan = useApp((s) => s.updatePlan)
  const addCustom = useApp((s) => s.addCustomExercise)
  const deleteCustom = useApp((s) => s.deleteCustomExercise)

  // Coming back from a preview, the list is where it was left.
  useLayoutEffect(() => {
    if (previewing || !returnTo.current || !list.current) return
    list.current.scrollTop = returnTo.current.scrollTop
    document.getElementById(`preview-${returnTo.current.id}`)?.focus({ preventScroll: true })
    returnTo.current = null
  }, [previewing])

  const added = (exercise: Exercise) => {
    toast(`${exercise.name} added to ${DAYS[dayId].name}`)
    close()
  }

  const add = (exercise: Exercise) => {
    updatePlan((p) => addToDay(p, dayId, exercise))
    added(exercise)
  }

  if (previewing) {
    return (
      <Preview
        exercise={previewing}
        dayName={DAYS[dayId].name}
        onBack={() => setPreviewing(null)}
        onAdd={() => add(previewing)}
      />
    )
  }

  if (creating) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Create an exercise</DialogTitle>
          <DialogDescription>It is added to {DAYS[dayId].name} and to your list.</DialogDescription>
        </DialogHeader>
        <CustomExerciseForm
          initialName={query}
          onCancel={() => setCreating(false)}
          onCreate={(exercise) => {
            addCustom(dayId, exercise)
            added(exercise)
          }}
        />
      </>
    )
  }

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const results = [...custom, ...CATALOG].filter((exercise) => {
    if (planned.some((p) => p.exerciseId === exercise.id)) return false
    if (muscle && exercise.muscle !== muscle) return false
    const text = `${exercise.name} ${exercise.muscle} ${exercise.equipment}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })

  return (
    <>
      <DialogHeader>
        <DialogTitle>Add exercise</DialogTitle>
        <DialogDescription>
          {DAYS[dayId].label}: {DAYS[dayId].name}
        </DialogDescription>
      </DialogHeader>
      <Input
        type="search"
        aria-label="Search exercises"
        placeholder="Search by name, muscle or equipment"
        className="shrink-0"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <fieldset className="flex min-w-0 shrink-0 gap-1.5 overflow-x-auto p-0.5 sm:flex-wrap">
        <legend className="sr-only">Muscle group</legend>
        {[null, ...MUSCLES].map((option) => (
          <Button
            key={option ?? 'all'}
            size="sm"
            variant={option === muscle ? 'default' : 'secondary'}
            aria-pressed={option === muscle}
            onClick={() => setMuscle(option)}
          >
            {option ?? 'All'}
          </Button>
        ))}
      </fieldset>
      <ul ref={list} className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2" aria-label="Exercises">
        {results.map((exercise) => (
          <li key={exercise.id} className="flex items-center border-b last:border-0">
            <button
              type="button"
              id={`preview-${exercise.id}`}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-md p-2 text-left -outline-offset-2! hover:bg-accent"
              onClick={() => {
                returnTo.current = { id: exercise.id, scrollTop: list.current?.scrollTop ?? 0 }
                setPreviewing(exercise)
              }}
            >
              <ExerciseThumbnail exercise={exercise} />
              <span className="min-w-0">
                <span className="block font-medium">{exercise.name}</span>
                <span className="block text-muted-foreground text-sm">{exercise.muscle}</span>
              </span>
            </button>
            {custom.includes(exercise) && (
              <ConfirmDialog
                title={`Delete ${exercise.name}?`}
                description="It is removed from every day. Workouts you already logged are kept."
                action="Delete"
                destructive
                onConfirm={() => deleteCustom(exercise.id)}
              >
                <Button variant="ghost" size="icon-lg">
                  <Trash2 aria-hidden />
                  <span className="sr-only">Delete {exercise.name}</span>
                </Button>
              </ConfirmDialog>
            )}
            <Button variant="ghost" size="icon-lg" onClick={() => add(exercise)}>
              <Plus aria-hidden className="size-5 text-primary" />
              <span className="sr-only">Add {exercise.name}</span>
            </Button>
          </li>
        ))}
        {results.length === 0 && (
          <li className="p-6 text-center text-muted-foreground">No exercises found.</li>
        )}
      </ul>
      <Button variant="outline" className="shrink-0" onClick={() => setCreating(true)}>
        Create your own exercise
      </Button>
    </>
  )
}

interface PreviewProps {
  exercise: Exercise
  dayName: string
  onBack: () => void
  onAdd: () => void
}

function Preview({ exercise, dayName, onBack, onAdd }: PreviewProps) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{exercise.name}</DialogTitle>
        <DialogDescription>
          {[exercise.muscle, exercise.equipment].filter(Boolean).join(' · ')}
        </DialogDescription>
      </DialogHeader>
      {/* The buttons are inside the scrolling area because Safari only lets the keyboard scroll an area
          that holds something focusable. */}
      <div className="-m-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-1">
        <ExerciseDemo
          exercise={exercise}
          className="aspect-square h-auto w-full max-w-[min(22.5rem,42dvh)] sm:mx-auto"
        />
        <p className="text-muted-foreground leading-relaxed">
          {exercise.tip || 'Exercises you created have no demo.'}
        </p>
        <p className="text-sm">
          Added as {exercise.sets} × {exercise.reps}. You can change this in your plan.
        </p>
        <div className="sticky bottom-0 mt-auto flex shrink-0 gap-2 bg-background">
          <Button variant="outline" size="lg" autoFocus onClick={onBack}>
            <ArrowLeft aria-hidden /> Back
          </Button>
          <Button size="lg" className="min-w-0 flex-1" onClick={onAdd}>
            <span className="truncate">Add to {dayName}</span>
          </Button>
        </div>
      </div>
    </>
  )
}

interface FormProps {
  initialName: string
  onCancel: () => void
  onCreate: (exercise: Exercise) => void
}

function CustomExerciseForm({ initialName, onCancel, onCreate }: FormProps) {
  const id = useId()
  const [name, setName] = useState(initialName)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    onCreate({
      id: `custom-${crypto.randomUUID()}`,
      name: name.trim(),
      muscle: form.get('muscle') as Muscle,
      equipment: String(form.get('equipment')).trim(),
      tip: '',
      gif: null,
      sets: 3,
      reps: '8-12',
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input
          id={`${id}-name`}
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-muscle`}>Muscle group</Label>
        <select
          id={`${id}-muscle`}
          name="muscle"
          className="h-10 w-full rounded-md border border-input bg-card px-3"
        >
          {MUSCLES.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-equipment`}>Equipment (optional)</Label>
        <Input id={`${id}-equipment`} name="equipment" maxLength={200} />
      </div>
      <div className="mt-auto flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Back
        </Button>
        <Button type="submit" disabled={name.trim() === ''}>
          Create and add
        </Button>
      </div>
    </form>
  )
}
