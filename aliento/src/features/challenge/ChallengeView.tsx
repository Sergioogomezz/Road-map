import { Check, Flag, Mountain, Share2, Sprout, Trees, Wind, Timer, type LucideIcon } from 'lucide-react'
import { MILESTONES } from '../../domain/catalog'
import type { ChallengeDay } from '../../domain/logic'
import { useChallenge } from '../../hooks/useDerived'
import { navigate } from '../../hooks/useHashRoute'
import { Page, PageHeader } from '../../layout/PageHeader'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { capitalize, formatDuration, formatLongDate, formatShortDate } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Card, CardHeader, SectionTitle } from '../../ui/Card'
import { ProgressRing } from '../../ui/ProgressRing'

const MILESTONE_ICON: LucideIcon[] = [Sprout, Flag, Trees, Mountain]

export function ChallengeView() {
  const c = useChallenge()
  const goal = useApp((s) => s.challenge.goal)
  const setShare = useUI((s) => s.setShare)

  return (
    <Page>
      <PageHeader
        title="Reto 21 días"
        subtitle={`Veintiún días seguidos usando tu Mac con intención. Un día cuenta si superas ${goal.breaths} respiros o completas ${goal.focusMinutes} min de foco.`}
        actions={
          <Button variant="primary" size="lg" icon={Share2} onClick={() => setShare(true)}>
            Compartir mi progreso
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <Hero className="lg:col-span-7" />
        <TodayGoal className="lg:col-span-5" />
      </div>

      <SectionTitle className="mt-9">Tus 21 días</SectionTitle>
      <Card className="p-4 sm:p-6">
        <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {c.days.map((d) => (
            <DayTile key={d.key} day={d} />
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-fg-3">
          <Legend className="bg-accent" label="Completado" />
          <Legend className="bg-accent-soft shadow-[inset_0_0_0_1.5px_var(--accent)]" label="Hoy" />
          <Legend className="bg-hover shadow-[inset_0_0_0_1px_var(--line-strong)]" label="Sin completar" />
          <Legend className="bg-hover" label="Por llegar" />
        </div>
      </Card>

      <SectionTitle className="mt-9">Hitos</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {MILESTONES.map((m, i) => {
          const reached = c.completed >= m.day
          const Icon = MILESTONE_ICON[i]
          const next = !reached && MILESTONES.slice(0, i).every((x) => c.completed >= x.day)
          return (
            <Card key={m.day} className={cn('p-5', !reached && !next && 'opacity-70')}>
              <div className="flex items-center justify-between">
                <span className={cn('grid h-10 w-10 place-items-center rounded-full', reached ? 'bg-accent text-accent-fg' : 'bg-hover text-fg-3')}>
                  {reached ? <Check size={18} strokeWidth={2.6} /> : <Icon size={18} />}
                </span>
                <span className="text-[12.5px] font-medium text-fg-3">Día {m.day}</span>
              </div>
              <p className="mt-4 text-[15px] font-semibold">{m.title}</p>
              <p className="mt-1 text-[13px] leading-snug text-fg-2">{m.text}</p>
              <p className={cn('mt-3 text-[12.5px] font-medium', reached ? 'text-accent-text' : 'text-fg-3')}>
                {reached ? 'Conseguido' : next ? `Te faltan ${m.day - c.completed} ${m.day - c.completed === 1 ? 'día' : 'días'}` : 'Más adelante'}
              </p>
            </Card>
          )
        })}
      </div>

      <SectionTitle className="mt-9">Desde que empezaste</SectionTitle>
      <Card className="grid grid-cols-1 sm:grid-cols-3">
        {[
          { icon: Timer, label: 'Tiempo recuperado', value: formatDuration(c.totals.recoveredMin), note: 'estimación' },
          { icon: Wind, label: 'Respiros superados', value: String(c.totals.returned) },
          { icon: Flag, label: 'Tiempo en foco', value: formatDuration(c.totals.focusMin) },
        ].map((s, i) => (
          <div key={s.label} className={cn('flex items-center gap-4 px-5 py-5', i > 0 && 'border-t border-line sm:border-l sm:border-t-0')}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-accent-soft text-accent-text">
              <s.icon size={18} />
            </span>
            <div>
              <p className="text-[12.5px] text-fg-3">
                {s.label}
                {s.note && <span> ({s.note})</span>}
              </p>
              <p className="text-[22px] font-semibold tracking-[-0.02em]">{s.value}</p>
            </div>
          </div>
        ))}
      </Card>
      <RestartLink />
    </Page>
  )
}

function Hero({ className }: { className?: string }) {
  const c = useChallenge()
  const restart = useApp((s) => s.restartChallenge)
  const pct = (c.completed / 21) * 100

  if (c.finished) {
    return (
      <Card className={cn('flex flex-col p-6', className)}>
        <p className="text-[13px] font-medium text-accent-text">Reto terminado</p>
        <p className="mt-2 text-[40px] font-semibold leading-none tracking-[-0.03em]">{c.completed} de 21 días</p>
        <p className="mt-3 max-w-[48ch] text-[14px] text-fg-2">
          {c.completed === 21 ? 'Hábito construido. Tres semanas eligiendo con intención.' : 'Cada día que completaste cuenta. ¿Empiezas otra ronda?'}
        </p>
        <div className="mt-auto pt-6">
          <Button variant="primary" size="lg" onClick={restart}>
            Empezar un nuevo reto
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card className={cn('flex flex-col p-6', className)}>
      <p className="text-[13px] font-medium text-fg-2">Vas por el</p>
      <p className="mt-1 text-[clamp(40px,6vw,56px)] font-semibold leading-none tracking-[-0.035em]">
        Día {Math.max(1, c.dayNumber)} <span className="text-fg-3">de 21</span>
      </p>
      <div className="mt-6">
        <div className="flex items-baseline justify-between text-[13px]">
          <span className="text-fg-2">
            <span className="font-semibold text-fg">{c.completed}</span> días completados
          </span>
          <span className="text-fg-3">{c.remaining === 1 ? 'Queda 1 día' : `Quedan ${c.remaining} días`}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-track">
          <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="mt-auto grid grid-cols-2 gap-3 pt-6">
        <div className="rounded-[12px] bg-hover px-4 py-3">
          <p className="text-[12.5px] text-fg-3">Racha actual</p>
          <p className="text-[22px] font-semibold tracking-[-0.02em]">
            {c.streak} {c.streak === 1 ? 'día' : 'días'}
          </p>
        </div>
        <div className="rounded-[12px] bg-hover px-4 py-3">
          <p className="text-[12.5px] text-fg-3">Mejor racha</p>
          <p className="text-[22px] font-semibold tracking-[-0.02em]">
            {c.bestStreak} {c.bestStreak === 1 ? 'día' : 'días'}
          </p>
        </div>
      </div>
    </Card>
  )
}

function TodayGoal({ className }: { className?: string }) {
  const c = useChallenge()
  const goal = useApp((s) => s.challenge.goal)
  const breaths = Math.min(goal.breaths, c.today.breaths)
  const focus = Math.min(goal.focusMinutes, c.today.focusMin)
  return (
    <Card className={cn('flex flex-col p-6', className)}>
      <CardHeader title="Objetivo de hoy" description={c.today.met ? 'Hecho. Mañana, uno más.' : 'Basta con cumplir uno de los dos.'} />
      <div className="mt-5 space-y-3">
        <GoalRow
          value={breaths / goal.breaths}
          title={`Supera ${goal.breaths} respiros`}
          detail={`${c.today.breaths} de ${goal.breaths}`}
          done={c.today.breaths >= goal.breaths}
        />
        <div className="flex items-center gap-3 px-1 text-[12px] font-medium text-fg-3">
          <span className="h-px flex-1 bg-line" /> o <span className="h-px flex-1 bg-line" />
        </div>
        <GoalRow
          value={focus / goal.focusMinutes}
          title={`Completa ${goal.focusMinutes} min de foco`}
          detail={`${c.today.focusMin} de ${goal.focusMinutes} min`}
          done={c.today.focusMin >= goal.focusMinutes}
        />
      </div>
      {!c.today.met && c.today.inChallenge && (
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Button size="sm" onClick={() => navigate('inicio')}>
            Probar el simulador
          </Button>
          <Button size="sm" variant="ghost" onClick={() => useUI.getState().setNewBlock(true)}>
            Empezar un bloqueo
          </Button>
        </div>
      )}
    </Card>
  )
}

function GoalRow({ value, title, detail, done }: { value: number; title: string; detail: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[12px] bg-hover px-3.5 py-3">
      <ProgressRing value={value} size={40} stroke={4}>
        {done && <Check size={16} strokeWidth={2.8} className="text-accent-text" />}
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-medium text-fg">{title}</p>
        <p className="text-[12.5px] text-fg-3">{detail}</p>
      </div>
    </div>
  )
}

function DayTile({ day: d }: { day: ChallengeDay }) {
  const tip =
    d.status === 'pending'
      ? `${capitalize(formatLongDate(d.key))}: por llegar`
      : `${capitalize(formatLongDate(d.key))}: ${d.stats.returned} respiros superados, ${formatDuration(d.stats.completedFocusMin)} de foco`
  return (
    <div
      title={tip}
      aria-label={tip}
      className={cn(
        'relative flex aspect-square flex-col justify-between rounded-[10px] p-1.5 sm:aspect-[5/4] sm:rounded-[14px] sm:p-2.5',
        d.status === 'done' && 'bg-accent text-accent-fg',
        d.status === 'today' && 'soft-pulse bg-accent-soft text-fg shadow-[inset_0_0_0_1.5px_var(--accent)]',
        d.status === 'missed' && 'bg-hover text-fg-3 shadow-[inset_0_0_0_1px_var(--line-strong)]',
        d.status === 'pending' && 'bg-hover text-fg-3',
      )}
    >
      <span className="text-[11px] font-semibold leading-none sm:text-[13px]">{d.index}</span>
      <span className="hidden text-[11.5px] leading-none opacity-80 sm:block">{d.status === 'today' ? 'Hoy' : formatShortDate(d.key)}</span>
      {d.status === 'done' && <Check size={16} strokeWidth={2.6} className="absolute right-1.5 top-1.5 sm:right-2.5 sm:top-2.5" />}
    </div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-3 w-3 rounded-[4px]', className)} /> {label}
    </span>
  )
}

function RestartLink() {
  const restart = useApp((s) => s.restartChallenge)
  const askConfirm = useUI((s) => s.askConfirm)
  return (
    <p className="mt-6 text-center text-[13px] text-fg-3">
      ¿Quieres empezar de cero?{' '}
      <button
        type="button"
        className="font-medium text-accent-text hover:underline"
        onClick={() =>
          askConfirm({
            variant: 'simple',
            title: '¿Reiniciar el reto?',
            body: 'Hoy pasará a ser el día 1. Tu historial y tus estadísticas no se borran.',
            confirmLabel: 'Reiniciar',
            cancelLabel: 'Cancelar',
            onConfirm: restart,
          })
        }
      >
        Reiniciar el reto
      </button>
    </p>
  )
}
