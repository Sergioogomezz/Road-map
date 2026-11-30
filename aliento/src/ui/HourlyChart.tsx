import { useState } from 'react'
import type { HourBucket } from '../domain/logic'
import { formatDuration } from '../lib/time'
import { cn } from '../lib/cn'

interface HourlyChartProps {
  buckets: HourBucket[]
  height?: number
  className?: string
}

const pad = (h: number) => String(h).padStart(2, '0')

/**
 * Uso por horas: lo productivo (verde) y lo neutral (gris) crecen hacia
 * arriba; lo improductivo (rojo), hacia abajo. Barras finas, una por hora.
 */
export function HourlyChart({ buckets, height = 150, className }: HourlyChartProps) {
  const [hover, setHover] = useState<number | null>(null)
  const maxUp = Math.max(...buckets.map((b) => b.productive + b.neutral))
  const maxDown = Math.max(...buckets.map((b) => b.unproductive))
  const scale = Math.max(15, maxUp, maxDown)
  const upShare = maxUp + maxDown > 0 ? Math.min(0.72, Math.max(0.45, maxUp / (maxUp + maxDown))) : 0.6
  const upH = height * upShare
  const downH = height - upH
  const active = hover === null ? null : buckets[hover]

  return (
    <figure className={cn('m-0', className)}>
      <div className="relative" style={{ height }}>
        <div className="absolute inset-x-0 h-px bg-line-strong" style={{ top: upH }} aria-hidden />
        <div className="absolute inset-0 flex">
          {buckets.map((b) => {
            const up = b.productive + b.neutral
            const neutralH = (b.neutral / scale) * upH
            const prodH = (b.productive / scale) * upH
            const downBar = (b.unproductive / scale) * downH
            return (
              <div
                key={b.hour}
                tabIndex={0}
                role="img"
                aria-label={`${pad(b.hour)}:00: ${formatDuration(b.productive)} productivos, ${formatDuration(b.neutral)} neutrales, ${formatDuration(b.unproductive)} improductivos`}
                onPointerEnter={() => setHover(b.hour)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => setHover(b.hour)}
                onBlur={() => setHover(null)}
                className={cn('relative flex-1 rounded-[4px] outline-none', hover === b.hour && 'bg-hover')}
              >
                {up > 0 && (
                  <div className="absolute left-1/2 flex w-[min(8px,60%)] -translate-x-1/2 flex-col-reverse gap-[2px]" style={{ bottom: height - upH + 2 }}>
                    {neutralH > 0.5 && <span className="block rounded-full bg-neutral-data" style={{ height: Math.max(3, neutralH) }} />}
                    {prodH > 0.5 && <span className="block rounded-full bg-good" style={{ height: Math.max(3, prodH) }} />}
                  </div>
                )}
                {downBar > 0.5 && (
                  <span
                    className="absolute left-1/2 block w-[min(8px,60%)] -translate-x-1/2 rounded-full bg-bad"
                    style={{ top: upH + 2, height: Math.max(3, downBar) }}
                  />
                )}
              </div>
            )
          })}
        </div>
        {active && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-[12px] bg-elevated px-3 py-2 text-[12.5px] shadow-pop"
            style={{ left: `${((active.hour + 0.5) / 24) * 100}%` }}
          >
            <p className="font-semibold text-fg">
              {pad(active.hour)}:00 – {pad((active.hour + 1) % 24)}:00
            </p>
            <p className="text-good">Productivo {formatDuration(active.productive)}</p>
            <p className="text-fg-2">Neutral {formatDuration(active.neutral)}</p>
            <p className="text-bad-text">Improductivo {formatDuration(active.unproductive)}</p>
          </div>
        )}
      </div>
      <div className="relative mt-2 h-4 text-[13px] tabular-nums text-fg-3" aria-hidden>
        {[0, 6, 12, 18].map((h) => (
          <span key={h} className="absolute -translate-x-1/2" style={{ left: `${((h + 0.5) / 24) * 100}%` }}>
            {h}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Uso por horas</caption>
        <tbody>
          {buckets
            .filter((b) => b.total > 0)
            .map((b) => (
              <tr key={b.hour}>
                <th scope="row">{pad(b.hour)}:00</th>
                <td>{formatDuration(b.productive)} productivos</td>
                <td>{formatDuration(b.neutral)} neutrales</td>
                <td>{formatDuration(b.unproductive)} improductivos</td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  )
}
