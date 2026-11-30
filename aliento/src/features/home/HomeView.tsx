import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { PRODUCTIVITY_LABEL } from '../../domain/catalog'
import { nextRoutineStart } from '../../domain/logic'
import type { DayKey, Productivity } from '../../domain/types'
import { useActiveRoutines, useChallenge, useCurrentBlock, useDayUsage, useTargetsById, useTodayStats } from '../../hooks/useDerived'
import { navigate } from '../../hooks/useHashRoute'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useMinute, useNow } from '../../hooks/useNow'
import { Screen } from '../../layout/Screen'
import { useApp } from '../../store/app'
import { addDays, dayKey, diffDays, formatClock, formatDdMmYy, formatHm, formatMenuBarDate, parseDayKey } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Card, StatLabel } from '../../ui/Card'
import { HourlyChart } from '../../ui/HourlyChart'
import { Laurel } from '../../ui/Laurel'
import { ProductivityRing } from '../../ui/ProductivityRing'
import { ProgressBar } from '../../ui/ProgressBar'
import { TargetTile } from '../../ui/TargetTile'
import { openTarget } from '../actions'

export function HomeView() {
  const minute = useMinute()
  const today = dayKey(minute)
  const since = useApp((s) => s.profile.since)
  const [day, setDay] = useState<DayKey>(today)
  const key = day > today ? today : day
  const data = useDayUsage(key)
  const offset = diffDays(key, today)
  const earliest = since < addDays(today, -60) ? addDays(today, -60) : since
  const dayLabel = offset === 0 ? 'hoy' : offset === 1 ? 'ayer' : formatMenuBarDate(parseDayKey(key))
  const narrow = useMediaQuery('(max-width: 639px)')

  return (
    <Screen>
      <div className="flex items-center justify-between">
        <DayArrow dir="prev" disabled={key <= earliest} onClick={() => setDay(addDays(key, -1))} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.h1
            key={key}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="text-[30px] font-bold tracking-[-0.01em] text-fg"
          >
            {dayLabel}
          </motion.h1>
        </AnimatePresence>
        <DayArrow dir="next" disabled={offset === 0} onClick={() => setDay(addDays(key, 1))} />
      </div>

      {/* Anillo + cifras principales */}
      <section className="mx-auto mt-4 flex max-w-[760px] items-center justify-between gap-4 sm:mt-6 sm:gap-8">
        <ProductivityRing
          productive={data.breakdown.productive}
          neutral={data.breakdown.neutral}
          unproductive={data.breakdown.unproductive}
          size={narrow ? 168 : 268}
          stroke={narrow ? 15 : 22}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-7 sm:max-w-[300px] sm:gap-10">
          <div>
            <StatLabel className="text-[15px] sm:text-[20px]">Tiempo improductivo</StatLabel>
            <p className="mt-1 whitespace-nowrap text-[clamp(30px,8vw,56px)] font-bold leading-none tracking-[-0.02em]">{formatHm(data.breakdown.unproductive)}</p>
          </div>
          <div>
            <StatLabel className="text-[14px] sm:text-[17px]">Tiempo total</StatLabel>
            <p className="mt-1 whitespace-nowrap text-[22px] font-bold leading-none tracking-[-0.01em] sm:text-[30px]">{formatHm(data.breakdown.total)}</p>
          </div>
        </div>
      </section>

      {/* Tarjetas */}
      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <Card className="flex min-h-[200px] flex-col justify-between p-5 sm:min-h-[220px] sm:p-6">
          <div>
            <StatLabel className="max-sm:text-[15px]">Sin distracciones</StatLabel>
            <p className="mt-2 whitespace-nowrap text-[clamp(24px,6.4vw,40px)] font-bold leading-none tracking-[-0.02em]">{formatHm(data.free.minutes)}</p>
          </div>
          <p className="text-[17px] font-semibold text-fg-2">{Math.round(data.free.pct * 100)}% del día</p>
        </Card>
        <ActiveRoutineCard />
        <Card className="flex min-h-[200px] flex-col justify-between p-5 sm:min-h-[220px] sm:p-6">
          <div>
            <StatLabel className="max-sm:text-[15px]">{offset === 0 ? 'Mejor detox de hoy' : 'Mejor detox del día'}</StatLabel>
            <p className="mt-2 whitespace-nowrap text-[clamp(24px,6.4vw,40px)] font-bold leading-none tracking-[-0.02em]">{formatHm(data.detox)}</p>
          </div>
          {data.record && (
            <div className="flex items-center justify-center gap-1 text-gold" title="Tu mejor detox de los últimos 60 días">
              <Laurel side="left" size={46} />
              <div className="text-center">
                <p className="text-[13px] text-fg-2">{formatDdMmYy(data.record.key)}</p>
                <p className="text-[20px] font-bold leading-tight">{formatHm(data.record.minutes)}</p>
              </div>
              <Laurel side="right" size={46} />
            </div>
          )}
        </Card>
        <Card className="flex min-h-[200px] flex-col justify-between p-5 sm:min-h-[220px] sm:p-6">
          <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-fg-3 sm:flex">
            <Legend className="bg-good" label="productivo" />
            <Legend className="bg-neutral-data" label="neutral" />
            <Legend className="bg-bad" label="improductivo" />
          </div>
          <HourlyChart buckets={data.hourly} height={128} className="mt-3" />
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 lg:mt-5 lg:gap-5">
        <BreathsCard />
        <ChallengeCard />
      </div>

      <AppList dayKeyValue={key} />
    </Screen>
  )
}

