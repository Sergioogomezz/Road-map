import type { CSSProperties } from 'react'
import { Globe } from 'lucide-react'
import type { DistractionTarget } from '../domain/types'
import { cn } from '../lib/cn'

interface TargetTileProps {
  target: Pick<DistractionTarget, 'hue' | 'monogram' | 'kind'>
  size?: number
  className?: string
  showKind?: boolean
}

/** Icono de app: cuadrado redondeado con el tono de la marca y su inicial, sin logotipos ajenos. */
export function TargetTile({ target, size = 40, className, showKind }: TargetTileProps) {
  const style = {
    '--h': target.hue ?? 220,
    '--s': target.hue === null ? 0 : 1,
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.24),
    fontSize: size * (target.monogram.length > 1 ? 0.36 : 0.46),
  } as CSSProperties
  return (
    <span
      aria-hidden
      className={cn('tile relative inline-flex shrink-0 select-none items-center justify-center font-bold leading-none tracking-tight', className)}
      style={style}
    >
      {target.monogram}
      {showKind && target.kind === 'web' && (
        <span
          className="absolute -bottom-1 -right-1 grid place-items-center rounded-full bg-card text-fg-2 shadow-[0_0_0_2px_var(--card)]"
          style={{ width: size * 0.42, height: size * 0.42 }}
        >
          <Globe size={size * 0.26} strokeWidth={2.4} />
        </span>
      )}
    </span>
  )
}

interface TileStackProps {
  targets: Pick<DistractionTarget, 'id' | 'hue' | 'monogram' | 'kind'>[]
  max?: number
  size?: number
  className?: string
}

/** Pila solapada de iconos con «+N». */
export function TileStack({ targets, max = 4, size = 26, className }: TileStackProps) {
  const shown = targets.slice(0, max)
  const rest = targets.length - shown.length
  return (
    <span className={cn('inline-flex items-center', className)}>
      {shown.map((t, i) => (
        <span key={t.id} className="rounded-[9px] ring-2 ring-[var(--card)]" style={{ marginLeft: i === 0 ? 0 : -size * 0.28, zIndex: max - i }}>
          <TargetTile target={t} size={size} />
        </span>
      ))}
      {rest > 0 && (
        <span
          className="grid place-items-center rounded-[9px] bg-field text-[11px] font-bold text-fg-2 ring-2 ring-[var(--card)]"
          style={{ marginLeft: -size * 0.28, width: size, height: size }}
        >
          +{rest}
        </span>
      )}
    </span>
  )
}
