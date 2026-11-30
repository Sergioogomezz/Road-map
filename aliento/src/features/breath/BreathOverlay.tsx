import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { Check } from 'lucide-react'
import { ENTER_MINUTES, ENTER_REASONS } from '../../domain/catalog'
import { ordinalTimes } from '../../domain/logic'
import { useApp } from '../../store/app'
import { useUI, type Overlay } from '../../store/ui'
import { formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Chip } from '../../ui/Chip'
import { Segmented } from '../../ui/Segmented'
import { TargetTile } from '../../ui/TargetTile'
import { useFocusTrap, useLayer } from '../../ui/layers'
import { chooseEnter, chooseReturn } from '../actions'

type BreathOverlayState = Extract<Overlay, { kind: 'breath' }>
type Phase = 'in' | 'hold' | 'out'

/** Patrón de respiración que encaja en la pausa: 5 s (2+3), 10 s (4+6) o 15 s (4+4+7). */
export function breathPattern(seconds: number): { phase: Phase; duration: number }[] {
  if (seconds <= 5) return [{ phase: 'in', duration: 2 }, { phase: 'out', duration: 3 }]
  if (seconds <= 10) return [{ phase: 'in', duration: 4 }, { phase: 'out', duration: 6 }]
  return [
    { phase: 'in', duration: 4 },
    { phase: 'hold', duration: 4 },
    { phase: 'out', duration: 7 },
  ]
}

const PHASE_LABEL: Record<Phase, string> = { in: 'Inspira', hold: 'Mantén el aire', out: 'Suelta despacio' }

const MIN_SCALE = 0.6

export function BreathOverlayHost() {
  const overlay = useUI((s) => s.overlay)
  return createPortal(
    <AnimatePresence>{overlay?.kind === 'breath' && <BreathOverlay key={overlay.key} overlay={overlay} />}</AnimatePresence>,
    document.body,
  )
}

type Stage = 'breathing' | 'decide' | 'enter' | 'done'

