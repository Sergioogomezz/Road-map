import { CalendarDays, Check, Plus, Shield, Wind } from 'lucide-react'
import { CHALLENGES, type ChallengeDef } from '../../domain/catalog'
import { abbreviateDays, isRoutineActive, nextRoutineStart, routineDurationMin, routineEndsAt, routineRange } from '../../domain/logic'
import type { Routine } from '../../domain/types'
import { useActiveSession, useChallenge } from '../../hooks/useDerived'
import { navigate } from '../../hooks/useHashRoute'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useNow } from '../../hooks/useNow'
import { Screen } from '../../layout/Screen'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { formatClock, formatCountdown } from '../../lib/time'
import { cn } from '../../lib/cn'
import { SectionTitle } from '../../ui/Card'
import { Laurel } from '../../ui/Laurel'
import { ProgressBar } from '../../ui/ProgressBar'

export function RoutineView() {
  const setEditor = useUI((s) => s.setRoutineEditor)
  return (
    <Screen>
      <div className="grid grid-cols-2 gap-4 lg:gap-5">
        <BigTile icon={<Plus size={40} strokeWidth={1.6} />} label="Crear Rutina" onClick={() => setEditor({ id: null })} />
        <BigTile icon={<CalendarDays size={40} strokeWidth={1.6} />} label="Programadas" onClick={() => navigate('programadas')} />
      </div>

      <SectionTitle className="mt-10">Rutinas activas</SectionTitle>
      <ActiveRoutines />

      <SectionTitle className="mt-10">Retos</SectionTitle>
      <ChallengesGrid />
    </Screen>
  )
}

function BigTile({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="surface flex h-[132px] flex-col justify-between rounded-[30px] p-5 text-left transition hover:brightness-110 active:scale-[0.99] sm:h-[170px] sm:p-7"
    >
      <span className="text-fg">{icon}</span>
      <span className="whitespace-nowrap text-[20px] font-normal text-fg sm:text-[28px]">{label}</span>
    </button>
  )
}

function ActiveRoutines() {
  const routines = useApp((s) => s.routines)
  const session = useActiveSession()
  const now = useNow()
  const setEditor = useUI((s) => s.setRoutineEditor)
  const setQuick = useUI((s) => s.setNewBlock)
  const active = routines.filter((r) => isRoutineActive(r, now))
  const next = nextRoutineStart(routines, now)

  if (!session && active.length === 0) {
    return (
      <div className="surface rounded-[26px] px-6 py-7">
        <p className="text-[19px] font-semibold">Ninguna rutina activa ahora</p>
        <p className="mt-1 text-[16px] text-fg-2">
          {next ? `La próxima es ${next.routine.emoji} ${next.routine.name}, a las ${formatClock(next.at)}.` : 'Crea una rutina y se activará sola a su hora.'}
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
      {session && (
        <RoutineRow
          emoji={session.emoji}
          name={session.label}
          subtitle={`${session.targetIds.length} apps · ${session.challenge ? 'Reto de desconexión' : 'Bloqueo rápido'}`}
          pill={`Quedan ${formatCountdown(session.endsAt - now)}`}
          progress={(now - session.startedAt) / (session.endsAt - session.startedAt)}
          onClick={() => setQuick(true)}
          strict
        />
      )}
      {active.map((r) => (
        <RoutineRow
          key={r.id}
          emoji={r.emoji}
          name={r.name}
          subtitle={`${r.targetIds.length} apps · ${abbreviateDays(r.days)}`}
          pill={routineRange(r)}
          progress={progressOf(r, now)}
          onClick={() => setEditor({ id: r.id })}
          strict={r.mode === 'block'}
        />
      ))}
    </div>
  )
}

function progressOf(r: Routine, now: number): number {
  const end = routineEndsAt(r, now)
  const total = routineDurationMin(r) * 60_000
  return 1 - (end - now) / total
}

interface RoutineRowProps {
  emoji: string
  name: string
  subtitle: string
  pill: string
  progress?: number
  onClick: () => void
  strict: boolean
  trailing?: React.ReactNode
  muted?: boolean
}

/** Tarjeta de rutina: emoji, nombre, apps y días, franja horaria y barra de progreso. */
export function RoutineRow({ emoji, name, subtitle, pill, progress, onClick, strict, trailing, muted }: RoutineRowProps) {
  return (
    <div className={cn('surface rounded-[26px] p-5 transition', muted && 'opacity-60')}>
      <div className="flex items-center gap-4">
        <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-4 text-left">
          <span className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-[18px] bg-field text-[32px] shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]">
            {emoji}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[20px] font-bold leading-tight">{name}</span>
            <span className="mt-1 flex items-center gap-1.5 text-[15px] text-fg-2">
              {strict ? (
                <Shield size={17} strokeWidth={1.8} className="shrink-0" aria-label="Modo estricto" />
              ) : (
                <Wind size={17} strokeWidth={1.8} className="shrink-0" aria-label="Con respiros" />
              )}
              <span className="truncate">{subtitle}</span>
            </span>
          </span>
          <span className="hidden shrink-0 rounded-[14px] bg-field px-3.5 py-2 text-[16px] font-bold tabular-nums sm:block">{pill}</span>
        </button>
        {trailing}
      </div>
      <span className="mt-3 block w-fit rounded-[12px] bg-field px-3 py-1.5 text-[14px] font-bold tabular-nums sm:hidden">{pill}</span>
      {progress !== undefined && <ProgressBar value={progress} className="mt-4" label={`Progreso de ${name}`} />}
    </div>
  )
}

