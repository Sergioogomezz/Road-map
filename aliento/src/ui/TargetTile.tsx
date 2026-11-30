import type { CSSProperties } from 'react'
import { AppWindow } from 'lucide-react'
import type { DistractionTarget } from '../domain/types'
import { cn } from '../lib/cn'

interface TargetTileProps {
  target: Pick<DistractionTarget, 'hue' | 'monogram' | 'kind'>
  size?: number
  className?: string
  showKind?: boolean
}

/** Icono-monograma con un tono propio y poco saturado: reconocible sin logos ni estridencias. */
export function TargetTile({ target, size = 28, className, showKind }: TargetTileProps) {
  const style = {
    '--h': target.hue ?? 220,
    '--s': target.hue === null ? 0 : 1,
    width: size,
    height: size,
    borderRadius: Math.round(size * 0.28),
    fontSize: size * (target.monogram.length > 1 ? 0.36 : 0.46),
  } as CSSProperties
  return (
    <span
      aria-hidden
      className={cn('tile relative inline-flex shrink-0 select-none items-center justify-center font-semibold leading-none', className)}
      style={style}
    >
      {target.monogram}
      {showKind && target.kind === 'app' && (
        <span className="absolute -bottom-1 -right-1 grid h-3.5 w-3.5 place-items-center rounded-[4px] bg-card text-fg-2 shadow-[0_0_0_1px_var(--line-strong)]">
          <AppWindow size={9} strokeWidth={2.5} />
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
export function TileStack({ targets, max = 4, size = 22, className }: TileStackProps) {
  const shown = targets.slice(0, max)
  const rest = targets.length - shown.length
  return (
    <span className={cn('inline-flex items-center', className)}>
      {shown.map((t, i) => (
        <span key={t.id} className="rounded-[8px] ring-2 ring-card" style={{ marginLeft: i === 0 ? 0 : -size * 0.3, zIndex: max - i }}>
          <TargetTile target={t} size={size} />
        </span>
      ))}
      {rest > 0 && (
        <span
          className="grid place-items-center rounded-[7px] bg-hover text-[11px] font-semibold text-fg-2 ring-2 ring-card"
          style={{ marginLeft: -size * 0.3, width: size, height: size }}
        >
          +{rest}
        </span>
      )}
    </span>
  )
}
