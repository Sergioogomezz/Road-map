import { useMemo, useState } from 'react'
import { CircleCheck, LockOpen } from 'lucide-react'
import { WEEKDAY_SHORT } from '../../domain/catalog'
import { dailySeries, sumStats, topDistractions } from '../../domain/logic'
import { useLogsByDay, useTargetsById } from '../../hooks/useDerived'
import { useMinute } from '../../hooks/useNow'
import { Screen } from '../../layout/Screen'
import { useApp } from '../../store/app'
import { capitalize, DAY, dayKey, formatHm, formatLongDate, formatRelative, formatShortDate, formatSince, parseDayKey, weekdayOf } from '../../lib/time'
import { cn } from '../../lib/cn'
import { BarChart } from '../../ui/BarChart'
import { Card, SectionTitle, StatLabel } from '../../ui/Card'
import { Segmented } from '../../ui/Segmented'
import { Sparkline } from '../../ui/Sparkline'
import { TargetTile } from '../../ui/TargetTile'

type Period = 1 | 7 | 30

const PERIOD_TEXT: Record<Period, string> = { 1: 'hoy', 7: 'en los últimos 7 días', 30: 'en los últimos 30 días' }

export function ProfileView() {
  const [period, setPeriod] = useState<Period>(7)
  return (
    <Screen>
      <ProfileCard />
      <SectionTitle
        className="mt-10"
        actions={
          <Segmented
            ariaLabel="Periodo"
            size="sm"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 1, label: 'Hoy' },
              { value: 7, label: '7 días' },
              { value: 30, label: '30 días' },
            ]}
          />
        }
      >
        Estadísticas
      </SectionTitle>
      <Stats period={period} />
      <SectionTitle className="mt-10">Bloqueos recientes</SectionTitle>
      <History />
    </Screen>
  )
}

