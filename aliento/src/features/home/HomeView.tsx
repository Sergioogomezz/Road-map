import { useMemo } from 'react'
import { ChevronRight, Info } from 'lucide-react'
import { WEEKDAY_SHORT } from '../../domain/catalog'
import { useActiveSession, useChallenge, useSeries, useTargetsById, useTodayStats } from '../../hooks/useDerived'
import { navigate } from '../../hooks/useHashRoute'
import { useMinute } from '../../hooks/useNow'
import { Page, PageHeader } from '../../layout/PageHeader'
import { useApp } from '../../store/app'
import { capitalize, dayKey, formatClock, formatDuration, formatLongDate, greeting, parseDayKey, weekdayOf } from '../../lib/time'
import { cn } from '../../lib/cn'
import { BarChart } from '../../ui/BarChart'
import { Button } from '../../ui/Button'
import { Card, CardHeader } from '../../ui/Card'
import { ProgressRing } from '../../ui/ProgressRing'
import { Sparkline } from '../../ui/Sparkline'
import { describeLog } from '../activity'
import { ActiveBlockCard } from '../blocks/ActiveBlockCard'
import { BlockComposer } from '../blocks/BlockComposer'
import { BreathSimulator } from '../breath/BreathSimulator'
import { TodayTimeline } from '../routines/TodayTimeline'

export function HomeView() {
  const minute = useMinute()
  const name = useApp((s) => s.profile.name)
  const session = useActiveSession()

  return (
    <Page>
      <PageHeader
        title={name ? `${greeting(minute)}, ${name}` : greeting(minute)}
        subtitle={`Es ${formatLongDate(minute)}. Usa tu Mac con intención.`}
      />
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="p-5 sm:p-6 lg:col-span-7">
          {session ? (
            <>
              <CardHeader title="Bloqueo en curso" description="Tu foco, protegido hasta que termine." />
              <div className="mt-6">
                <ActiveBlockCard session={session} />
              </div>
            </>
          ) : (
            <>
              <CardHeader title="Bloqueo rápido" description="Elige cuánto y qué. Empieza en un clic." />
              <div className="mt-5">
                <BlockComposer />
              </div>
            </>
          )}
        </Card>
        <TodayCard className="lg:col-span-5" />
        <BreathSimulator className="lg:col-span-7" />
        <ChallengeMini className="lg:col-span-5" />
        <RoutinesToday className="lg:col-span-12" />
        <ActivityFeed className="lg:col-span-7" />
        <WeekCard className="lg:col-span-5" />
      </div>
    </Page>
  )
}

function TodayCard({ className }: { className?: string }) {
  const today = useTodayStats()
  const week = useSeries(7)
  const perAvoided = useApp((s) => s.prefs.minutesPerAvoided)
  const decisions = today.returned + today.entered
  const pct = today.intention === null ? null : Math.round(today.intention * 100)
  return (
    <Card className={cn('flex flex-col p-5 sm:p-6', className)}>
      <CardHeader title="Hoy" description="Tus decisiones de hoy, sin juicios." />
      <div className="mt-5 flex items-center gap-4">
        <ProgressRing value={today.intention ?? 0} size={92} stroke={8} label={pct === null ? 'Sin decisiones todavía' : `Intención ${pct} %`}>
          <span className="text-[24px] font-semibold tracking-[-0.02em]">{pct === null ? '—' : `${pct}%`}</span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">Índice de intención</p>
          <p className="mt-0.5 text-[13px] leading-snug text-fg-2">
            {decisions === 0
              ? 'Aún no has tenido que decidir nada hoy.'
              : `Volviste a lo tuyo ${today.returned} de ${decisions} ${decisions === 1 ? 'vez' : 'veces'}.`}
          </p>
        </div>
      </div>
      <dl className="mt-5 divide-y divide-line border-t border-line">
        <StatRow label="Respiros superados" value={String(today.returned)} />
        <StatRow
          label="Tiempo recuperado"
          value={formatDuration(today.recoveredMin)}
          info={`Estimación: ${perAvoided} min por cada distracción evitada. Puedes cambiarlo en Perfil.`}
        />
        <StatRow label="Intentos bloqueados" value={String(today.shieldHits)} />
        <StatRow label="Tiempo en foco" value={formatDuration(today.focusMin)} />
      </dl>
      <div className="mt-auto pt-4">
        <p className="mb-1 text-[12px] text-fg-3">Intención, últimos 7 días</p>
        <Sparkline
          values={week.map((d) => d.intention)}
          height={52}
          endLabel={pct === null ? undefined : `${pct} %`}
          ariaLabel="Índice de intención de los últimos 7 días"
        />
      </div>
    </Card>
  )
}

function StatRow({ label, value, info }: { label: string; value: string; info?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-[13.5px] text-fg-2">
        {label}
        {info && (
          <span title={info} aria-label={info} className="text-fg-3">
            <Info size={13} />
          </span>
        )}
      </dt>
      <dd className="text-[14px] font-semibold text-fg">{value}</dd>
    </div>
  )
}

