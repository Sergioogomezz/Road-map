import { useState } from 'react'
import { cn } from '../lib/cn'

export interface BarDatum {
  key: string
  /** Etiqueta corta del eje (L, M, X…). */
  label: string
  /** Etiqueta completa para la ayuda y la tabla. */
  fullLabel: string
  value: number
  display: string
  highlight?: boolean
}

interface BarChartProps {
  data: BarDatum[]
  height?: number
  caption: string
  formatTick: (v: number) => string
  /** Paso «redondo» para el máximo del eje. */
  step: number
}

/**
 * Columnas finas (≤ 24 px) con el extremo redondeado y la base recta, una sola
 * serie en el color de acento, rejilla mínima y ayuda al pasar o enfocar.
 * Incluye una tabla equivalente para lectores de pantalla.
 */
export function BarChart({ data, height = 150, caption, formatTick, step }: BarChartProps) {
  const [hover, setHover] = useState<string | null>(null)
  const max = Math.max(step, ...data.map((d) => d.value))
  const top = Math.ceil(max / step) * step
  const maxKey = data.reduce((a, b) => (b.value > a.value ? b : a), data[0])?.key

  return (
    <figure className="m-0">
      <div className="flex gap-2">
        <div className="relative w-9 shrink-0 text-right text-[11.5px] tabular-nums text-fg-3" style={{ height }} aria-hidden>
          <span className="absolute right-0 top-0 -translate-y-1/2">{formatTick(top)}</span>
          <span className="absolute right-0 top-1/2 -translate-y-1/2">{formatTick(top / 2)}</span>
          <span className="absolute bottom-0 right-0 translate-y-1/2">0</span>
        </div>
        <div className="relative flex-1" style={{ height }}>
          <div className="absolute inset-x-0 top-0 h-px bg-line" aria-hidden />
          <div className="absolute inset-x-0 top-1/2 h-px bg-line" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-px bg-line-strong" aria-hidden />
          <div className="absolute inset-0 flex items-end gap-0.5">
            {data.map((d) => {
              const pct = top > 0 ? (d.value / top) * 100 : 0
              const showValue = d.highlight || d.key === maxKey
              const active = hover === d.key
              return (
                <div
                  key={d.key}
                  tabIndex={0}
                  role="img"
                  aria-label={`${d.fullLabel}: ${d.display}`}
                  onPointerEnter={() => setHover(d.key)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(d.key)}
                  onBlur={() => setHover(null)}
                  className="group relative flex h-full flex-1 items-end justify-center rounded-[6px] outline-none focus-visible:bg-hover"
                >
                  <div
                    className={cn(
                      'w-full max-w-[24px] rounded-t-[4px] transition-[height,opacity,filter] duration-500 ease-out',
                      d.highlight ? 'bg-accent' : 'bg-accent/55',
                      active && 'brightness-110',
                    )}
                    style={{ height: `${Math.max(pct, d.value > 0 ? 2 : 0)}%` }}
                  />
                  {showValue && !active && d.value > 0 && (
                    <span
                      className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11.5px] font-medium tabular-nums text-fg-2"
                      style={{ bottom: `calc(${pct}% + 4px)` }}
                    >
                      {d.display}
                    </span>
                  )}
                  {active && (
                    <span
                      className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-elevated px-2.5 py-1.5 text-left shadow-pop"
                      style={{ bottom: `calc(${pct}% + 8px)` }}
                    >
                      <span className="block text-[13px] font-semibold tabular-nums text-fg">{d.display}</span>
                      <span className="block text-[11.5px] text-fg-3">{d.fullLabel}</span>
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="ml-11 mt-2 flex gap-0.5" aria-hidden>
        {data.map((d) => (
          <span key={d.key} className={cn('flex-1 text-center text-[12px]', d.highlight ? 'font-semibold text-fg' : 'text-fg-3')}>
            {d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.fullLabel}</th>
              <td>{d.display}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