function ProfileCard() {
  const profile = useApp((s) => s.profile)
  const setProfile = useApp((s) => s.setProfile)
  const initial = (profile.name.trim()[0] ?? 'A').toUpperCase()
  return (
    <Card className="flex items-center gap-5 p-6">
      <span className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-good text-[34px] font-bold text-[#0b0b0c]">{initial}</span>
      <div className="min-w-0 flex-1">
        <label htmlFor="profile-name" className="sr-only">
          Tu nombre
        </label>
        <input
          id="profile-name"
          value={profile.name}
          maxLength={30}
          placeholder="Tu nombre"
          onChange={(e) => setProfile({ name: e.target.value })}
          className="-ml-1.5 w-full max-w-[360px] rounded-[10px] bg-transparent px-1.5 text-[28px] font-bold outline-none transition hover:bg-hover focus:bg-hover"
        />
        <p className="text-[16px] text-fg-2">Usando aliento desde el {formatSince(profile.since)}</p>
      </div>
    </Card>
  )
}

function Stats({ period }: { period: Period }) {
  const byDay = useLogsByDay()
  const logs = useApp((s) => s.logs)
  const perAvoided = useApp((s) => s.prefs.minutesPerAvoided)
  const targets = useTargetsById()
  const minute = useMinute()
  const today = dayKey(minute)

  const { current, previous, chart, trend, top } = useMemo(() => {
    const series = dailySeries(byDay, today, period * 2, perAvoided)
    const from = parseDayKey(today).getTime() - (period - 1) * DAY
    return {
      current: sumStats(series.slice(-period)),
      previous: sumStats(series.slice(0, period)),
      chart: dailySeries(byDay, today, period === 30 ? 30 : 7, perAvoided),
      trend: dailySeries(byDay, today, period === 30 ? 30 : 14, perAvoided).map((d) => d.intention),
      top: topDistractions(logs, from, minute + 60_000, 5),
    }
  }, [byDay, logs, today, period, perAvoided, minute])

  const pct = current.intention === null ? null : Math.round(current.intention * 100)
  const prevPct = previous.intention === null ? null : Math.round(previous.intention * 100)
  const delta = pct !== null && prevPct !== null && period > 1 ? pct - prevPct : null
  const maxTop = Math.max(1, ...top.map((t) => t.count))
  const lastTrend = [...trend].reverse().find((v) => v !== null)

  const chartData = chart.map((d) => ({
    key: d.key,
    label: chart.length > 7 ? (weekdayOf(d.key) === 0 ? formatShortDate(d.key) : '') : WEEKDAY_SHORT[weekdayOf(d.key)],
    fullLabel: capitalize(formatLongDate(d.key)),
    value: d.recoveredMin,
    display: formatHm(d.recoveredMin),
    highlight: d.key === today,
  }))

  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
      <Card className="flex flex-col p-6 lg:col-span-5">
        <StatLabel>Índice de intención</StatLabel>
        <div className="mt-2 flex flex-wrap items-end gap-x-3">
          <p className={cn('text-[56px] font-bold leading-none tracking-[-0.03em]', pct === null ? 'text-fg-3' : pct >= 50 ? 'text-good' : 'text-bad')}>
            {pct === null ? '—' : `${pct}%`}
          </p>
          {delta !== null && (
            <p className="pb-1.5 text-[15px] text-fg-2">
              <span className="font-bold text-fg">{delta > 0 ? `+${delta}` : delta}</span> puntos frente a los {period} días anteriores
            </p>
          )}
        </div>
        <p className="mt-2 text-[15px] text-fg-2">
          Volviste a lo tuyo {current.returned} veces y entraste {current.entered} {PERIOD_TEXT[period]}.
        </p>
        <div className="mt-auto pt-6">
          <p className="mb-1 text-[13px] text-fg-3">Evolución, {period === 30 ? '30' : '14'} días</p>
          <Sparkline values={trend} height={100} endLabel={lastTrend != null ? `${Math.round(lastTrend * 100)} %` : undefined} ariaLabel="Evolución diaria del índice de intención" />
        </div>
      </Card>

      <Card className="flex flex-col p-6 lg:col-span-7">
        <StatLabel>Tiempo estimado recuperado</StatLabel>
        <p className="mt-2 text-[44px] font-bold leading-none tracking-[-0.02em]">{formatHm(current.recoveredMin)}</p>
        <p className="mt-2 text-[15px] text-fg-2">
          {PERIOD_TEXT[period].charAt(0).toUpperCase() + PERIOD_TEXT[period].slice(1)}, a {perAvoided} min por distracción evitada.
        </p>
        <div className="mt-auto pt-6">
          <BarChart data={chartData} height={150} step={120} caption="Tiempo recuperado por día" formatTick={(v) => (v === 0 ? '0' : v % 60 === 0 ? `${v / 60} h` : `${v} min`)} />
        </div>
      </Card>

      <Card className="p-6 lg:col-span-7">
        <StatLabel>Top distracciones interceptadas</StatLabel>
        {top.length === 0 ? (
          <p className="mt-5 rounded-[16px] bg-field px-4 py-6 text-center text-[15px] text-fg-2">Nada que contar en este periodo.</p>
        ) : (
          <ol className="mt-5 space-y-3.5">
            {top.map((t, i) => {
              const target = targets.get(t.targetId)
              if (!target) return null
              return (
                <li key={t.targetId} className="grid grid-cols-[18px_40px_minmax(0,130px)_minmax(0,1fr)_auto] items-center gap-3">
                  <span className="text-[14px] tabular-nums text-fg-3">{i + 1}</span>
                  <TargetTile target={target} size={40} />
                  <span className="truncate text-[17px] font-semibold">{target.name}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-track">
                    <span className="block h-full rounded-full bg-bad" style={{ width: `${(t.count / maxTop) * 100}%` }} />
                  </span>
                  <span className="text-right text-[17px] font-bold tabular-nums">{t.count}</span>
                </li>
              )
            })}
          </ol>
        )}
        <p className="mt-4 text-[13px] text-fg-3">Cada intento cuenta: respiros al entrar y choques con un bloqueo.</p>
      </Card>

      <Card className="p-6 lg:col-span-5">
        <StatLabel>Foco y decisiones</StatLabel>
        <dl className="mt-3 divide-y divide-line">
          {[
            ['Tiempo en foco', formatHm(current.focusMin)],
            ['Bloqueos completados', String(current.completedBlocks)],
            ['Terminados antes', String(current.cancelledBlocks)],
            ['Respiros superados', String(current.returned)],
            ['Intentos bloqueados', String(current.shieldHits)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between py-3">
              <dt className="text-[16px] text-fg-2">{label}</dt>
              <dd className="text-[18px] font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}

function History() {
  const sessions = useApp((s) => s.sessions)
  const minute = useMinute()
  const past = useMemo(() => sessions.filter((s) => s.status !== 'active').slice(0, 8), [sessions])
  if (past.length === 0) {
    return <Card className="px-6 py-8 text-center text-[16px] text-fg-2">Tus bloqueos terminados aparecerán aquí.</Card>
  }
  return (
    <Card className="p-2 sm:p-3">
      <ul>
        {past.map((s) => {
          const done = s.status === 'completed'
          const minutes = Math.round(((s.endedAt ?? s.endsAt) - s.startedAt) / 60_000)
          return (
            <li key={s.id} className="flex items-center gap-4 rounded-[18px] px-3 py-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-field text-[24px]">{s.emoji}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17px] font-semibold">{s.label}</p>
                <p className="flex items-center gap-1.5 text-[14px] text-fg-2">
                  {done ? <CircleCheck size={15} className="text-good" /> : <LockOpen size={14} className="text-fg-3" />}
                  {done ? `${formatHm(s.durationMin)} completos` : `Terminado a los ${formatHm(minutes)} de ${formatHm(s.durationMin)}`}
                </p>
              </div>
              <span className="shrink-0 text-right text-[14px] text-fg-3">{formatRelative(s.endedAt ?? s.startedAt, minute)}</span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