function ChallengeMini({ className }: { className?: string }) {
  const c = useChallenge()
  const goal = useApp((s) => s.challenge.goal)
  const breathsLeft = Math.max(0, goal.breaths - c.today.breaths)
  const focusLeft = Math.max(0, goal.focusMinutes - c.today.focusMin)
  return (
    <Card className={cn('flex flex-col p-5 sm:p-6', className)}>
      <CardHeader
        title="Reto 21 días"
        description={c.finished ? 'Reto terminado' : c.dayNumber >= 1 ? `Día ${c.dayNumber} de 21` : 'Empieza pronto'}
        actions={
          <Button variant="link" iconRight={ChevronRight} onClick={() => navigate('reto')}>
            Ver reto
          </Button>
        }
      />
      <div className="mt-5 grid grid-cols-7 gap-1.5" role="img" aria-label={`${c.completed} de 21 días completados`}>
        {c.days.map((d) => (
          <span
            key={d.key}
            className={cn(
              'aspect-square rounded-[6px]',
              d.status === 'done' && 'bg-accent',
              d.status === 'today' && 'soft-pulse bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--accent)]',
              d.status === 'missed' && 'bg-hover shadow-[inset_0_0_0_1px_var(--line-strong)]',
              d.status === 'pending' && 'bg-hover',
            )}
          />
        ))}
      </div>
      <div className="mt-auto pt-5">
        <p className="text-[13.5px] text-fg">
          {c.today.met
            ? 'Hoy ya está hecho. Mañana, uno más.'
            : c.today.inChallenge
              ? `Para cumplir hoy: ${breathsLeft} ${breathsLeft === 1 ? 'respiro superado' : 'respiros superados'} más, o ${focusLeft} min de foco.`
              : 'Empieza el reto cuando quieras desde su sección.'}
        </p>
        <p className="mt-1 text-[13px] text-fg-2">
          Racha actual: <span className="font-semibold text-fg">{c.streak} {c.streak === 1 ? 'día' : 'días'}</span>
        </p>
      </div>
    </Card>
  )
}

function RoutinesToday({ className }: { className?: string }) {
  const routines = useApp((s) => s.routines)
  const minute = useMinute()
  return (
    <Card className={cn('p-5 sm:p-6', className)}>
      <CardHeader
        title="Rutinas de hoy"
        description={`${capitalize(formatLongDate(minute).split(',')[0])}: lo que se activa solo.`}
        actions={
          <Button variant="link" iconRight={ChevronRight} onClick={() => navigate('rutinas')}>
            Gestionar
          </Button>
        }
      />
      <div className="mt-5">
        <TodayTimeline routines={routines} />
      </div>
    </Card>
  )
}

function ActivityFeed({ className }: { className?: string }) {
  const logs = useApp((s) => s.logs)
  const sessions = useApp((s) => s.sessions)
  const routines = useApp((s) => s.routines)
  const targets = useTargetsById()
  const minute = useMinute()
  const key = dayKey(minute)
  const items = useMemo(() => {
    const lookups = {
      targets,
      sessions: new Map(sessions.map((s) => [s.id, s])),
      routines: new Map(routines.map((r) => [r.id, r])),
    }
    return logs
      .filter((l) => dayKey(l.at) === key && l.kind !== 'block_started')
      .slice(-7)
      .reverse()
      .map((l) => ({ log: l, line: describeLog(l, lookups) }))
  }, [logs, sessions, routines, targets, key])

  return (
    <Card className={cn('p-5 sm:p-6', className)}>
      <CardHeader title="Actividad de hoy" description="Cada decisión cuenta, también las de entrar." />
      {items.length === 0 ? (
        <p className="mt-5 rounded-[10px] bg-hover px-4 py-6 text-center text-[13px] text-fg-2">
          Aún no hay actividad hoy. Cuando aparezca un respiro, lo verás aquí.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {items.map(({ log, line }) => {
            const Icon = line.icon
            return (
              <li key={log.id} className="flex items-center gap-3 py-2.5">
                <span
                  className={cn(
                    'grid h-8 w-8 shrink-0 place-items-center rounded-[9px]',
                    line.tone === 'good' && 'bg-accent-soft text-accent-text',
                    line.tone === 'focus' && 'bg-accent-soft text-accent-text',
                    line.tone === 'neutral' && 'bg-hover text-fg-2',
                    line.tone === 'muted' && 'bg-hover text-fg-3',
                  )}
                >
                  <Icon size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] text-fg">{line.title}</p>
                  {line.detail && <p className="truncate text-[12.5px] text-fg-3">{line.detail}</p>}
                </div>
                <span className="shrink-0 text-[12px] tabular-nums text-fg-3">{formatClock(log.at)}</span>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

function WeekCard({ className }: { className?: string }) {
  const series = useSeries(7)
  const total = series.reduce((s, d) => s + d.recoveredMin, 0)
  const today = series[series.length - 1]?.key
  const data = series.map((d) => ({
    key: d.key,
    label: WEEKDAY_SHORT[weekdayOf(d.key)],
    fullLabel: capitalize(formatLongDate(parseDayKey(d.key))),
    value: d.recoveredMin,
    display: formatDuration(d.recoveredMin),
    highlight: d.key === today,
  }))
  return (
    <Card className={cn('flex flex-col p-5 sm:p-6', className)}>
      <CardHeader title="Tiempo recuperado esta semana" description={`${formatDuration(total)} en 7 días (estimación)`} />
      <div className="mt-auto pt-6">
        <BarChart
          data={data}
          height={140}
          step={120}
          caption="Tiempo recuperado en los últimos 7 días"
          formatTick={(v) => (v === 0 ? '0' : v % 60 === 0 ? `${v / 60} h` : `${v} min`)}
        />
      </div>
    </Card>
  )
}
