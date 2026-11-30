import { useMemo, useState } from 'react'
import { Download, Lock, RotateCcw, Trash } from 'lucide-react'
import { WEEKDAY_SHORT } from '../../domain/catalog'
import { dailySeries, sumStats, topDistractions } from '../../domain/logic'
import type { AccentName, ThemePref } from '../../domain/types'
import { useLogsByDay, useTargetsById } from '../../hooks/useDerived'
import { useMinute } from '../../hooks/useNow'
import { Page, PageHeader } from '../../layout/PageHeader'
import { bridge } from '../../platform/bridge'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { capitalize, dayKey, DAY, formatDuration, formatLongDate, formatShortDate, formatSince, parseDayKey, weekdayOf } from '../../lib/time'
import { cn } from '../../lib/cn'
import { MOD } from '../../lib/platform'
import { BarChart } from '../../ui/BarChart'
import { Button } from '../../ui/Button'
import { Card, CardHeader, SectionTitle } from '../../ui/Card'
import { TextInput } from '../../ui/Field'
import { Kbd } from '../../ui/Kbd'
import { Segmented } from '../../ui/Segmented'
import { Sparkline } from '../../ui/Sparkline'
import { Switch } from '../../ui/Switch'
import { TargetTile } from '../../ui/TargetTile'
import { requestDisableCommitment } from '../actions'

type Period = 1 | 7 | 30

const PERIOD_TEXT: Record<Period, string> = { 1: 'hoy', 7: 'en los últimos 7 días', 30: 'en los últimos 30 días' }

export function ProfileView() {
  const [period, setPeriod] = useState<Period>(7)
  return (
    <Page>
      <PageHeader title="Perfil" subtitle="Tus números y cómo quieres que funcione Aliento. Todo se guarda solo en este Mac." />
      <ProfileCard />

      <div className="mt-9 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">Estadísticas</h2>
        <Segmented
          ariaLabel="Periodo"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 1, label: 'Hoy' },
            { value: 7, label: '7 días' },
            { value: 30, label: '30 días' },
          ]}
        />
      </div>
      <Stats period={period} />

      <SectionTitle className="mt-9">Preferencias</SectionTitle>
      <Preferences />

      <SectionTitle className="mt-9">Tus datos</SectionTitle>
      <DataCard />
    </Page>
  )
}

