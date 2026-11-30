import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Lock, LockOpen } from 'lucide-react'
import { resolveIntervention, routineDurationMin } from '../../domain/logic'
import { useNow } from '../../hooks/useNow'
import { useApp } from '../../store/app'
import { useUI, type Overlay } from '../../store/ui'
import { formatClock, formatCountdown } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { TargetTile } from '../../ui/TargetTile'
import { useFocusTrap, useLayer } from '../../ui/layers'
import { requestEndBlock, requestToggleRoutine } from '../actions'

const LINES = [
  'Lo que estás haciendo merece este rato.',
  'Esto seguirá ahí cuando termines.',
  'Un rato sin ruido. Luego lo agradecerás.',
  'Tu atención está ocupada en algo mejor.',
]

export function ShieldOverlayHost() {
  const overlay = useUI((s) => s.overlay)
  return createPortal(
    <AnimatePresence>{overlay?.kind === 'shield' && <Shield key={overlay.key} overlay={overlay} />}</AnimatePresence>,
    document.body,
  )
}

/** Escudo sobrio que aparece al intentar abrir algo bloqueado. */
function Shield({ overlay }: { overlay: Extract<Overlay, { kind: 'shield' }> }) {
  const close = useUI((s) => s.closeOverlay)
  const now = useNow()
  const state = useApp((s) => s)
  const target = state.targets.find((t) => t.id === overlay.targetId)
  const res = resolveIntervention(state, overlay.targetId, now)
  const panel = useRef<HTMLDivElement>(null)
  useLayer(true, close)
  useFocusTrap(true, panel)

  const name = target?.name ?? 'Esta web'
  const line = LINES[(overlay.targetId.length + (target?.name.length ?? 0)) % LINES.length]

  let content
  if (res.type !== 'block') {
    content = (
      <>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-[20px] bg-accent-soft text-accent-text">
          <LockOpen size={28} />
        </span>
        <h2 className="mt-5 text-[24px] font-semibold tracking-[-0.02em]">El bloqueo ha terminado</h2>
        <p className="mt-2 text-[15px] text-fg-2">Ya puedes entrar en {name}. Si lo haces, que sea a propósito.</p>
        <Button variant="primary" size="xl" className="mt-7 w-full" onClick={close}>
          Entendido
        </Button>
      </>
    )
  } else {
    const strict = res.source === 'session' ? res.session.committed || state.prefs.commitmentMode : state.prefs.commitmentMode
    const startedAt = res.source === 'session' ? res.session.startedAt : res.endsAt - routineDurationMin(res.routine) * 60_000
    const progress = Math.min(1, Math.max(0, (now - startedAt) / (res.endsAt - startedAt)))
    const origin = res.source === 'session' ? `tu bloqueo «${res.session.label || 'Foco'}»` : `tu rutina «${res.routine.name}»`
    content = (
      <>
        <div className="relative mx-auto w-fit">
          {target && <TargetTile target={target} size={64} className="opacity-40 grayscale" />}
          <span
            className={cn(
              'absolute -bottom-2 -right-2 grid h-9 w-9 place-items-center rounded-full ring-4 ring-bg',
              strict ? 'bg-danger text-white' : 'bg-accent text-accent-fg',
            )}
          >
            <Lock size={16} strokeWidth={2.4} />
          </span>
        </div>
        {strict && (
          <span className="mt-5 inline-flex rounded-full bg-danger-soft px-2.5 py-0.5 text-[12px] font-medium text-danger-text">
            Bloqueo estricto
          </span>
        )}
        <h2 className={cn('text-[24px] font-semibold tracking-[-0.02em]', strict ? 'mt-2' : 'mt-6')}>{name} está bloqueado ahora</h2>
        <p className="mt-2 text-[15px] text-fg-2">Forma parte de {origin}.</p>

        <div className="mt-6 rounded-[16px] bg-card p-5 shadow-card">
          <p className="text-[13px] text-fg-3">Quedan</p>
          <p className="mt-1 text-[44px] font-semibold leading-none tabular-nums tracking-[-0.03em]">{formatCountdown(res.endsAt - now)}</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-track">
            <div
              className={cn('h-full rounded-full transition-[width] duration-1000 ease-linear', strict ? 'bg-danger' : 'bg-accent')}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <p className="mt-3 text-[13px] text-fg-2">Termina a las {formatClock(res.endsAt)}</p>
        </div>

        <p className="mt-6 text-[15px] text-fg-2">{line}</p>
        <Button variant="primary" size="xl" className="mt-6 w-full" onClick={close} data-autofocus>
          Volver a lo mío
        </Button>
        <button
          type="button"
          onClick={() => (res.source === 'session' ? requestEndBlock(res.session.id) : requestToggleRoutine(res.routine.id, false))}
          className="mt-3 rounded-md px-2 py-1 text-[13px] text-fg-3 transition hover:text-fg-2"
        >
          {res.source === 'session' ? 'Terminar el bloqueo' : 'Desactivar la rutina'}
        </button>
      </>
    )
  }

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label={`${name} está bloqueado`}
      tabIndex={-1}
      className="fixed inset-0 z-[80] overflow-y-auto bg-bg/90 px-4 backdrop-blur-2xl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.25 } }}
    >
      <div className="flex min-h-full items-center justify-center py-10">
        <motion.div
          className="w-full max-w-[420px] text-center"
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.05 }}
        >
          {content}
        </motion.div>
      </div>
    </motion.div>
  )
}
