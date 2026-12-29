import { Download, Upload } from 'lucide-react'
import { type ChangeEvent, type ReactNode, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { createBackup, parseBackup } from '@/data/backup'
import type { UserData } from '@/data/repository'
import { defaultPlan } from '@/domain/plan'
import type { Unit } from '@/domain/types'
import { useApp } from '@/state/StoreProvider'

const REST_OPTIONS = [0, 30, 60, 90, 120, 180, 240, 300]

const restLabel = (seconds: number) => {
  if (seconds === 0) return 'Off'
  if (seconds < 60) return `${seconds} seconds`
  return seconds === 60 ? '1 minute' : `${seconds / 60} minutes`
}

export default function SettingsPage() {
  const settings = useApp((s) => s.profile.settings)
  const updateSettings = useApp((s) => s.updateSettings)
  const updatePlan = useApp((s) => s.updatePlan)
  const clearAll = useApp((s) => s.clearAll)
  const rests = REST_OPTIONS.includes(settings.restSeconds)
    ? REST_OPTIONS
    : [...REST_OPTIONS, settings.restSeconds].sort((a, b) => a - b)

  const clear = async () => {
    try {
      await clearAll()
      toast('All data deleted')
    } catch {
      toast.error('The data could not be deleted.')
    }
  }

  return (
    <>
      <h1 className="pb-4 font-bold text-2xl">Settings</h1>
      <div className="divide-y rounded-lg border bg-card">
        <Row title="Units" description="Switching converts the weights you see.">
          <fieldset className="flex gap-1">
            <legend className="sr-only">Units</legend>
            {(['lb', 'kg'] satisfies Unit[]).map((unit) => (
              <Button
                key={unit}
                variant={settings.unit === unit ? 'default' : 'secondary'}
                aria-pressed={settings.unit === unit}
                onClick={() => updateSettings({ unit })}
              >
                {unit}
              </Button>
            ))}
          </fieldset>
        </Row>
        <Row title="Rest timer" description="Starts each time you check off a set.">
          <select
            aria-label="Rest timer"
            className="h-10 rounded-md border border-input bg-card px-3"
            value={settings.restSeconds}
            onChange={(event) => updateSettings({ restSeconds: Number(event.target.value) })}
          >
            {rests.map((seconds) => (
              <option key={seconds} value={seconds}>
                {restLabel(seconds)}
              </option>
            ))}
          </select>
        </Row>
        <BackupRow />
        <Row title="Default plan" description="Brings back the original exercises for all days.">
          <ConfirmDialog
            title="Reset your plan?"
            description="All three days go back to the original exercises. Your workouts and PRs are kept."
            action="Reset plan"
            onConfirm={() => {
              updatePlan(defaultPlan)
              toast('Plan reset')
            }}
          >
            <Button variant="outline">Reset plan</Button>
          </ConfirmDialog>
        </Row>
        <Row title="Delete all data" description="Removes everything saved in this browser.">
          <ConfirmDialog
            title="Delete all data?"
            description="Your plan, workouts and PRs are deleted from this browser. This cannot be undone."
            action="Delete everything"
            destructive
            onConfirm={clear}
          >
            <Button variant="outline">Delete</Button>
          </ConfirmDialog>
        </Row>
      </div>
      <p className="pt-6 text-center text-muted-foreground text-sm">
        Your data is saved only in this browser, so export a backup now and then. On iPhone, add the
        app to your Home Screen: Safari may delete its data after 7 days without a visit. Exercise
        demos from{' '}
        <a className="underline" href="https://github.com/JahelCuadrado/ExerciseGymGifsDB">
          ExerciseGymGifsDB
        </a>
        .
      </p>
    </>
  )
}

function BackupRow() {
  const profile = useApp((s) => s.profile)
  const workouts = useApp((s) => s.workouts)
  const replaceAll = useApp((s) => s.replaceAll)
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<UserData | null>(null)

  const download = () => {
    const blob = new Blob([createBackup({ profile, workouts })], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `arnold-split-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      setPending(parseBackup(await file.text()))
    } catch {
      toast.error('That file is not an Arnold Split backup.')
    }
  }

  const restore = async () => {
    if (!pending) return
    try {
      await replaceAll(pending)
      toast('Backup restored')
    } catch {
      toast.error('The backup could not be saved. Your data was not changed.')
    }
  }

  return (
    <Row title="Backup" description="A file with your plan, workouts and PRs.">
      <div className="flex gap-2">
        <Button variant="outline" onClick={download}>
          <Download aria-hidden /> Export
        </Button>
        <Button variant="outline" onClick={() => input.current?.click()}>
          <Upload aria-hidden /> Import
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        aria-label="Backup file"
        className="hidden"
        onChange={read}
      />
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title="Replace your data with this backup?"
        description={`The backup has ${pending?.workouts.length ?? 0} logged workouts. It replaces the plan, workouts and PRs in this browser.`}
        action="Replace my data"
        destructive
        onConfirm={restore}
      />
    </Row>
  )
}

function Row(props: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 p-4">
      <div>
        <h2 className="font-medium">{props.title}</h2>
        <p className="text-muted-foreground text-sm">{props.description}</p>
      </div>
      {props.children}
    </section>
  )
}
