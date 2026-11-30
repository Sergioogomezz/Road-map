import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Globe, Lock, LogOut } from 'lucide-react'
import { matchTarget, resolveIntervention } from '../../domain/logic'
import type { DistractionTarget } from '../../domain/types'
import { useMinute, useNow } from '../../hooks/useNow'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { formatCountdown } from '../../lib/time'
import { looksLikeDomain, normalizeDomain } from '../../lib/duration'
import { cn } from '../../lib/cn'
import { TrafficLights } from '../../layout/TrafficLights'
import { Button } from '../../ui/Button'
import { Card, CardHeader } from '../../ui/Card'
import { TargetTile } from '../../ui/TargetTile'
import { openTarget } from '../actions'

/**
 * Simulador: una mini ventana de navegador para «intentar entrar» en una web o
 * app y ver qué haría Aliento. En la app de escritorio esto lo dispara la
 * interceptación real; aquí cuenta igual en tus estadísticas.
 */
export function BreathSimulator({ className }: { className?: string }) {
  const state = useApp((s) => s)
  const minute = useMinute()
  const [url, setUrl] = useState('')
  const [miss, setMiss] = useState<string | null>(null)

  const featured = useMemo(() => {
    const withRule = new Set(state.breathRules.filter((r) => r.enabled).map((r) => r.targetId))
    return [...state.targets].sort((a, b) => Number(withRule.has(b.id)) - Number(withRule.has(a.id))).slice(0, 7)
  }, [state.targets, state.breathRules])

  const submit = () => {
    const value = url.trim()
    if (!value) return
    const target = matchTarget(state.targets, value)
    if (target) {
      setMiss(null)
      setUrl('')
      openTarget(target.id)
    } else {
      setMiss(looksLikeDomain(value) ? normalizeDomain(value) : value)
    }
  }

  return (
    <Card className={cn('flex flex-col p-5 sm:p-6', className)}>
      <CardHeader title="Simulador de respiro" description="Intenta abrir una distracción y mira qué pasa. Cuenta como un intento real." />
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="mt-4 flex items-center gap-2.5 rounded-[12px] bg-bg-sunken p-2 pl-3 shadow-[inset_0_0_0_1px_var(--line)]"
      >
        <span className="hidden sm:block">
          <TrafficLights />
        </span>
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-[8px] bg-card px-3 shadow-button">
          <Globe size={14} className="shrink-0 text-fg-3" aria-hidden />
          <input
            id="simulator-url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setMiss(null)
            }}
            placeholder="youtube.com, instagram.com, Steam…"
            aria-label="Web o app que quieres abrir"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-fg-3"
          />
        </label>
        <Button type="submit" variant="primary" disabled={!url.trim()}>
          Abrir
        </Button>
      </form>

      <AnimatePresence initial={false}>
        {miss && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <p className="flex flex-wrap items-center gap-x-2 pt-3 text-[13px] text-fg-2">
              «{miss}» no está en tu lista: se abriría sin pausa.
              <Button
                variant="link"
                onClick={() => {
                  const t = useApp.getState().addCustomTarget(miss)
                  if (t) useUI.getState().toast({ tone: 'success', title: `Respiro añadido para ${t.name}`, body: 'Pruébalo ahora en el simulador.' })
                  setMiss(null)
                  setUrl(t?.match[0] ?? '')
                }}
              >
                Añadir un respiro
              </Button>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-5 text-[12.5px] font-medium text-fg-3">O prueba con</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {featured.map((t) => (
          <SimChip key={t.id} target={t} status={statusFor(state, t, minute)} />
        ))}
      </div>
      <Allowances />
    </Card>
  )
}

type ChipStatus = { kind: 'breath'; seconds: number } | { kind: 'block' } | { kind: 'inside' } | { kind: 'free' }

function statusFor(state: ReturnType<typeof useApp.getState>, t: DistractionTarget, now: number): ChipStatus {
  const res = resolveIntervention(state, t.id, now)
  if (res.type === 'block') return { kind: 'block' }
  if (res.type === 'breath') return { kind: 'breath', seconds: res.rule.pauseSeconds }
  if (res.type === 'allowed') return { kind: 'inside' }
  return { kind: 'free' }
}

function SimChip({ target, status }: { target: DistractionTarget; status: ChipStatus }) {
  return (
    <button
      type="button"
      onClick={() => openTarget(target.id)}
      className="tap group flex h-9 items-center gap-2 rounded-[10px] bg-hover py-1 pl-1.5 pr-2.5 text-[13px] font-medium text-fg transition hover:bg-press active:scale-[0.98]"
    >
      <TargetTile target={target} size={24} />
      <span>{target.name}</span>
      <span
        className={cn(
          'rounded-full px-1.5 py-px text-[11.5px] font-medium tabular-nums',
          status.kind === 'block' && 'bg-danger-soft text-danger-text',
          status.kind === 'breath' && 'bg-accent-soft text-accent-text',
          status.kind === 'inside' && 'bg-card text-fg-2 shadow-button',
          status.kind === 'free' && 'text-fg-3',
        )}
      >
        {status.kind === 'block' ? (
          <span className="flex items-center gap-1">
            <Lock size={10} strokeWidth={2.6} /> bloqueado
          </span>
        ) : status.kind === 'breath' ? (
          `${status.seconds} s`
        ) : status.kind === 'inside' ? (
          'dentro'
        ) : (
          'sin pausa'
        )}
      </span>
    </button>
  )
}

/** Permisos de «entrar igualmente» en curso, con su cuenta atrás. */
function Allowances() {
  const allowances = useApp((s) => s.allowances)
  const targets = useApp((s) => s.targets)
  const clear = useApp((s) => s.clearAllowance)
  const now = useNow()
  const live = allowances.filter((a) => a.until > now)
  if (live.length === 0) return null
  return (
    <div className="mt-4 space-y-2 border-t border-line pt-4">
      {live.map((a) => {
        const t = targets.find((x) => x.id === a.targetId)
        if (!t) return null
        return (
          <div key={a.targetId} className="flex items-center gap-3 text-[13px]">
            <TargetTile target={t} size={22} />
            <p className="min-w-0 flex-1 text-fg-2">
              Dentro de <span className="font-medium text-fg">{t.name}</span>, te quedan{' '}
              <span className="font-semibold tabular-nums text-fg">{formatCountdown(a.until - now)}</span>
              {a.nextReminderAt && a.nextReminderAt < a.until && (
                <span className="text-fg-3">. Próximo respiro en {formatCountdown(a.nextReminderAt - now)}</span>
              )}
            </p>
            <Button
              size="sm"
              icon={LogOut}
              onClick={() => {
                clear(a.targetId)
                useUI.getState().toast({ tone: 'success', title: `Has salido de ${t.name}`, body: 'Antes de tiempo, y por decisión propia.' })
              }}
            >
              Salir
            </Button>
          </div>
        )
      })}
    </div>
  )
}