/** Retos: 24 horas, 48 horas, 7 días y 30 días; el de 21 días, a lo ancho. */
function ChallengesGrid() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
      {CHALLENGES.map((c) => (
        <ChallengeTile key={c.id} def={c} wide={c.id === '21d'} />
      ))}
    </div>
  )
}

function ChallengeTile({ def, wide }: { def: ChallengeDef; wide?: boolean }) {
  const sessions = useApp((s) => s.sessions)
  const challenge = useApp((s) => s.challenge)
  const summary = useChallenge()
  const now = useNow()
  const setSheet = useUI((s) => s.setChallengeSheet)
  const narrow = useMediaQuery('(max-width: 639px)')

  let status: 'idle' | 'active' | 'done' = 'idle'
  let detail: string | null = null
  if (def.kind === 'detox') {
    const running = sessions.find((s) => s.status === 'active' && s.challenge === def.id)
    const done = sessions.some((s) => s.status === 'completed' && s.challenge === def.id)
    if (running) {
      status = 'active'
      detail = `Quedan ${formatCountdown(running.endsAt - now)}`
    } else if (done) {
      status = 'done'
      detail = 'Completado'
    }
  } else if (challenge.lengthDays === def.days) {
    if (summary.finished) {
      status = summary.completed >= def.days ? 'done' : 'idle'
      detail = summary.completed >= def.days ? 'Completado' : `${summary.completed} de ${def.days} días`
    } else if (summary.dayNumber >= 1) {
      status = 'active'
      detail = `Día ${summary.dayNumber} · ${summary.completed} completados`
    }
  }

  const open = () => {
    if (def.kind === 'habit' && challenge.lengthDays === def.days && !summary.finished) navigate('reto')
    else setSheet(def.id)
  }

  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        'surface relative flex h-[128px] flex-col items-center justify-center rounded-[26px] px-3 transition hover:brightness-110 active:scale-[0.99] sm:h-[150px]',
        wide && 'col-span-2 lg:col-span-4',
      )}
    >
      <span className={cn('flex items-center gap-2', status === 'idle' ? 'text-fg-3' : status === 'active' ? 'text-good' : 'text-gold')}>
        <Laurel side="left" size={narrow ? 38 : 52} />
        <span className="whitespace-nowrap text-[18px] font-bold text-fg sm:text-[24px]">{def.label}</span>
        <Laurel side="right" size={narrow ? 38 : 52} />
      </span>
      {detail && (
        <span className={cn('mt-1 flex items-center gap-1 text-[14px] font-semibold', status === 'done' ? 'text-gold' : 'text-fg-2')}>
          {status === 'done' && <Check size={14} strokeWidth={3} />}
          {detail}
        </span>
      )}
    </button>
  )
}
