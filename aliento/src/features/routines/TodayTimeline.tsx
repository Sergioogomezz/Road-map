import { routineSegmentsForDay, routineTouchesDay } from '../../domain/logic'
import type { Routine } from '../../domain/types'
import { useMinute } from '../../hooks/useNow'
import { dayKey, formatClock, minutesOfDay } from '../../lib/time'
import { cn } from '../../lib/cn'

const TICKS = [0, 6, 12, 18, 24]

/**
 * Las rutinas de hoy sobre una línea de 24 horas: una fila por rutina, el
 * bloqueo total en color pleno y el respiro en un tono suave, con la marca de «ahora».
 */
export function TodayTimeline({ routines, showDisabled = false }: { routines: Routine[]; showDisabled?: boolean }) {
  const minute = useMinute()
  const key = dayKey(minute)
  const nowPct = (minutesOfDay(minute) / 1440) * 100
  const rows = routines.filter((r) => (showDisabled || r.enabled) && routineTouchesDay({ ...r, enabled: true }, key))

  if (rows.length === 0) {
    return <p className="rounded-[16px] bg-field px-4 py-5 text-center text-[15px] text-fg-2">Hoy no hay rutinas programadas.</p>
  }

  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-y-2 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-x-4">
        <div className="hidden sm:block" />
        <div className="relative h-4 text-[11.5px] tabular-nums text-fg-3" aria-hidden>
          {TICKS.map((h) => (
            <span
              key={h}
              className={cn('absolute top-0', h === 0 ? 'left-0' : h === 24 ? 'right-0' : '-translate-x-1/2')}
              style={h === 0 || h === 24 ? undefined : { left: `${(h / 24) * 100}%` }}
            >
              {String(h).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        {rows.map((r) => (
          <TimelineRow key={r.id} routine={r} dayKeyValue={key} nowPct={nowPct} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-fg-3">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-[3px] bg-good" /> Estricto
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-[3px] bg-good/25 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--good)_60%,transparent)]" /> Con respiros
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-px bg-fg" /> Ahora, {formatClock(minute)}
        </span>
      </div>
    </div>
  )
}

function TimelineRow({ routine, dayKeyValue, nowPct }: { routine: Routine; dayKeyValue: string; nowPct: number }) {
  const segs = routineSegmentsForDay(routine, dayKeyValue)
  const activeNow = routine.enabled && segs.some((s) => (nowPct / 100) * 1440 >= s.from && (nowPct / 100) * 1440 < s.to)
  return (
    <>
      <p className={cn('truncate text-[14px] sm:self-center', routine.enabled ? 'font-semibold text-fg' : 'text-fg-3')}>
        <span aria-hidden>{routine.emoji} </span>
        {routine.name}
        {activeNow && <span className="ml-2 text-[12px] font-semibold text-good sm:hidden">activa</span>}
      </p>
      <div className="relative h-7 rounded-[9px] bg-field">
        {segs.map((s, i) => (
          <div
            key={i}
            title={`${routine.name}: ${routine.start}–${routine.end}`}
            className={cn(
              'absolute inset-y-[6px] rounded-[5px]',
              !routine.enabled
                ? 'bg-line-strong'
                : routine.mode === 'block'
                  ? 'bg-good'
                  : 'bg-good/25 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--good)_60%,transparent)]',
            )}
            style={{ left: `${(s.from / 1440) * 100}%`, width: `${((s.to - s.from) / 1440) * 100}%` }}
          />
        ))}
        <div className="absolute -inset-y-1 w-px bg-fg" style={{ left: `${nowPct}%` }} aria-hidden />
      </div>
    </>
  )
}
