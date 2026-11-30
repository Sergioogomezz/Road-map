import { Plus, ShieldAlert } from 'lucide-react'
import type { BlockSession } from '../../domain/types'
import { useTargetsById } from '../../hooks/useDerived'
import { useNow } from '../../hooks/useNow'
import { formatClock, formatCountdown, formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { ProgressRing } from '../../ui/ProgressRing'
import { TileStack } from '../../ui/TargetTile'
import { extendActiveBlock, openTarget, requestEndBlock } from '../actions'

/** Tarjeta del bloqueo en curso: anillo con la cuenta atrás y acciones. */
export function ActiveBlockCard({ session, compact }: { session: BlockSession; compact?: boolean }) {
  const now = useNow()
  const byId = useTargetsById()
  const targets = session.targetIds.map((id) => byId.get(id)).filter((t) => t !== undefined)
  const total = session.endsAt - session.startedAt
  const remaining = session.endsAt - now
  const elapsedMin = Math.floor((now - session.startedAt) / 60_000)
  const size = compact ? 120 : 168

  return (
    <div className={cn('flex flex-col items-center gap-6 sm:flex-row sm:items-center', compact ? 'sm:gap-6' : 'sm:gap-9')}>
      <ProgressRing value={1 - remaining / total} size={size} stroke={compact ? 7 : 9} instant label={`Quedan ${formatCountdown(remaining)}`}>
        <div className="text-center">
          <p className={cn('font-semibold leading-none tabular-nums tracking-[-0.03em]', compact ? 'text-[26px]' : 'text-[36px]')}>
            {formatCountdown(remaining)}
          </p>
          <p className="mt-1.5 text-[12px] text-fg-3">de {formatDuration(session.durationMin)}</p>
        </div>
      </ProgressRing>
      <div className="min-w-0 flex-1 text-center sm:text-left">
        <p className="inline-flex items-center gap-2 text-[13px] font-medium text-accent-text">
          <span className="live-dot h-2 w-2 rounded-full bg-accent-text" /> Foco en curso
        </p>
        <h3 className={cn('mt-1.5 font-semibold tracking-[-0.02em] text-fg', compact ? 'text-[18px]' : 'text-[22px]')}>
          {session.label || 'Tiempo para lo tuyo'}
        </h3>
        <p className="mt-1 text-[13.5px] text-fg-2">
          Empezó a las {formatClock(session.startedAt)} y termina a las{' '}
          <span className="font-semibold tabular-nums text-fg">{formatClock(session.endsAt)}</span>.
          {elapsedMin > 0 && ` Llevas ${formatDuration(elapsedMin)}.`}
        </p>
        <div className="mt-3 flex items-center justify-center gap-2.5 sm:justify-start">
          <TileStack targets={targets} size={22} max={6} />
          <span className="text-[13px] text-fg-2">{targets.length} en pausa</span>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
          <Button icon={Plus} onClick={() => extendActiveBlock(15)}>
            15 min
          </Button>
          {targets[0] && (
            <Button icon={ShieldAlert} onClick={() => openTarget(targets[0].id)} title="Prueba qué pasa si intentas entrar">
              Simular acceso
            </Button>
          )}
          <Button variant="ghost" onClick={() => requestEndBlock(session.id)}>
            Terminar antes
          </Button>
        </div>
      </div>
    </div>
  )
}
