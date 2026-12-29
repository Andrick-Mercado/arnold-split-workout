import { cn } from 'cn'
import { useState } from 'react'
import { gifUrl } from '@/domain/catalog'
import type { Exercise } from '@/domain/types'

interface Props {
  exercise: Exercise
  className?: string
}

/** Mount this only when it should be seen: the GIF is about 300 KB. */
export function ExerciseDemo({ exercise, className }: Props) {
  const [failed, setFailed] = useState(false)
  const url = gifUrl(exercise)
  if (!url) return null
  if (failed) {
    return (
      <p className="rounded-lg bg-muted p-4 text-center text-muted-foreground text-sm">
        The demo could not be loaded. It needs a connection the first time.
      </p>
    )
  }
  return (
    <img
      src={url}
      alt={`${exercise.name} demonstration`}
      width={180}
      height={180}
      // Lets the service worker see and cache the response.
      crossOrigin="anonymous"
      onError={() => setFailed(true)}
      className={cn('mx-auto size-45 shrink-0 rounded-lg bg-white sm:mx-0', className)}
    />
  )
}
