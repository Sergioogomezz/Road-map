import { useId } from 'react'
import { useElementWidth } from '../hooks/useElementWidth'

interface SparklineProps {
  /** Valores entre 0 y 1; null = día sin datos (se salta). */
  values: (number | null)[]
  height?: number
  /** Etiqueta del último punto (p. ej. «84 %»). */
  endLabel?: string
  ariaLabel: string
}

/**
 * Línea de 2 px con un lavado de área suave y el punto final marcado con un
 * anillo del color de la superficie. Se dibuja al tamaño real del contenedor.
 */
export function Sparkline({ values, height = 64, endLabel, ariaLabel }: SparklineProps) {
  const id = useId()
  const [ref, W] = useElementWidth<HTMLDivElement>()
  const H = height
  const pad = { t: 10, b: 8, l: 4, r: endLabel ? 46 : 8 }
  const pts = values
    .map((v, i) => (v === null ? null : { x: pad.l + (i / Math.max(1, values.length - 1)) * (W - pad.l - pad.r), v }))
    .filter((p): p is { x: number; v: number } => p !== null)
  const y = (v: number) => pad.t + (1 - v) * (H - pad.t - pad.b)

  return (
    <div ref={ref} className="w-full" style={{ height: H }}>
      {pts.length >= 2 && (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} className="block overflow-visible">
          <defs>
            <linearGradient id={`spark-${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1={pad.l} x2={W - pad.r} y1={y(0.5)} y2={y(0.5)} stroke="var(--line)" strokeWidth="1" />
          {(() => {
            const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')
            const first = pts[0]
            const last = pts[pts.length - 1]
            const area = `${line} L${last.x.toFixed(1)},${H - pad.b} L${first.x.toFixed(1)},${H - pad.b} Z`
            return (
              <>
                <path d={area} fill={`url(#spark-${id})`} />
                <path d={line} fill="none" stroke="var(--accent-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={last.x} cy={y(last.v)} r="4" fill="var(--accent-text)" stroke="var(--card)" strokeWidth="2" />
                {endLabel && (
                  <text
                    x={last.x + 9}
                    y={y(last.v) + 4}
                    fill="var(--fg)"
                    style={{ fontSize: 12.5, fontWeight: 600, paintOrder: 'stroke', stroke: 'var(--card)', strokeWidth: 4 }}
                  >
                    {endLabel}
                  </text>
                )}
              </>
            )
          })()}
        </svg>
      )}
    </div>
  )
}