function DayArrow({ dir, disabled, onClick }: { dir: 'prev' | 'next'; disabled: boolean; onClick: () => void }) {
  const Icon = dir === 'prev' ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 'prev' ? 'Día anterior' : 'Día siguiente'}
      className="tap grid h-11 w-11 place-items-center rounded-full text-fg transition hover:bg-hover disabled:text-fg-3 disabled:hover:bg-transparent"
    >
      <Icon size={30} strokeWidth={2} />
    </button>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-2 w-2 rounded-full', className)} />
      {label}
    </span>
  )
}

function ActiveRoutineCard() {
  const block = useCurrentBlock()
  const routines = useActiveRoutines()
  const all = useApp((s) => s.routines)
  const now = useNow()
  const breathRoutine = routines.find((r) => r.mode === 'breath')
  const next = nextRoutineStart(all, now)

  // Bloqueo o rutina de bloqueo en curso; si no, una rutina de respiro; si no, la próxima.
  const current = block
    ? { emoji: block.emoji, name: block.label, startedAt: block.startedAt, endsAt: block.endsAt, title: block.kind === 'session' ? 'Bloqueo activo' : 'Rutina activa' }
    : null

  return (
    <Card className="flex min-h-[200px] flex-col justify-between p-5 sm:min-h-[220px] sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-2">
          <StatLabel className="max-sm:text-[15px]">{current?.title ?? 'Rutina activa'}</StatLabel>
          <CalendarDays size={26} strokeWidth={1.8} className="shrink-0 text-good" aria-hidden />
        </div>
        {current ? (
          <p className="mt-2 flex items-center gap-2 text-[20px] font-bold leading-tight">
            <span aria-hidden>{current.emoji}</span>
            <span className="truncate">{current.name}</span>
          </p>
        ) : breathRoutine ? (
          <p className="mt-2 flex items-center gap-2 text-[20px] font-bold leading-tight">
            <span aria-hidden>{breathRoutine.emoji}</span>
            <span className="truncate">{breathRoutine.name}</span>
          </p>
        ) : (
          <p className="mt-2 text-[17px] font-semibold leading-snug text-fg-2">Ninguna ahora</p>
        )}
      </div>
      {current ? (
        <div>
          <ProgressBar value={(now - current.startedAt) / (current.endsAt - current.startedAt)} label="Progreso de la rutina" />
          <p className="mt-3 text-[15px] text-fg-2">Restante</p>
          <p className="text-[20px] font-bold leading-tight">{formatHm((current.endsAt - now) / 60_000)}</p>
        </div>
      ) : breathRoutine ? (
        <div>
          <p className="text-[15px] text-fg-2">Con respiros, sin bloqueo</p>
          <button type="button" onClick={() => navigate('rutina')} className="text-[15px] font-semibold text-good hover:underline">
            Ver rutinas
          </button>
        </div>
      ) : next ? (
        <div>
          <p className="text-[15px] text-fg-2">Próxima</p>
          <p className="truncate text-[18px] font-bold leading-tight">
            {next.routine.emoji} {next.routine.name}
          </p>
          <p className="text-[15px] font-semibold text-fg-2">a las {formatClock(next.at)}</p>
        </div>
      ) : (
        <button type="button" onClick={() => navigate('rutina')} className="text-left text-[15px] font-semibold text-good hover:underline">
          Crear una rutina
        </button>
      )}
    </Card>
  )
}