function ProfileCard() {
  const profile = useApp((s) => s.profile)
  const setProfile = useApp((s) => s.setProfile)
  const initial = (profile.name.trim()[0] ?? 'A').toUpperCase()
  return (
    <Card className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
      <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-accent text-[22px] font-semibold text-accent-fg">{initial}</span>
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
          className="-ml-1 w-full max-w-[320px] rounded-[6px] bg-transparent px-1 text-[20px] font-semibold tracking-[-0.015em] outline-none transition hover:bg-hover focus:bg-hover"
        />
        <p className="text-[13px] text-fg-2">Usando Aliento desde el {formatSince(profile.since)}</p>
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

  const { current, previous, chartSeries, trend, top } = useMemo(() => {
    const series = dailySeries(byDay, today, period * 2, perAvoided)
    const cur = series.slice(-period)
    const prev = series.slice(0, period)
    const chart = dailySeries(byDay, today, period === 30 ? 30 : 7, perAvoided)
    const trendSeries = dailySeries(byDay, today, period === 30 ? 30 : 14, perAvoided)
    const from = new Date(parseDayKey(today).getTime() - (period - 1) * DAY).getTime()
    return {
      current: sumStats(cur),
      previous: sumStats(prev),
      chartSeries: chart,
      trend: trendSeries.map((d) => d.intention),
      top: topDistractions(logs, from, minute + 60_000, 5),
    }
  }, [byDay, logs, today, period, perAvoided, minute])

  const pct = current.intention === null ? null : Math.round(current.intention * 100)
  const prevPct = previous.intention === null ? null : Math.round(previous.intention * 100)
  const delta = pct !== null && prevPct !== null && period > 1 ? pct - prevPct : null
  const maxTop = Math.max(1, ...top.map((t) => t.count))
  const lastTrend = [...trend].reverse().find((v) => v !== null)

  const chartData = chartSeries.map((d) => ({
    key: d.key,
    label: chartSeries.length > 7 ? (weekdayOf(d.key) === 0 ? formatShortDate(d.key) : '') : WEEKDAY_SHORT[weekdayOf(d.key)],
    fullLabel: capitalize(formatLongDate(d.key)),
    value: d.recoveredMin,
    display: formatDuration(d.recoveredMin),
    highlight: d.key === today,
  }))

  return (
    <div className="mt-3 grid gap-4 lg:grid-cols-12 lg:gap-5">
      <Card className="flex flex-col p-5 sm:p-6 lg:col-span-5">
        <CardHeader title="Índice de intención" description="Veces que elegiste volver a lo tuyo frente a entrar." />
        <div className="mt-4 flex items-end gap-3">
          <p className="text-[52px] font-semibold leading-none tracking-[-0.04em]">{pct === null ? '—' : `${pct} %`}</p>
          {delta !== null && (
            <p className="pb-1.5 text-[13px] text-fg-2">
              <span className="font-semibold text-fg">{delta > 0 ? `+${delta}` : delta}</span> puntos frente a los {period} días anteriores
            </p>
          )}
        </div>
        <p className="mt-2 text-[13px] text-fg-3">
          {current.returned} veces volviste, {current.entered} entraste {PERIOD_TEXT[period]}.
        </p>
        <div className="mt-auto pt-5">
          <p className="mb-1 text-[12px] text-fg-3">Evolución, {period === 30 ? '30' : '14'} días</p>
          <Sparkline
            height={110}
            values={trend}
            endLabel={lastTrend != null ? `${Math.round(lastTrend * 100)} %` : undefined}
            ariaLabel="Evolución diaria del índice de intención"
          />
        </div>
      </Card>

      <Card className="flex flex-col p-5 sm:p-6 lg:col-span-7">
        <CardHeader
          title="Tiempo estimado recuperado"
          description={`${formatDuration(current.recoveredMin)} ${PERIOD_TEXT[period]}, a ${perAvoided} min por distracción evitada.`}
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-[12px] bg-hover px-4 py-3">
            <p className="text-[12.5px] text-fg-3">Hoy</p>
            <p className="text-[24px] font-semibold tracking-[-0.02em]">{formatDuration(chartSeries[chartSeries.length - 1]?.recoveredMin ?? 0)}</p>
          </div>
          <div className="rounded-[12px] bg-hover px-4 py-3">
            <p className="text-[12.5px] text-fg-3">Últimos 7 días</p>
            <p className="text-[24px] font-semibold tracking-[-0.02em]">{formatDuration(sumStats(chartSeries.slice(-7)).recoveredMin)}</p>
          </div>
        </div>
        <div className="mt-auto pt-6">
          <BarChart
            data={chartData}
            height={150}
            step={120}
            caption="Tiempo recuperado por día"
            formatTick={(v) => (v === 0 ? '0' : v % 60 === 0 ? `${v / 60} h` : `${v} min`)}
          />
        </div>
      </Card>

      <Card className="p-5 sm:p-6 lg:col-span-7">
        <CardHeader title="Top distracciones interceptadas" description={`Lo que más intentaste abrir ${PERIOD_TEXT[period]}.`} />
        {top.length === 0 ? (
          <p className="mt-5 rounded-[10px] bg-hover px-4 py-6 text-center text-[13px] text-fg-2">Nada que contar todavía en este periodo.</p>
        ) : (
          <ol className="mt-5 space-y-3">
            {top.map((t, i) => {
              const target = targets.get(t.targetId)
              if (!target) return null
              return (
                <li key={t.targetId} className="grid grid-cols-[20px_28px_minmax(0,120px)_minmax(0,1fr)_auto] items-center gap-3">
                  <span className="text-[12.5px] tabular-nums text-fg-3">{i + 1}</span>
                  <TargetTile target={target} size={28} />
                  <span className="truncate text-[13.5px] font-medium">{target.name}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-track">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${(t.count / maxTop) * 100}%` }} />
                  </span>
                  <span className="text-right text-[13px] font-semibold tabular-nums">{t.count}</span>
                </li>
              )
            })}
          </ol>
        )}
        <p className="mt-4 text-[12.5px] text-fg-3">Cuenta cada intento: respiros al entrar y choques con un bloqueo.</p>
      </Card>

      <Card className="p-5 sm:p-6 lg:col-span-5">
        <CardHeader title="Foco y decisiones" description={`Resumen ${PERIOD_TEXT[period]}.`} />
        <dl className="mt-3 divide-y divide-line">
          {[
            ['Tiempo en foco', formatDuration(current.focusMin)],
            ['Bloqueos completados', String(current.completedBlocks)],
            ['Terminados antes', String(current.cancelledBlocks)],
            ['Respiros superados', String(current.returned)],
            ['Intentos bloqueados', String(current.shieldHits)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between py-2.5">
              <dt className="text-[13.5px] text-fg-2">{label}</dt>
              <dd className="text-[14px] font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  )
}

const ACCENTS: { value: AccentName; label: string; swatch: string }[] = [
  { value: 'slate', label: 'Pizarra', swatch: '#557096' },
  { value: 'sage', label: 'Salvia', swatch: '#577c6b' },
  { value: 'indigo', label: 'Índigo', swatch: '#6466a8' },
]

function Preferences() {
  const prefs = useApp((s) => s.prefs)
  const setPrefs = useApp((s) => s.setPrefs)
  const toast = useUI((s) => s.toast)
  const locked = prefs.commitmentMode

  return (
    <Card className="divide-y divide-line">
      <PrefRow title="Apariencia" description="Oscuro por defecto, para descansar la vista.">
        <Segmented
          ariaLabel="Apariencia"
          value={prefs.theme}
          onChange={(v: ThemePref) => setPrefs({ theme: v })}
          options={[
            { value: 'dark', label: 'Oscuro' },
            { value: 'light', label: 'Claro' },
            { value: 'system', label: 'Sistema' },
          ]}
        />
      </PrefRow>
      <PrefRow title="Color de acento" description="Tonos sobrios para las acciones principales.">
        <div role="radiogroup" aria-label="Color de acento" className="flex gap-2">
          {ACCENTS.map((a) => (
            <button
              key={a.value}
              type="button"
              role="radio"
              aria-checked={prefs.accent === a.value}
              onClick={() => setPrefs({ accent: a.value })}
              className={cn(
                'tap flex h-8 items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[13px] font-medium transition',
                prefs.accent === a.value ? 'bg-press text-fg shadow-[inset_0_0_0_1px_var(--line-strong)]' : 'text-fg-2 hover:bg-hover',
              )}
            >
              <span className="h-6 w-6 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]" style={{ background: a.swatch }} />
              {a.label}
            </button>
          ))}
        </div>
      </PrefRow>
      <PrefRow
        title="Modo compromiso"
        description={`Para cancelar un bloqueo o desactivar una rutina tendrás que esperar ${prefs.cooldownSeconds} s y escribir una frase.`}
        icon={<Lock size={15} className={prefs.commitmentMode ? 'text-danger-text' : 'text-fg-3'} />}
      >
        <Switch
          checked={prefs.commitmentMode}
          label="Modo compromiso"
          onChange={(v) => {
            if (v) {
              setPrefs({ commitmentMode: true })
              toast({ tone: 'focus', title: 'Modo compromiso activado', body: 'Saltarte un bloqueo pedirá una pausa y una frase.' })
            } else requestDisableCommitment()
          }}
        />
      </PrefRow>
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-2 sm:px-6">
        <div>
          <label htmlFor="commit-phrase" className="text-[13px] font-medium">
            Frase de confirmación
          </label>
          <TextInput
            id="commit-phrase"
            className="mt-1.5"
            value={prefs.commitmentPhrase}
            disabled={locked}
            maxLength={80}
            onChange={(e) => setPrefs({ commitmentPhrase: e.target.value })}
          />
        </div>
        <div>
          <p className="text-[13px] font-medium">Pausa de enfriamiento</p>
          <Segmented
            ariaLabel="Pausa de enfriamiento"
            className={cn('mt-1.5', locked && 'pointer-events-none opacity-50')}
            value={prefs.cooldownSeconds}
            onChange={(v) => setPrefs({ cooldownSeconds: v })}
            options={[
              { value: 30, label: '30 s' },
              { value: 60, label: '60 s' },
              { value: 120, label: '2 min' },
            ]}
          />
        </div>
        {locked && (
          <p className="text-[12.5px] text-fg-3 sm:col-span-2">Con el modo compromiso activo, la frase y la pausa no se pueden cambiar. Así no hay atajos.</p>
        )}
      </div>
      <PrefRow title="Tiempo por distracción evitada" description="Base para estimar el tiempo recuperado. Sé generoso o prudente, tú decides.">
        <Segmented
          ariaLabel="Minutos por distracción evitada"
          value={prefs.minutesPerAvoided}
          onChange={(v) => setPrefs({ minutesPerAvoided: v })}
          options={[5, 8, 10, 15].map((m) => ({ value: m, label: `${m} min` }))}
        />
      </PrefRow>
      <PrefRow title="Cuenta atrás en la barra de menú" description="Muestra el tiempo que queda junto al icono mientras dura un bloqueo.">
        <Switch checked={prefs.menuBarCountdown} label="Cuenta atrás en la barra de menú" onChange={(v) => setPrefs({ menuBarCountdown: v })} />
      </PrefRow>
      <div className="px-5 py-4 sm:px-6">
        <p className="text-[14px] font-medium">Atajos de teclado</p>
        <dl className="mt-3 grid gap-x-8 gap-y-2 text-[13px] sm:grid-cols-2">
          {[
            [`${MOD} K`, 'Lanzador rápido'],
            ['↩', 'Repetir tu último bloqueo (en el lanzador)'],
            ['N', 'Nuevo bloqueo'],
            ['1 – 6', 'Cambiar de sección'],
            [`${MOD} ↩`, 'Empezar el bloqueo que estás creando'],
            ['Esc', 'Volver a lo tuyo en un respiro'],
          ].map(([keys, label]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt className="text-fg-2">{label}</dt>
              <dd>
                <Kbd className="px-1.5">{keys}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  )
}

function PrefRow({ title, description, children, icon }: { title: string; description: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-6">
      <div className="min-w-0 max-w-[52ch]">
        <p className="flex items-center gap-1.5 text-[14px] font-medium">
          {icon}
          {title}
        </p>
        <p className="mt-0.5 text-[13px] leading-snug text-fg-2">{description}</p>
      </div>
      {children}
    </div>
  )
}

function DataCard() {
  const askConfirm = useUI((s) => s.askConfirm)
  const toast = useUI((s) => s.toast)
  const resetDemo = useApp((s) => s.resetDemo)
  const clearAll = useApp((s) => s.clearAll)

  const exportData = async () => {
    const s = useApp.getState()
    const data = {
      exportedAt: new Date().toISOString(),
      targets: s.targets,
      breathRules: s.breathRules,
      sessions: s.sessions,
      routines: s.routines,
      challenge: s.challenge,
      logs: s.logs,
      prefs: s.prefs,
      profile: s.profile,
    }
    const json = JSON.stringify(data, null, 2)
    const url = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`
    const result = await bridge.saveFile(`aliento-datos-${dayKey(Date.now())}.json`, url)
    if (result === 'saved' || result === 'downloaded') toast({ tone: 'success', title: 'Datos exportados', body: 'Un archivo JSON con todo tu historial.' })
    else if (result === 'failed') toast({ tone: 'warning', title: 'No se pudo exportar' })
  }

  return (
    <Card className="p-5 sm:p-6">
      <p className="max-w-[64ch] text-[13.5px] leading-relaxed text-fg-2">
        Todo se guarda en local, en este Mac. Aliento no tiene cuentas ni envía nada a ningún servidor. Los datos de ejemplo te dejan probarlo
        todo; cuando quieras, empieza de cero.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button icon={Download} onClick={exportData}>
          Exportar datos (JSON)
        </Button>
        <Button
          icon={RotateCcw}
          onClick={() =>
            askConfirm({
              variant: 'simple',
              title: '¿Restaurar los datos de ejemplo?',
              body: 'Se reemplaza todo lo que hay ahora por el historial de ejemplo. Se mantienen la apariencia y el color.',
              confirmLabel: 'Restaurar',
              cancelLabel: 'Cancelar',
              onConfirm: () => {
                resetDemo()
                toast({ title: 'Datos de ejemplo restaurados' })
              },
            })
          }
        >
          Restaurar datos de ejemplo
        </Button>
        <Button
          variant="danger"
          icon={Trash}
          onClick={() =>
            askConfirm({
              variant: 'simple',
              title: '¿Borrar todo y empezar de cero?',
              body: 'Se eliminan tus respiros, rutinas, bloqueos y estadísticas. El reto empezará hoy.',
              confirmLabel: 'Borrar todo',
              cancelLabel: 'Cancelar',
              onConfirm: () => {
                clearAll()
                toast({ title: 'Empiezas de cero', body: 'Añade tus primeros respiros cuando quieras.' })
              },
            })
          }
        >
          Borrar todo
        </Button>
      </div>
    </Card>
  )
}
