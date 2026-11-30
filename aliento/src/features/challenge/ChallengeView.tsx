import { Check, Share2 } from 'lucide-react'
import { MILESTONES } from '../../domain/catalog'
import type { ChallengeDay } from '../../domain/logic'
import { useChallenge } from '../../hooks/useDerived'
import { useUI } from '../../store/ui'
import { Screen } from '../../layout/Screen'
import { useApp } from '../../store/app'
import { capitalize, formatDuration, formatHm, formatLongDate, formatShortDate } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Card, SectionTitle, StatLabel } from '../../ui/Card'
import { Laurel } from '../../ui/Laurel'
import { ProgressBar } from '../../ui/ProgressBar'
import { ProgressRing } from '../../ui/ProgressRing'

export function ChallengeView() {
  const c = useChallenge()
  const challenge = useApp((s) => s.challenge)
  const setShare = useUI((s) => s.setShare)
  const length = challenge.lengthDays

  return (
    <Screen>
      {/* Cabecera del reto */}
      <section className="text-center">
        <div className="flex items-center justify-center gap-3 text-gold">
          <Laurel side="left" size={72} />
          <div>
            <p className="text-[18px] font-semibold text-fg-2">Reto {length} días</p>
            <p className="text-[clamp(40px,7vw,60px)] font-bold leading-none tracking-[-0.03em] text-fg">
              {c.finished ? `${c.completed} de ${length}` : `Día ${Math.max(1, c.dayNumber)}`}
            </p>
          </div>
          <Laurel side="right" size={72} />
        </div>
        <p className="mx-auto mt-3 max-w-[48ch] text-[16px] text-fg-2">
          Un día cuenta si superas {challenge.goal.breaths} respiros o completas {challenge.goal.focusMinutes} min de foco.
        </p>
      </section>

      <div className="mt-8 grid gap-4 lg:grid-cols-3 lg:gap-5">
        <Card className="flex flex-col justify-between p-6 lg:col-span-2">
          <div className="flex items-baseline justify-between gap-3">
            <StatLabel>
              <span className="font-bold text-fg">{c.completed}</span> de {length} días completados
            </StatLabel>
            <span className="text-[15px] text-fg-3">{c.remaining === 1 ? 'Queda 1 día' : `Quedan ${c.remaining} días`}</span>
          </div>
          <ProgressBar value={c.completed / length} className="mt-4 h-3" label="Días completados" />
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-[20px] bg-field px-5 py-4">
              <p className="text-[15px] text-fg-2">Racha actual</p>
              <p className="text-[28px] font-bold">{c.streak} {c.streak === 1 ? 'día' : 'días'}</p>
            </div>
            <div className="rounded-[20px] bg-field px-5 py-4">
              <p className="text-[15px] text-fg-2">Mejor racha</p>
              <p className="text-[28px] font-bold">{c.bestStreak} {c.bestStreak === 1 ? 'día' : 'días'}</p>
            </div>
          </div>
        </Card>
        <TodayGoal />
      </div>

      <SectionTitle className="mt-10">Tus {length} días</SectionTitle>
      <Card className="p-4 sm:p-6">
        <div className="grid grid-cols-7 gap-2 sm:gap-3">
          {c.days.map((d) => (
            <DayTile key={d.key} day={d} />
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-fg-3">
          <Legend className="bg-good" label="Completado" />
          <Legend className="bg-good-soft shadow-[inset_0_0_0_2px_var(--good)]" label="Hoy" />
          <Legend className="bg-field shadow-[inset_0_0_0_1px_var(--line-strong)]" label="Sin completar" />
          <Legend className="bg-field" label="Por llegar" />
        </div>
      </Card>

      <SectionTitle className="mt-10">Hitos</SectionTitle>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        {MILESTONES.map((m, i) => {
          const day = Math.max(1, Math.round(m.at * length))
          const reached = c.completed >= day
          const next = !reached && MILESTONES.slice(0, i).every((x) => c.completed >= Math.max(1, Math.round(x.at * length)))
          return (
            <Card key={m.title} className={cn('flex flex-col p-5', !reached && !next && 'opacity-60')}>
              <div className={cn('flex items-center gap-1', reached ? 'text-gold' : 'text-fg-3')}>
                <Laurel side="left" size={30} />
                <span className="text-[16px] font-bold text-fg">Día {day}</span>
                <Laurel side="right" size={30} />
              </div>
              <p className="mt-3 text-[17px] font-bold">{m.title}</p>
              <p className="mt-1 flex-1 text-[14px] leading-snug text-fg-2">{m.text}</p>
              <p className={cn('mt-3 flex items-center gap-1 text-[14px] font-semibold', reached ? 'text-gold' : 'text-fg-3')}>
                {reached && <Check size={14} strokeWidth={3} />}
                {reached ? 'Conseguido' : next ? `Te faltan ${day - c.completed} ${day - c.completed === 1 ? 'día' : 'días'}` : 'Más adelante'}
              </p>
            </Card>
          )
        })}
      </div>

      <SectionTitle className="mt-10">Desde que empezaste</SectionTitle>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-5">
        <BigStat label="Tiempo recuperado" value={formatHm(c.totals.recoveredMin)} note="estimación" />
        <BigStat label="Respiros superados" value={String(c.totals.returned)} />
        <BigStat label="Tiempo en foco" value={formatHm(c.totals.focusMin)} />
      </div>

      <div className="mx-auto mt-10 max-w-[420px]">
        <Button variant="cta" size="xl" icon={Share2} className="w-full" onClick={() => setShare(true)}>
          Compartir mi progreso
        </Button>
        <RestartLink />
      </div>
    </Screen>
  )
}

function TodayGoal() {
  const c = useChallenge()
  const goal = useApp((s) => s.challenge.goal)
  const setQuick = useUI((s) => s.setNewBlock)
  const breaths = Math.min(goal.breaths, c.today.breaths)
  const focus = Math.min(goal.focusMinutes, c.today.focusMin)
  return (
    <Card className="flex flex-col p-6">
      <p className="text-[19px] font-bold">Objetivo de hoy</p>
      <p className="text-[15px] text-fg-2">{c.today.met ? 'Hecho. Mañana, uno más.' : 'Basta con cumplir uno de los dos.'}</p>
      <div className="mt-4 space-y-2.5">
        <GoalRow value={breaths / goal.breaths} title={`Supera ${goal.breaths} respiros`} detail={`${c.today.breaths} de ${goal.breaths}`} done={c.today.breaths >= goal.breaths} />
        <p className="text-center text-[13px] font-semibold text-fg-3">o</p>
        <GoalRow
          value={focus / goal.focusMinutes}
          title={`Completa ${goal.focusMinutes} min de foco`}
          detail={`${formatDuration(c.today.focusMin)} de ${goal.focusMinutes} min`}
          done={c.today.focusMin >= goal.focusMinutes}
        />
      </div>
      {!c.today.met && c.today.inChallenge && (
        <Button className="mt-4 self-start" onClick={() => setQuick(true)}>
          Empezar un bloqueo
        </Button>
      )}
    </Card>
  )
}

function GoalRow({ value, title, detail, done }: { value: number; title: string; detail: string; done: boolean }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[18px] bg-field px-4 py-3">
      <ProgressRing value={value} size={40} stroke={4} barClassName="stroke-good" trackClassName="stroke-track">
        {done && <Check size={16} strokeWidth={3} className="text-good" />}
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold">{title}</p>
        <p className="text-[13px] text-fg-2">{detail}</p>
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
        'relative flex aspect-square flex-col justify-between rounded-[14px] p-1.5 sm:aspect-[5/4] sm:rounded-[18px] sm:p-3',
        d.status === 'done' && 'bg-good text-[#0b0b0c]',
        d.status === 'today' && 'soft-pulse bg-good-soft text-fg shadow-[inset_0_0_0_2px_var(--good)]',
        d.status === 'missed' && 'bg-field text-fg-3 shadow-[inset_0_0_0_1px_var(--line-strong)]',
        d.status === 'pending' && 'bg-field text-fg-3',
      )}
    >
      <span className="text-[12px] font-bold leading-none sm:text-[15px]">{d.index}</span>
      <span className="hidden text-[12px] font-medium leading-none opacity-80 sm:block">{d.status === 'today' ? 'Hoy' : formatShortDate(d.key)}</span>
      {d.status === 'done' && <Check size={18} strokeWidth={3} className="absolute right-1.5 top-1.5 sm:right-3 sm:top-3" />}
    </div>
  )
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn('h-3.5 w-3.5 rounded-[5px]', className)} /> {label}
    </span>
  )
}

function BigStat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card className="p-6">
      <StatLabel>
        {label}
        {note && <span className="text-fg-3"> ({note})</span>}
      </StatLabel>
      <p className="mt-2 text-[34px] font-bold leading-none tracking-[-0.02em]">{value}</p>
    </Card>
  )
}

function RestartLink() {
  const restart = useApp((s) => s.restartChallenge)
  const askConfirm = useUI((s) => s.askConfirm)
  return (
    <button
      type="button"
      className="tap mt-2 w-full rounded-full py-3 text-[16px] font-semibold text-fg-2 hover:bg-hover hover:text-fg"
      onClick={() =>
        askConfirm({
          variant: 'simple',
          title: '¿Reiniciar el reto?',
          body: 'Hoy pasará a ser el día 1. Tu historial y tus estadísticas no se borran.',
          confirmLabel: 'Reiniciar',
          cancelLabel: 'Cancelar',
          onConfirm: () => restart(),
        })
      }
    >
      Reiniciar el reto
    </button>
  )
}
