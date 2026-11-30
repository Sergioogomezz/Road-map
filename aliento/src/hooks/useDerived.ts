import { useMemo } from 'react'
import {
  activeRoutines,
  bestDetoxRecord,
  dailySeries,
  groupLogsByDay,
  hourlyUsage,
  longestDetox,
  routineDurationMin,
  routineEndsAt,
  statsFromLogs,
  summarizeChallenge,
  timeWithoutDistractions,
  usageBreakdown,
  usageByTarget,
} from '../domain/logic'
import type { BlockSession, DayKey, DistractionTarget, ID, Routine, Timestamp } from '../domain/types'
import { useApp } from '../store/app'
import { dayKey } from '../lib/time'
import { useMinute } from './useNow'

export function useTargetsById(): Map<ID, DistractionTarget> {
  const targets = useApp((s) => s.targets)
  return useMemo(() => new Map(targets.map((t) => [t.id, t])), [targets])
}

export function useLogsByDay() {
  const logs = useApp((s) => s.logs)
  return useMemo(() => groupLogsByDay(logs), [logs])
}

export function useTodayStats() {
  const byDay = useLogsByDay()
  const perAvoided = useApp((s) => s.prefs.minutesPerAvoided)
  const key = dayKey(useMinute())
  return useMemo(() => statsFromLogs(key, byDay.get(key) ?? [], perAvoided), [byDay, key, perAvoided])
}

export function useSeries(days: number) {
  const byDay = useLogsByDay()
  const perAvoided = useApp((s) => s.prefs.minutesPerAvoided)
  const key = dayKey(useMinute())
  return useMemo(() => dailySeries(byDay, key, days, perAvoided), [byDay, key, days, perAvoided])
}

export function useChallenge() {
  const byDay = useLogsByDay()
  const challenge = useApp((s) => s.challenge)
  const perAvoided = useApp((s) => s.prefs.minutesPerAvoided)
  const minute = useMinute()
  return useMemo(() => summarizeChallenge(challenge, byDay, minute, perAvoided), [challenge, byDay, minute, perAvoided])
}

/** La sesión manual en curso (el motor la cierra en cuanto caduca). */
export function useActiveSession(): BlockSession | undefined {
  const sessions = useApp((s) => s.sessions)
  return useMemo(() => sessions.find((s) => s.status === 'active'), [sessions])
}

export function useActiveRoutines(): Routine[] {
  const routines = useApp((s) => s.routines)
  const minute = useMinute()
  return useMemo(() => activeRoutines(routines, minute), [routines, minute])
}

export type CurrentBlock =
  | { kind: 'session'; session: BlockSession; label: string; emoji: string; startedAt: Timestamp; endsAt: Timestamp; targetIds: ID[] }
  | { kind: 'routine'; routine: Routine; label: string; emoji: string; startedAt: Timestamp; endsAt: Timestamp; targetIds: ID[] }

/** Lo que muestra la isla de actividad: el bloqueo manual o, si no hay, una rutina de bloqueo activa. */
export function useCurrentBlock(): CurrentBlock | null {
  const session = useActiveSession()
  const routines = useActiveRoutines()
  const minute = useMinute()
  return useMemo(() => {
    if (session) {
      return {
        kind: 'session',
        session,
        label: session.label || 'Foco',
        emoji: session.emoji,
        startedAt: session.startedAt,
        endsAt: session.endsAt,
        targetIds: session.targetIds,
      }
    }
    const routine = routines.find((r) => r.mode === 'block')
    if (!routine) return null
    const endsAt = routineEndsAt(routine, minute)
    const startedAt = endsAt - routineDurationMin(routine) * 60_000
    return { kind: 'routine', routine, label: routine.name, emoji: routine.emoji, startedAt, endsAt, targetIds: routine.targetIds }
  }, [session, routines, minute])
}

/** Todo lo que pinta el panel de Inicio para un día. */
export function useDayUsage(key: DayKey) {
  const usage = useApp((s) => s.usage)
  const targets = useTargetsById()
  const minute = useMinute()
  return useMemo(() => {
    const breakdown = usageBreakdown(usage, targets, key, minute)
    return {
      breakdown,
      byTarget: usageByTarget(usage, key, minute),
      hourly: hourlyUsage(usage, targets, key, minute),
      detox: longestDetox(usage, targets, key, minute),
      record: bestDetoxRecord(usage, targets, minute),
      free: timeWithoutDistractions(breakdown, key, minute),
    }
  }, [usage, targets, key, minute])
}
