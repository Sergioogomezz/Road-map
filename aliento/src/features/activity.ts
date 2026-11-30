import { CircleCheck, DoorOpen, Lock, LockOpen, Play, ShieldCheck, Undo2, type LucideIcon } from 'lucide-react'
import type { ActivityLog, BlockSession, DistractionTarget, ID, Routine } from '../domain/types'
import { formatDuration } from '../lib/time'

export interface LogLine {
  icon: LucideIcon
  title: string
  detail?: string
  tone: 'good' | 'neutral' | 'focus' | 'muted'
}

interface Lookups {
  targets: Map<ID, DistractionTarget>
  sessions: Map<ID, BlockSession>
  routines: Map<ID, Routine>
}

/** Frase legible para cada entrada del registro de actividad. */
export function describeLog(log: ActivityLog, { targets, sessions, routines }: Lookups): LogLine {
  const name = (log.targetId && targets.get(log.targetId)?.name) || 'una web'
  const minutes = log.minutes ? formatDuration(log.minutes) : ''
  switch (log.kind) {
    case 'breath_returned':
      return log.context === 'reminder'
        ? { icon: Undo2, title: `Cerraste ${name} a tiempo`, tone: 'good' }
        : { icon: Undo2, title: `Volviste a lo tuyo en vez de abrir ${name}`, tone: 'good' }
    case 'breath_entered':
      return log.context === 'reminder'
        ? { icon: DoorOpen, title: `Seguiste un rato más en ${name}`, tone: 'muted' }
        : { icon: DoorOpen, title: `Entraste en ${name} ${minutes}`.trim(), detail: log.reason ? `«${log.reason}»` : undefined, tone: 'muted' }
    case 'shield_hit': {
      const session = log.sessionId ? sessions.get(log.sessionId) : undefined
      const routine = log.routineId ? routines.get(log.routineId) : undefined
      const origin = session ? `durante «${session.label || 'Foco'}»` : routine ? `por «${routine.name}»` : undefined
      return { icon: ShieldCheck, title: `${name} estaba bloqueado`, detail: origin, tone: 'focus' }
    }
    case 'block_started': {
      const s = log.sessionId ? sessions.get(log.sessionId) : undefined
      return { icon: Play, title: `Empezaste un bloqueo de ${minutes}`, detail: s?.label ? `«${s.label}»` : undefined, tone: 'neutral' }
    }
    case 'block_completed': {
      const s = log.sessionId ? sessions.get(log.sessionId) : undefined
      return { icon: CircleCheck, title: `Completaste ${minutes} de foco`, detail: s?.label ? `«${s.label}»` : undefined, tone: 'good' }
    }
    case 'block_cancelled':
      return { icon: LockOpen, title: `Terminaste antes un bloqueo`, detail: `${minutes} de foco`, tone: 'muted' }
    default:
      return { icon: Lock, title: 'Actividad', tone: 'neutral' }
  }
}
