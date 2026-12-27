import { type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import type { HistoryPoint } from '@/domain/records'
import type { Unit } from '@/domain/types'
import { fromPounds } from '@/domain/units'
import { niceScale } from './chartScale'
import { formatDate } from './formatDate'

const HEIGHT = 220
const PAD = { top: 12, right: 16, bottom: 26, left: 40 }

interface Props {
  name: string
  points: HistoryPoint[]
  unit: Unit
}

/** Top set per session over time. Small enough to draw by hand instead of shipping a library. */
export function ProgressChart({ name, points, unit }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number | null>(null)

  useLayoutEffect(() => {
    const element = box.current
    if (!element) return
    const measure = () => setWidth(element.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const values = points.map((p) => fromPounds(p.weight, unit))
  const times = points.map((p) => Date.parse(p.date))
  const scale = niceScale(values)
  const first = times[0] ?? 0
  const range = (times.at(-1) ?? 0) - first
  const plotWidth = Math.max(0, width - PAD.left - PAD.right)
  const plotHeight = HEIGHT - PAD.top - PAD.bottom
  const y = (value: number) =>
    PAD.top + plotHeight * (1 - (value - scale.min) / (scale.max - scale.min))
  const marks = points.map((point, i) => ({
    point,
    value: values[i] ?? 0,
    x: PAD.left + plotWidth * (range ? ((times[i] ?? 0) - first) / range : 0.5),
    y: y(values[i] ?? 0),
  }))
  const shown = active === null ? undefined : marks[active]

  const hover = (event: PointerEvent<SVGSVGElement>) => {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left
    const distance = marks.map((m) => Math.abs(m.x - x))
    setActive(distance.indexOf(Math.min(...distance)))
  }

  return (
    <figure>
      <figcaption className="pb-2 text-muted-foreground text-sm">
        Heaviest set per workout ({unit})
      </figcaption>
      <div ref={box} className="relative">
        {width > 0 && (
          <svg
            role="img"
            aria-label={`${name}: heaviest set per workout. The numbers are in the table below.`}
            width={width}
            height={HEIGHT}
            className="block touch-pan-y"
            onPointerMove={hover}
            onPointerDown={hover}
            onPointerLeave={() => setActive(null)}
          >
            {scale.ticks.map((tick) => (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={width - PAD.right}
                  y1={y(tick)}
                  y2={y(tick)}
                  className="stroke-border"
                />
                <text
                  x={PAD.left - 8}
                  y={y(tick)}
                  dy="0.32em"
                  textAnchor="end"
                  className="fill-muted-foreground text-xs"
                >
                  {tick}
                </text>
              </g>
            ))}
            {marks
              .filter((_, i) => i === 0 || i === marks.length - 1)
              .map((mark, i) => (
                <text
                  key={mark.point.workoutId}
                  x={mark.x}
                  y={HEIGHT - 6}
                  textAnchor={marks.length === 1 ? 'middle' : i === 0 ? 'start' : 'end'}
                  className="fill-muted-foreground text-xs"
                >
                  {formatDate(mark.point.date)}
                </text>
              ))}
            {shown && (
              <line
                x1={shown.x}
                x2={shown.x}
                y1={PAD.top}
                y2={PAD.top + plotHeight}
                className="stroke-muted-foreground"
              />
            )}
            <polyline
              points={marks.map((m) => `${m.x},${m.y}`).join(' ')}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              className="stroke-primary"
            />
            {marks.map((mark) => (
              <circle
                key={mark.point.workoutId}
                cx={mark.x}
                cy={mark.y}
                r={mark === shown ? 6 : 4}
                strokeWidth={2}
                className="fill-primary stroke-card"
              />
            ))}
          </svg>
        )}
        {shown && (
          <div
            className="pointer-events-none absolute top-0 rounded-md border bg-background px-3 py-2 text-sm shadow-lg"
            style={shown.x > width / 2 ? { right: width - shown.x + 12 } : { left: shown.x + 12 }}
          >
            <strong>
              {shown.value} {unit} × {shown.point.reps}
            </strong>
            <span className="block text-muted-foreground">{formatDate(shown.point.date)}</span>
          </div>
        )}
      </div>
      <details className="mt-2 text-sm">
        <summary className="py-2 text-muted-foreground">Show as table</summary>
        <table className="w-full text-left">
          <thead className="text-muted-foreground">
            <tr>
              <th className="font-normal">Date</th>
              <th className="font-normal">Weight</th>
              <th className="font-normal">Reps</th>
            </tr>
          </thead>
          <tbody>
            {marks.toReversed().map(({ point, value }) => (
              <tr key={point.workoutId} className="border-t">
                <td className="py-1.5">{formatDate(point.date)}</td>
                <td>
                  {value} {unit}
                </td>
                <td>{point.reps}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