function BreathsCard() {
  const today = useTodayStats()
  const pct = today.intention === null ? null : Math.round(today.intention * 100)
  return (
    <button type="button" onClick={() => navigate('respiros')} className="text-left">
      <Card className="flex h-full min-h-[170px] flex-col justify-between p-5 transition hover:brightness-110 sm:p-6">
        <div>
          <StatLabel>Respiros de hoy</StatLabel>
          <p className="mt-2 text-[clamp(28px,3.4vw,40px)] font-bold leading-none tracking-[-0.02em]">
            {today.returned} <span className="text-[18px] font-semibold text-fg-2">{today.returned === 1 ? 'superado' : 'superados'}</span>
          </p>
        </div>
        <div>
          <div className="flex items-baseline justify-between text-[15px]">
            <span className="text-fg-2">Intención</span>
            <span className="font-bold">{pct === null ? '—' : `${pct}%`}</span>
          </div>
          <ProgressBar value={today.intention ?? 0} className="mt-2" label="Índice de intención de hoy" />
        </div>
      </Card>
    </button>
  )
}

function ChallengeCard() {
  const c = useChallenge()
  const length = useApp((s) => s.challenge.lengthDays)
  return (
    <button type="button" onClick={() => navigate('reto')} className="text-left">
      <Card className="flex h-full min-h-[170px] flex-col justify-between p-5 transition hover:brightness-110 sm:p-6">
        <div>
          <StatLabel>Reto {length} días</StatLabel>
          <p className="mt-2 text-[clamp(28px,3.4vw,40px)] font-bold leading-none tracking-[-0.02em]">
            {c.finished ? 'Terminado' : `Día ${Math.max(1, c.dayNumber)}`}
          </p>
        </div>
        <div>
          <div className="flex items-center justify-between gap-2 text-[15px]">
            <span className="flex items-center gap-1 text-gold">
              <Laurel side="left" size={22} />
              <span className="font-bold">{c.streak}</span>
              <Laurel side="right" size={22} />
              <span className="ml-1 text-fg-2">seguidos</span>
            </span>
            <span className="font-bold tabular-nums">
              {c.completed}/{length}
            </span>
          </div>
          <ProgressBar value={c.completed / length} className="mt-2" label="Días completados del reto" />
        </div>
      </Card>
    </button>
  )
}

const PRODUCTIVITY_TEXT: Record<Productivity, string> = {
  productive: 'text-good',
  neutral: 'text-fg-2',
  unproductive: 'text-bad-text',
}

function AppList({ dayKeyValue }: { dayKeyValue: DayKey }) {
  const data = useDayUsage(dayKeyValue)
  const targets = useTargetsById()
  const setProductivity = useApp((s) => s.setProductivity)
  const rows = useMemo(() => data.byTarget.filter((r) => r.minutes >= 1 && targets.has(r.targetId)).slice(0, 12), [data.byTarget, targets])

  return (
    <Card className="mt-4 p-3 sm:p-4 lg:mt-5">
      {rows.length === 0 ? (
        <p className="px-4 py-10 text-center text-[16px] text-fg-2">Aún no hay uso registrado este día.</p>
      ) : (
        <ul className="grid gap-x-6 lg:grid-cols-2">
          {rows.map((r) => {
            const t = targets.get(r.targetId)!
            return (
              <li key={r.targetId}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openTarget(t.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openTarget(t.id)
                    }
                  }}
                  title={`Simula que abres ${t.name}`}
                  className="group flex items-center gap-4 rounded-[20px] px-3 py-3 transition hover:bg-hover"
                >
                  <TargetTile target={t} size={52} showKind />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[19px] font-semibold leading-tight text-fg">{t.name}</p>
                    <label className="relative mt-0.5 inline-flex items-center" onClick={(e) => e.stopPropagation()}>
                      <span className="sr-only">Cómo cuenta {t.name}</span>
                      <select
                        value={t.productivity}
                        onChange={(e) => setProductivity(t.id, e.target.value as Productivity)}
                        onKeyDown={(e) => e.stopPropagation()}
                        className={cn('cursor-default appearance-none bg-transparent pr-5 text-[15px] font-semibold outline-none', PRODUCTIVITY_TEXT[t.productivity])}
                      >
                        {(Object.keys(PRODUCTIVITY_LABEL) as Productivity[]).map((p) => (
                          <option key={p} value={p} className="bg-elevated text-fg">
                            {PRODUCTIVITY_LABEL[p]}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={15} strokeWidth={2.6} className={cn('pointer-events-none absolute right-0', PRODUCTIVITY_TEXT[t.productivity])} />
                    </label>
                  </div>
                  <span className="shrink-0 text-[19px] font-bold tabular-nums">{formatHm(r.minutes).replace(' min', 'm').replace('min', 'm')}</span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className="px-3 pb-1 pt-2 text-[13px] text-fg-3">Pulsa una app para simular que la abres: verás su respiro o su bloqueo.</p>
    </Card>
  )
}
