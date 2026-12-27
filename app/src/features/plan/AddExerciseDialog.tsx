import { Plus, Trash2 } from 'lucide-react'
import { type FormEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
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
  const custom = useApp((s) => s.profile.customExercises)
  const planned = useApp((s) => s.profile.plan[dayId])
  const updatePlan = useApp((s) => s.updatePlan)
  const addCustom = useApp((s) => s.addCustomExercise)
  const deleteCustom = useApp((s) => s.deleteCustomExercise)

  const added = (exercise: Exercise) => {
    toast(`${exercise.name} added to ${DAYS[dayId].name}`)
    close()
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
      <fieldset className="flex shrink-0 flex-wrap gap-1.5">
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
      <ul className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2" aria-label="Exercises">
        {results.map((exercise) => (
          <li key={exercise.id} className="flex items-center border-b last:border-0">
            <button
              type="button"
              className="flex min-h-14 flex-1 items-center justify-between gap-3 rounded-md px-2 text-left -outline-offset-2! hover:bg-accent"
              onClick={() => {
                updatePlan((p) => addToDay(p, dayId, exercise))
                added(exercise)
              }}
            >
              <span>
                <span className="block font-medium">{exercise.name}</span>
                <span className="block text-muted-foreground text-sm">{exercise.muscle}</span>
              </span>
              <Plus aria-hidden className="size-5 text-primary" />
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
