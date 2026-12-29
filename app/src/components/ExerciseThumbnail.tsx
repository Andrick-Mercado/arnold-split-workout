import { Dumbbell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { gifUrl } from '@/domain/catalog'
import { firstFrame } from '@/domain/gif'
import type { Exercise } from '@/domain/types'

/** Enough for the first frame of every GIF in the catalog. The largest one needs 36 KB. */
const FIRST_FRAME_BYTES = 40_000

// One small object URL per catalog exercise, kept until the page closes.
const stills = new Map<string, Promise<string>>()

async function loadStill(url: string): Promise<string> {
  const response = await fetch(url, { headers: { Range: `bytes=0-${FIRST_FRAME_BYTES - 1}` } })
  if (!response.ok) throw new Error(`Demo returned ${response.status}`)
  const still = firstFrame(new Uint8Array(await response.arrayBuffer()))
  if (!still) throw new Error('Demo has no complete first frame')
  return URL.createObjectURL(new Blob([still], { type: 'image/gif' }))
}

function getStill(url: string): Promise<string> {
  let still = stills.get(url)
  if (!still) {
    still = loadStill(url)
    stills.set(url, still)
    still.catch(() => stills.delete(url))
  }
  return still
}

/** A still of the exercise. It downloads about a tenth of the GIF, once it is scrolled into view. */
export function ExerciseThumbnail({ exercise }: { exercise: Exercise }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const url = gifUrl(exercise)

  useEffect(() => {
    if (!url || !ref.current) return
    let active = true
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      getStill(url).then(
        (still) => active && setSrc(still),
        () => {}, // The icon stays.
      )
    })
    observer.observe(ref.current)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [url])

  return (
    <span
      ref={ref}
      className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground"
    >
      {src ? (
        <img src={src} alt="" width={56} height={56} className="size-full bg-white" />
      ) : (
        <Dumbbell aria-hidden className="size-5" />
      )}
    </span>
  )
}