function BreathOverlay({ overlay }: { overlay: BreathOverlayState }) {
  const close = useUI((s) => s.closeOverlay)
  const target = useApp((s) => s.targets.find((t) => t.id === overlay.targetId))
  const reduce = useReducedMotion()
  const total = overlay.breath.pauseSeconds
  const pattern = useMemo(() => breathPattern(total), [total])
  const [stage, setStage] = useState<Stage>('breathing')
  const [secondsLeft, setSecondsLeft] = useState<number>(total)
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [minutes, setMinutes] = useState<number>(5)
  const [reason, setReason] = useState<string | null>(null)
  const progress = useMotionValue(0)
  const panel = useRef<HTMLDivElement>(null)
  const primary = useRef<HTMLButtonElement>(null)

  const { context } = overlay
  const name = target?.name ?? 'esta web'

  // Cuenta atrás: un valor animado alimenta el anillo sin repintar React en cada fotograma.
  useEffect(() => {
    if (stage !== 'breathing') return
    progress.set(0)
    const bounds = pattern.reduce<number[]>((acc, p) => [...acc, (acc[acc.length - 1] ?? 0) + p.duration], [])
    const controls = animate(progress, 1, {
      duration: total,
      ease: 'linear',
      onUpdate: (v) => {
        const elapsed = v * total
        const left = Math.max(1, Math.ceil(total - elapsed - 0.001))
        setSecondsLeft((s) => (s === left ? s : left))
        const found = bounds.findIndex((b) => elapsed < b)
        const idx = found === -1 ? bounds.length - 1 : found
        setPhaseIdx((i) => (i === idx ? i : idx))
      },
      onComplete: () => setStage('decide'),
    })
    return () => controls.stop()
  }, [stage, total, pattern, progress])

  useEffect(() => {
    if (stage === 'decide') window.setTimeout(() => primary.current?.focus({ preventScroll: true }), 60)
  }, [stage])

  const finishReturn = () => {
    if (stage === 'done') return
    chooseReturn(overlay)
    setStage('done')
    window.setTimeout(close, 950)
  }

  const finishEnter = (mins: number) => {
    chooseEnter(overlay, mins, reason)
    close()
  }

  useLayer(true, () => (stage === 'enter' ? setStage('decide') : finishReturn()))
  useFocusTrap(true, panel)

  const breathing = stage === 'breathing'

  // Escala del halo sincronizada con la cuenta atrás (inspirar = crecer, soltar = encoger).
  const { haloAnimate, glowAnimate, haloTransition } = useMemo(() => {
    const times: number[] = [0]
    const scales: number[] = [MIN_SCALE]
    let acc = 0
    for (const p of pattern) {
      acc += p.duration
      times.push(acc / total)
      scales.push(p.phase === 'out' ? MIN_SCALE : 1)
    }
    if (reduce) {
      return { haloAnimate: { scale: 0.85 }, glowAnimate: { scale: 0.85, opacity: 0.7 }, haloTransition: { duration: 0 } }
    }
    if (stage === 'breathing') {
      return {
        haloAnimate: { scale: scales },
        glowAnimate: { scale: scales, opacity: scales.map((x) => (x === 1 ? 1 : 0.45)) },
        haloTransition: { duration: total, times, ease: 'easeInOut' as const },
      }
    }
    if (stage === 'done') {
      return { haloAnimate: { scale: 0.55 }, glowAnimate: { scale: 0.55, opacity: 0.4 }, haloTransition: { duration: 0.7, ease: 'easeInOut' as const } }
    }
    return {
      haloAnimate: { scale: [0.84, 0.94, 0.84] },
      glowAnimate: { scale: [0.84, 0.94, 0.84], opacity: 0.8 },
      haloTransition: { duration: 8, repeat: Infinity, ease: 'easeInOut' as const },
    }
  }, [pattern, total, reduce, stage])

  const ring = 2 * Math.PI * 48
  const dashOffset = useTransform(progress, (v) => ring * (1 - v))

  const attemptLine =
    context === 'attempt'
      ? `Es la ${ordinalTimes(overlay.attempt)} vez que intentas abrir ${name} hoy.`
      : context === 'reminder'
        ? `Un respiro a mitad de camino en ${name}.`
        : context === 'timeup'
          ? `Se acabó el tiempo que te diste.`
          : 'Vista previa: no cuenta en tus estadísticas.'

  const primaryLabel = context === 'timeup' ? 'Lo dejo aquí' : context === 'reminder' ? 'Cerrar y volver a lo mío' : 'Volver a lo mío'
  const secondaryLabel =
    context === 'reminder' ? 'Seguir un rato más' : context === 'timeup' ? 'Necesito un poco más' : `Entrar igualmente (${minutes} min)`

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label={`Respiro antes de abrir ${name}`}
      tabIndex={-1}
      className="breath-bg fixed inset-0 z-[80] flex flex-col items-center overflow-y-auto px-4 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
    >
      <div className="flex min-h-full w-full max-w-[620px] flex-col items-center justify-center py-10">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="flex flex-col items-center"
        >
          {target && <TargetTile target={target} size={44} showKind />}
          <p className="mt-3 text-[15px] font-semibold text-fg">{name}</p>
          <p className="mt-1 max-w-[46ch] text-[13px] text-fg-2">{attemptLine}</p>
          {overlay.breath.routineName && context !== 'preview' && (
            <span className="mt-2 rounded-full bg-hover px-2.5 py-0.5 text-[12px] font-medium text-fg-2">Rutina «{overlay.breath.routineName}»</span>
          )}
        </motion.div>

        {/* Halo de respiración */}
        <div className="relative my-7 grid h-[min(300px,58vw)] w-[min(300px,58vw)] place-items-center sm:my-9">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r="48" fill="none" strokeWidth="0.6" className="stroke-line-strong" />
            <motion.circle
              cx="50"
              cy="50"
              r="48"
              fill="none"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeDasharray={ring}
              style={{ strokeDashoffset: stage === 'breathing' ? dashOffset : 0 }}
              className="stroke-accent-text opacity-70"
            />
          </svg>
          <motion.div
            aria-hidden
            className="absolute inset-[6%] rounded-full"
            style={{ background: 'radial-gradient(circle, color-mix(in oklab, var(--accent) 34%, transparent) 0%, transparent 68%)' }}
            animate={glowAnimate}
            transition={haloTransition}
          />
          <motion.div
            aria-hidden
            className="absolute inset-[14%] rounded-full shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--accent)_45%,transparent)]"
            style={{ background: 'color-mix(in oklab, var(--accent) 14%, transparent)' }}
            animate={haloAnimate}
            transition={haloTransition}
          />
          <motion.div
            aria-hidden
            className="absolute inset-[32%] rounded-full shadow-[0_10px_40px_-8px_color-mix(in_oklab,var(--accent)_70%,transparent)]"
            style={{ background: 'radial-gradient(circle at 36% 30%, var(--breath-halo), var(--accent) 72%)' }}
            animate={haloAnimate}
            transition={haloTransition}
          />
          <div className="relative grid place-items-center text-accent-fg">
            <AnimatePresence mode="wait" initial={false}>
              {breathing ? (
                <motion.span
                  key="count"
                  className="text-[clamp(30px,8vw,40px)] font-semibold leading-none tabular-nums tracking-[-0.03em]"
                  aria-live="off"
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  {secondsLeft}
                </motion.span>
              ) : stage === 'done' ? (
                <motion.span key="done" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}>
                  <Check size={34} strokeWidth={2.6} />
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <div className="h-6" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.p
              key={breathing ? `phase-${phaseIdx}` : stage}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.35 }}
              className="text-[15px] font-medium text-accent-text"
            >
              {breathing ? PHASE_LABEL[pattern[phaseIdx]?.phase ?? 'in'] : stage === 'done' ? 'Bien elegido' : 'Ahora decides tú'}
            </motion.p>
          </AnimatePresence>
        </div>

        <p className="mt-4 max-w-[30ch] font-display text-[clamp(21px,3.4vw,27px)] font-medium leading-[1.25] tracking-[-0.015em] text-fg text-balance">
          «{overlay.breath.phrase}»
        </p>

        <div className="mt-8 flex min-h-[132px] w-full flex-col items-center">
          <AnimatePresence mode="wait">
            {breathing && (
              <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[13px] text-fg-3">
                Respira con el círculo.<span className="hidden [@media(pointer:fine)]:inline"> Pulsa Esc para volver a lo tuyo.</span>
              </motion.p>
            )}

            {stage === 'decide' && (
              <motion.div
                key="decide"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="flex w-full flex-col items-center gap-3"
              >
                <Button ref={primary} variant="primary" size="xl" className="w-full max-w-[320px]" onClick={finishReturn}>
                  {primaryLabel}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    if (context === 'reminder') finishEnter(minutes)
                    else setStage('enter')
                  }}
                  className="rounded-md px-2 py-1 text-[13px] text-fg-3 underline-offset-4 transition hover:text-fg-2 hover:underline"
                >
                  {secondaryLabel}
                </button>
              </motion.div>
            )}

            {stage === 'enter' && (
              <motion.div
                key="enter"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="w-full max-w-[420px] rounded-[16px] bg-card p-4 text-left shadow-card"
              >
                <p className="text-[13px] font-medium text-fg">¿Cuánto tiempo?</p>
                <Segmented
                  ariaLabel="Minutos para entrar"
                  full
                  className="mt-2"
                  value={minutes}
                  onChange={setMinutes}
                  options={ENTER_MINUTES.map((m) => ({ value: m, label: `${m} min` }))}
                />
                <p className="mt-4 text-[13px] font-medium text-fg">
                  ¿Para qué? <span className="font-normal text-fg-3">(opcional)</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ENTER_REASONS.map((r) => (
                    <Chip key={r} selected={reason === r} onClick={() => setReason(reason === r ? null : r)}>
                      {r}
                    </Chip>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <button type="button" onClick={() => setStage('decide')} className="text-[13px] text-fg-3 transition hover:text-fg-2">
                    Mejor no
                  </button>
                  <Button variant="secondary" onClick={() => finishEnter(minutes)} data-autofocus>
                    Entrar {formatDuration(minutes)}
                  </Button>
                </div>
              </motion.div>
            )}

            {stage === 'done' && (
              <motion.p key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn('text-[14px] text-fg-2')}>
                Vuelve a lo tuyo. Esto seguirá aquí cuando quieras.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}
