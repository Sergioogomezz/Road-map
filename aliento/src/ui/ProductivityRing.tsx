import { cn } from '../lib/cn'

interface ProductivityRingProps {
  productive: number
  neutral: number
  unproductive: number
  size?: number
  stroke?: number
  className?: string
}

/**
 * Anillo de productividad: verde (productivo) arriba, gris (neutral) y rojo
 * (improductivo), con huecos entre tramos. En el centro, el porcentaje.
 */
export function ProductivityRing({ productive, neutral, unproductive, size = 260, stroke = 22, className }: ProductivityRingProps) {
  const total = productive + neutral + unproductive
  const pct = total > 0 ? Math.round((productive / total) * 100) : null
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const parts = [
    { key: 'p', value: productive, color: 'var(--good-ring)' },
    { key: 'n', value: neutral, color: 'var(--neutral-data)' },
    { key: 'u', value: unproductive, color: 'var(--bad)' },
  ].filter((p) => p.value > 0)
  // Con remates redondeados, el hueco visible es «gap»; el trazo se acorta un grosor más.
  const gap = parts.length > 1 ? stroke * 0.55 : 0
  let start = 0
  const arcs = parts.map((p) => {
    const full = (p.value / total) * c
    const len = Math.max(0.5, full - (parts.length > 1 ? gap + stroke : 0))
    const arc = { ...p, len, offset: start + (parts.length > 1 ? (gap + stroke) / 2 : 0) }
    start += full
    return arc
  })

  const label =
    pct === null
      ? 'Sin uso registrado este día'
      : `Productividad ${pct} %: ${Math.round(productive)} min productivos, ${Math.round(neutral)} neutrales y ${Math.round(unproductive)} improductivos`

  return (
    <div className={cn('relative grid shrink-0 place-items-center', className)} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} opacity={arcs.length ? 0.35 : 1} />
        {arcs.map((a) => (
          <circle
            key={a.key}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${a.len} ${c}`}
            strokeDashoffset={-a.offset}
            style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(.2,.8,.2,1), stroke-dashoffset 0.9s cubic-bezier(.2,.8,.2,1)' }}
          />
        ))}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-bold text-fg" style={{ fontSize: size * 0.085 }}>
            Productividad
          </p>
          <p
            className={cn('font-bold leading-none tracking-[-0.03em]', pct === null ? 'text-fg-3' : pct >= 50 ? 'text-good' : 'text-bad')}
            style={{ fontSize: size * 0.24 }}
          >
            {pct === null ? '—' : `${pct}%`}
          </p>
        </div>
      </div>
    </div>
  )
}
