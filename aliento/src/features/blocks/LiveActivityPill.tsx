import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lock, Plus, Repeat } from 'lucide-react'
import { navigate } from '../../hooks/useHashRoute'
import { useCurrentBlock, useTargetsById } from '../../hooks/useDerived'
import { useNow } from '../../hooks/useNow'
import { formatClock, formatCountdown } from '../../lib/time'
import { cn } from '../../lib/cn'
import { useLayer } from '../../ui/layers'
import { TileStack } from '../../ui/TargetTile'
import { extendActiveBlock, requestEndBlock } from '../actions'

/**
 * Isla de actividad: una píldora negra que cuelga de la barra de herramientas
 * mientras hay un bloqueo. Al pulsarla se despliega con el detalle y acciones,
 * como una Live Activity.
 */
export function LiveActivityPill() {
  const block = useCurrentBlock()
  const now = useNow()
  const targetsById = useTargetsById()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const isOpen = open && Boolean(block)

  useLayer(isOpen, () => setOpen(false))

  useEffect(() => {
    if (!isOpen) return
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [isOpen])

  const remaining = block ? block.endsAt - now : 0
  const total = block ? block.endsAt - block.startedAt : 1
  const progress = block ? Math.min(1, Math.max(0, (now - block.startedAt) / total)) : 0
  const targets = block ? block.targetIds.map((id) => targetsById.get(id)).filter((t) => t !== undefined) : []

  return (
    <AnimatePresence>
      {block && (
        <motion.div
          ref={ref}
          layout
          initial={{ opacity: 0, y: -10, scale: 0.85 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.85 }}
          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
          style={{ borderRadius: isOpen ? 24 : 999 }}
          className={cn(
            'no-drag overflow-hidden bg-island text-island-fg shadow-[0_12px_32px_-12px_rgb(0_0_0/0.55),0_0_0_0.5px_rgb(255_255_255/0.08)]',
            isOpen ? 'w-[min(372px,calc(100vw-32px))]' : '',
          )}
        >
          {!isOpen ? (
            <motion.button
              layout="position"
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`${block.label}: quedan ${formatCountdown(remaining)}. Ver detalles`}
              className="flex h-[32px] items-center gap-2 pl-1.5 pr-3.5"
            >
              <MiniRing progress={progress} routine={block.kind === 'routine'} />
              <span className="hidden max-w-[180px] truncate text-[12.5px] font-medium text-island-fg/80 sm:block">{block.label}</span>
              <span className="text-[13px] font-semibold tabular-nums">{formatCountdown(remaining)}</span>
            </motion.button>
          ) : (
            <motion.div
              layout="position"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { delay: 0.08 } }}
              className="p-4"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-island-accent">
                  {block.kind === 'session' ? <Lock size={18} /> : <Repeat size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">{block.label}</p>
                  <p className="text-[12.5px] text-island-fg/60">
                    {block.kind === 'session' ? 'Bloqueo en curso' : 'Rutina de bloqueo'}, termina a las {formatClock(block.endsAt)}
                  </p>
                </div>
                <span className="text-[22px] font-semibold leading-none tabular-nums">{formatCountdown(remaining)}</span>
              </div>
              <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-white/12">
                <div className="h-full rounded-full bg-island-accent transition-[width] duration-1000 ease-linear" style={{ width: `${progress * 100}%` }} />
              </div>
              <div className="mt-3.5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 text-[12.5px] text-island-fg/60">
                  <TileStack targets={targets} size={20} max={4} className="[&>span]:ring-island" />
                  <span className="truncate">{targets.length} en pausa</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {block.kind === 'session' ? (
                    <>
                      <PillButton onClick={() => extendActiveBlock(15)}>
                        <Plus size={13} /> 15 min
                      </PillButton>
                      <PillButton
                        onClick={() => {
                          setOpen(false)
                          requestEndBlock(block.session.id)
                        }}
                      >
                        Terminar
                      </PillButton>
                    </>
                  ) : (
                    <PillButton
                      onClick={() => {
                        setOpen(false)
                        navigate('rutinas')
                      }}
                    >
                      Ver rutina
                    </PillButton>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function PillButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap inline-flex h-7 items-center gap-1 rounded-full bg-white/12 px-3 text-[12.5px] font-medium text-island-fg transition hover:bg-white/20 active:scale-[0.97]"
    >
      {children}
    </button>
  )
}

function MiniRing({ progress, routine }: { progress: number; routine: boolean }) {
  const size = 22
  const r = 8.5
  const c = 2 * Math.PI * r
  return (
    <span className="relative grid h-[22px] w-[22px] place-items-center">
      <svg width={size} height={size} viewBox="0 0 22 22" className="-rotate-90" aria-hidden>
        <circle cx="11" cy="11" r={r} fill="none" strokeWidth="2.5" className="stroke-white/15" />
        <circle
          cx="11"
          cy="11"
          r={r}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * progress}
          className="stroke-island-accent transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-island-accent">
        {routine ? <Repeat size={9} strokeWidth={3} /> : <Lock size={9} strokeWidth={3} />}
      </span>
    </span>
  )
}
