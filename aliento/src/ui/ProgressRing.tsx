import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

interface ProgressRingProps {
  value: number
  size?: number
  stroke?: number
  className?: string
  trackClassName?: string
  barClassName?: string
  children?: ReactNode
  /** Sin transición (para temporizadores que se actualizan cada segundo). */
  instant?: boolean
  label?: string
}

export function ProgressRing({
  value,
  size = 48,
  stroke = 4,
  className,
  trackClassName = 'stroke-track',
  barClassName = 'stroke-accent',
  children,
  instant,
  label,
}: ProgressRingProps) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
  return (
    <div
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{ width: size, height: size }}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={trackClassName} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          className={cn(barClassName, !instant && 'transition-[stroke-dashoffset] duration-700 ease-out')}
          style={{ opacity: v === 0 ? 0 : 1 }}
        />
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  )
}
