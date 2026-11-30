/**
 * Lógica pura del dominio: sin React ni almacenamiento, fácil de probar.
 * Todo recibe `now` explícito para que los tests y la interfaz vean lo mismo.
 */
import { DEFAULT_PHRASE, WEEKDAY_ABBR, WEEKDAY_NAME } from './catalog'
import type {
  ActivityLog,
  BlockSession,
  ChallengeProgress,
  DayKey,
  DistractionTarget,
  ID,
  Intervention,
  PersistedState,
  Productivity,
  Routine,
  TargetCategory,
  Timestamp,
  UsageSession,
  Weekday,
} from './types'
import { addDays, atTime, dayKey, diffDays, MINUTE, minutesOfDay, parseHM, weekdayOf } from '../lib/time'
import { normalizeDomain, normalizeText } from '../lib/duration'

// ─── Webs, apps y grupos ────────────────────────────────────────────────────

export function targetsInCategories(targets: DistractionTarget[], categories: TargetCategory[]): DistractionTarget[] {
  return targets.filter((t) => categories.includes(t.category))
}

/** Todo lo que cuenta como improductivo: lo que tiene sentido bloquear. */
export function distractingTargets(targets: DistractionTarget[]): DistractionTarget[] {
  return targets.filter((t) => t.productivity === 'unproductive')
}

/** Busca la web o app que corresponde a lo escrito (dominio, subdominio, nombre o bundle id). */
export function matchTarget(targets: DistractionTarget[], input: string): DistractionTarget | undefined {
  const domain = normalizeDomain(input)
  const text = normalizeText(input)
  if (!text) return undefined
  return (
    targets.find((t) => t.kind === 'web' && t.match.some((m) => domain === m || domain.endsWith(`.${m}`))) ??
    targets.find((t) => t.match.some((m) => m.toLowerCase() === text)) ??
    targets.find((t) => normalizeText(t.name) === text) ??
    targets.find((t) => t.kind === 'app' && normalizeText(t.name).startsWith(text) && text.length >= 3)
  )
}

// ─── Bloqueos ───────────────────────────────────────────────────────────────

/** Sesión manual en curso (una a la vez). Las caducadas las cierra el motor. */
export function getActiveSession(sessions: BlockSession[], now: Timestamp): BlockSession | undefined {
  return sessions.find((s) => s.status === 'active' && s.endsAt > now)
}

export function sessionProgress(s: BlockSession, now: Timestamp): number {
  const total = s.endsAt - s.startedAt
  return total > 0 ? Math.min(1, Math.max(0, (now - s.startedAt) / total)) : 1
}

// ─── Rutinas ────────────────────────────────────────────────────────────────

const prevDay = (d: Weekday) => ((d + 6) % 7) as Weekday

export function isOvernight(r: Pick<Routine, 'start' | 'end'>): boolean {
  return parseHM(r.end) <= parseHM(r.start) && !(r.start === '00:00' && r.end === '00:00')
}

export function routineDurationMin(r: Pick<Routine, 'start' | 'end'>): number {
  const s = parseHM(r.start)
  const e = parseHM(r.end)
  return e > s ? e - s : 1440 - s + e
}

export function isRoutineActive(r: Routine, now: Timestamp): boolean {
  if (!r.enabled || r.days.length === 0) return false
  const s = parseHM(r.start)
  const e = parseHM(r.end)
  const nowMin = minutesOfDay(now)
  const wd = weekdayOf(now)
  if (s < e) return r.days.includes(wd) && nowMin >= s && nowMin < e
  return (r.days.includes(wd) && nowMin >= s) || (r.days.includes(prevDay(wd)) && nowMin < e)
}

/** Cuándo termina la franja en curso (supone que la rutina está activa). */
export function routineEndsAt(r: Routine, now: Timestamp): Timestamp {
  const key = dayKey(now)
  const s = parseHM(r.start)
  const e = parseHM(r.end)
  if (s < e) return atTime(key, e)
  if (minutesOfDay(now) >= s) return atTime(addDays(key, 1), e)
  return atTime(key, e)
}

export function activeRoutines(routines: Routine[], now: Timestamp): Routine[] {
  return routines.filter((r) => isRoutineActive(r, now))
}

/** Tramos (en minutos 0–1440) que ocupa una rutina en el día indicado. */
export function routineSegmentsForDay(r: Routine, key: DayKey): { from: number; to: number }[] {
  const wd = weekdayOf(key)
  const s = parseHM(r.start)
  const e = parseHM(r.end)
  if (s < e) return r.days.includes(wd) ? [{ from: s, to: e }] : []
  const segs: { from: number; to: number }[] = []
  if (r.days.includes(prevDay(wd)) && e > 0) segs.push({ from: 0, to: e })
  if (r.days.includes(wd)) segs.push({ from: s, to: 1440 })
  return segs
}

/** ¿Toca hoy? (empieza hoy o viene de anoche). */
export function routineTouchesDay(r: Routine, key: DayKey): boolean {
  return routineSegmentsForDay(r, key).length > 0
}

/** Próximo inicio de cualquier rutina activada. */
export function nextRoutineStart(routines: Routine[], now: Timestamp): { routine: Routine; at: Timestamp } | null {
  const today = dayKey(now)
  let best: { routine: Routine; at: Timestamp } | null = null
  for (const r of routines) {
    if (!r.enabled || r.days.length === 0) continue
    for (let d = 0; d <= 7; d++) {
      const key = addDays(today, d)
      if (!r.days.includes(weekdayOf(key))) continue
      const at = atTime(key, r.start)
      if (at <= now) continue
      if (!best || at < best.at) best = { routine: r, at }
      break
    }
  }
  return best
}

const PLURAL_DAY = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos']

/** «Lu, Ma, Mi, Ju» (o «Todos los días» / «Entre semana»). */
export function abbreviateDays(days: Weekday[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b)
  if (sorted.length === 7) return 'Todos los días'
  if (sorted.join('') === '01234') return 'Entre semana'
  if (sorted.join('') === '56') return 'Fines de semana'
  return sorted.map((d) => WEEKDAY_ABBR[d]).join(', ')
}

/** «13:10–14:45» o «Todo el día». */
export function routineRange(r: Pick<Routine, 'start' | 'end' | 'allDay'>): string {
  return r.allDay ? 'Todo el día' : `${r.start}–${r.end}`
}

/** «Entre semana», «Todos los días», «Los domingos», «Lunes, miércoles y viernes». */
export function describeDays(days: Weekday[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b)
  const sig = sorted.join('')
  if (sorted.length === 0) return 'Ningún día'
  if (sorted.length === 7) return 'Todos los días'
  if (sig === '01234') return 'Entre semana'
  if (sig === '56') return 'Fines de semana'
  if (sorted.length === 1) return `Los ${PLURAL_DAY[sorted[0]]}`
  const names = sorted.map((d) => WEEKDAY_NAME[d])
  const text = `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// ─── Intervenciones ─────────────────────────────────────────────────────────

type InterventionState = Pick<PersistedState, 'sessions' | 'routines' | 'breathRules' | 'allowances' | 'prefs'>

/**
 * Qué ocurre si ahora intentas abrir esta web o app. Orden de prioridad:
 * bloqueo manual → rutina de bloqueo → permiso temporal → respiro propio → rutina de respiro.
 */
export function resolveIntervention(state: InterventionState, targetId: ID, now: Timestamp): Intervention {
  const session = getActiveSession(state.sessions, now)
  if (session && session.targetIds.includes(targetId)) {
    return { type: 'block', source: 'session', session, endsAt: session.endsAt }
  }
  const active = activeRoutines(state.routines, now)
  const blockRoutine = active.find((r) => r.mode === 'block' && r.targetIds.includes(targetId))
  if (blockRoutine) {
    return { type: 'block', source: 'routine', routine: blockRoutine, endsAt: routineEndsAt(blockRoutine, now) }
  }
  const allowance = state.allowances.find((a) => a.targetId === targetId && a.until > now)
  if (allowance) return { type: 'allowed', allowance }

  const breathRoutine = active.find((r) => r.mode === 'breath' && r.targetIds.includes(targetId))
  const rule = state.breathRules.find((r) => r.targetId === targetId && r.enabled)
  if (rule && state.prefs.breathsEnabled) {
    return {
      type: 'breath',
      rule: {
        pauseSeconds: rule.pauseSeconds,
        phrase: rule.phrase.trim() || DEFAULT_PHRASE,
        reminderEveryMin: rule.reminderEveryMin,
        routineName: breathRoutine?.name,
      },
    }
  }
  if (breathRoutine) {
    return {
      type: 'breath',
      rule: {
        pauseSeconds: 10,
        phrase: `Estás en «${breathRoutine.name}». ${DEFAULT_PHRASE}`,
        reminderEveryMin: 10,
        routineName: breathRoutine.name,
      },
    }
  }
  return { type: 'none' }
}

// ─── Actividad y estadísticas ───────────────────────────────────────────────

export function groupLogsByDay(logs: ActivityLog[]): Map<DayKey, ActivityLog[]> {
  const map = new Map<DayKey, ActivityLog[]>()
  for (const log of logs) {
    const key = dayKey(log.at)
    const list = map.get(key)
    if (list) list.push(log)
    else map.set(key, [log])
  }
  return map
}

/** Intentos de hoy de abrir una web o app (respiros al entrar + choques con un bloqueo). */
export function attemptsOnDay(logs: ActivityLog[], targetId: ID, key: DayKey): number {
  return logs.filter(
    (l) =>
      l.targetId === targetId &&
      dayKey(l.at) === key &&
      (l.kind === 'shield_hit' || ((l.kind === 'breath_returned' || l.kind === 'breath_entered') && l.context !== 'reminder')),
  ).length
}

export interface DayStats {
  key: DayKey
  /** «Volver a lo mío». */
  returned: number
  /** «Entrar igualmente». */
  entered: number
  /** Intentos que chocaron con un bloqueo. */
  shieldHits: number
  /** Minutos de foco (bloqueos completados + lo cumplido de los cancelados). */
  focusMin: number
  /** Minutos de bloqueos completados (lo que cuenta para el reto). */
  completedFocusMin: number
  completedBlocks: number
  cancelledBlocks: number
  /** Estimación: (respiros superados + intentos bloqueados) × minutos por distracción. */
  recoveredMin: number
  /** % de veces que elegiste volver frente a entrar (null si no hubo decisiones). */
  intention: number | null
}

export function emptyDayStats(key: DayKey): DayStats {
  return {
    key,
    returned: 0,
    entered: 0,
    shieldHits: 0,
    focusMin: 0,
    completedFocusMin: 0,
    completedBlocks: 0,
    cancelledBlocks: 0,
    recoveredMin: 0,
    intention: null,
  }
}

export function statsFromLogs(key: DayKey, logs: ActivityLog[], minutesPerAvoided: number): DayStats {
  const s = emptyDayStats(key)
  for (const l of logs) {
    switch (l.kind) {
      case 'breath_returned':
        s.returned++
        break
      case 'breath_entered':
        s.entered++
        break
      case 'shield_hit':
        s.shieldHits++
        break
      case 'block_completed':
        s.completedBlocks++
        s.completedFocusMin += l.minutes ?? 0
        s.focusMin += l.minutes ?? 0
        break
      case 'block_cancelled':
        s.cancelledBlocks++
        s.focusMin += l.minutes ?? 0
        break
      default:
        break
    }
  }
  s.recoveredMin = (s.returned + s.shieldHits) * minutesPerAvoided
  const decisions = s.returned + s.entered
  s.intention = decisions > 0 ? s.returned / decisions : null
  return s
}

/** Serie diaria que termina en `endKey` (incluido), la más antigua primero. */
export function dailySeries(byDay: Map<DayKey, ActivityLog[]>, endKey: DayKey, days: number, minutesPerAvoided: number): DayStats[] {
  const out: DayStats[] = []
  for (let i = days - 1; i >= 0; i--) {
    const key = addDays(endKey, -i)
    out.push(statsFromLogs(key, byDay.get(key) ?? [], minutesPerAvoided))
  }
  return out
}

export function sumStats(series: DayStats[]): DayStats {
  const total = emptyDayStats(series[series.length - 1]?.key ?? '')
  for (const s of series) {
    total.returned += s.returned
    total.entered += s.entered
    total.shieldHits += s.shieldHits
    total.focusMin += s.focusMin
    total.completedFocusMin += s.completedFocusMin
    total.completedBlocks += s.completedBlocks
    total.cancelledBlocks += s.cancelledBlocks
    total.recoveredMin += s.recoveredMin
  }
  const decisions = total.returned + total.entered
  total.intention = decisions > 0 ? total.returned / decisions : null
  return total
}

/** Webs y apps que más veces intentaste abrir en el periodo. */
export function topDistractions(logs: ActivityLog[], from: Timestamp, to: Timestamp, limit = 5): { targetId: ID; count: number }[] {
  const counts = new Map<ID, number>()
  for (const l of logs) {
    if (!l.targetId || l.at < from || l.at > to) continue
    const isAttempt = l.kind === 'shield_hit' || ((l.kind === 'breath_returned' || l.kind === 'breath_entered') && l.context !== 'reminder')
    if (isAttempt) counts.set(l.targetId, (counts.get(l.targetId) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([targetId, count]) => ({ targetId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

// ─── Reto de 21 días ────────────────────────────────────────────────────────

export type ChallengeDayStatus = 'done' | 'today' | 'missed' | 'pending'

export interface ChallengeDay {
  /** 1…21 */
  index: number
  key: DayKey
  status: ChallengeDayStatus
  stats: DayStats
}

export interface ChallengeSummary {
  days: ChallengeDay[]
  /** Día del reto en el que estás (puede pasar de 21 si ya terminó). */
  dayNumber: number
  finished: boolean
  completed: number
  streak: number
  bestStreak: number
  remaining: number
  today: { breaths: number; focusMin: number; met: boolean; inChallenge: boolean }
  totals: { recoveredMin: number; returned: number; focusMin: number }
}

export function dayMeetsGoal(stats: DayStats, goal: ChallengeProgress['goal']): boolean {
  return stats.returned >= goal.breaths || stats.completedFocusMin >= goal.focusMinutes
}

export function summarizeChallenge(
  challenge: ChallengeProgress,
  byDay: Map<DayKey, ActivityLog[]>,
  now: Timestamp,
  minutesPerAvoided: number,
): ChallengeSummary {
  const today = dayKey(now)
  const dayNumber = diffDays(challenge.startedOn, today) + 1
  const days: ChallengeDay[] = []
  for (let i = 0; i < challenge.lengthDays; i++) {
    const key = addDays(challenge.startedOn, i)
    const stats = statsFromLogs(key, byDay.get(key) ?? [], minutesPerAvoided)
    const met = dayMeetsGoal(stats, challenge.goal)
    let status: ChallengeDayStatus
    if (key > today) status = 'pending'
    else if (met) status = 'done'
    else if (key === today) status = 'today'
    else status = 'missed'
    days.push({ index: i + 1, key, status, stats })
  }

  const completed = days.filter((d) => d.status === 'done').length

  // Racha actual: días cumplidos seguidos hasta hoy (hoy cuenta si ya está hecho).
  let streak = 0
  const lastIdx = Math.min(dayNumber, challenge.lengthDays) - 1
  for (let i = lastIdx; i >= 0; i--) {
    const d = days[i]
    if (d.status === 'done') streak++
    else if (d.status === 'today' && i === lastIdx) continue
    else break
  }

  let bestStreak = 0
  let run = 0
  for (const d of days) {
    if (d.status === 'done') {
      run++
      bestStreak = Math.max(bestStreak, run)
    } else if (d.status !== 'today') run = 0
  }

  const todayStats = statsFromLogs(today, byDay.get(today) ?? [], minutesPerAvoided)
  const inChallenge = dayNumber >= 1 && dayNumber <= challenge.lengthDays
  const totals = days.reduce(
    (acc, d) => {
      if (d.key > today) return acc
      acc.recoveredMin += d.stats.recoveredMin
      acc.returned += d.stats.returned
      acc.focusMin += d.stats.focusMin
      return acc
    },
    { recoveredMin: 0, returned: 0, focusMin: 0 },
  )

  return {
    days,
    dayNumber,
    finished: dayNumber > challenge.lengthDays,
    completed,
    streak,
    bestStreak,
    remaining: Math.max(0, challenge.lengthDays - Math.max(0, dayNumber - 1) - (days[lastIdx]?.status === 'done' ? 1 : 0)),
    today: {
      breaths: todayStats.returned,
      focusMin: todayStats.completedFocusMin,
      met: dayMeetsGoal(todayStats, challenge.goal),
      inChallenge,
    },
    totals,
  }
}

/** Ordinal femenino para «Es la 4.ª vez…». */
export function ordinalTimes(n: number): string {
  const words = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta']
  return n >= 1 && n <= words.length ? words[n - 1] : `${n}.ª`
}

// ─── Uso de apps (panel de Inicio) ──────────────────────────────────────────

export interface UsageBreakdown {
  productive: number
  neutral: number
  unproductive: number
  total: number
}

/** Tramo de una sesión dentro de [from, to], en minutos (0 si no se solapa). */
function overlapMin(s: Pick<UsageSession, 'start' | 'end'>, from: number, to: number): number {
  const a = Math.max(s.start, from)
  const b = Math.min(s.end, to)
  return b > a ? (b - a) / MINUTE : 0
}

function dayBounds(key: DayKey, now: Timestamp): [number, number] {
  const from = atTime(key, 0)
  const to = Math.min(atTime(addDays(key, 1), 0), now)
  return [from, to]
}

export function usageBreakdown(usage: UsageSession[], targets: Map<ID, DistractionTarget>, key: DayKey, now: Timestamp): UsageBreakdown {
  const [from, to] = dayBounds(key, now)
  const out: UsageBreakdown = { productive: 0, neutral: 0, unproductive: 0, total: 0 }
  for (const s of usage) {
    const m = overlapMin(s, from, to)
    if (m <= 0) continue
    const p: Productivity = targets.get(s.targetId)?.productivity ?? 'neutral'
    out[p] += m
    out.total += m
  }
  return out
}

/** Minutos por app en el día, de más a menos. */
export function usageByTarget(usage: UsageSession[], key: DayKey, now: Timestamp): { targetId: ID; minutes: number }[] {
  const [from, to] = dayBounds(key, now)
  const totals = new Map<ID, number>()
  for (const s of usage) {
    const m = overlapMin(s, from, to)
    if (m > 0) totals.set(s.targetId, (totals.get(s.targetId) ?? 0) + m)
  }
  return [...totals.entries()].map(([targetId, minutes]) => ({ targetId, minutes })).sort((a, b) => b.minutes - a.minutes)
}

export interface HourBucket extends UsageBreakdown {
  hour: number
}

/** Uso por horas (0–23): productivo y neutral hacia arriba, improductivo hacia abajo. */
export function hourlyUsage(usage: UsageSession[], targets: Map<ID, DistractionTarget>, key: DayKey, now: Timestamp): HourBucket[] {
  const base = atTime(key, 0)
  return Array.from({ length: 24 }, (_, hour) => {
    const from = base + hour * 60 * MINUTE
    const to = Math.min(from + 60 * MINUTE, now)
    const b: HourBucket = { hour, productive: 0, neutral: 0, unproductive: 0, total: 0 }
    if (to <= from) return b
    for (const s of usage) {
      const m = overlapMin(s, from, to)
      if (m <= 0) continue
      const p: Productivity = targets.get(s.targetId)?.productivity ?? 'neutral'
      b[p] += m
      b.total += m
    }
    return b
  })
}

/**
 * Mejor «detox» del día: el tramo más largo sin apps improductivas entre el
 * primer uso del Mac y el último (o ahora, si es hoy).
 */
export function longestDetox(usage: UsageSession[], targets: Map<ID, DistractionTarget>, key: DayKey, now: Timestamp): number {
  const [from, to] = dayBounds(key, now)
  const day = usage.filter((s) => s.end > from && s.start < to)
  if (day.length === 0) return 0
  const first = Math.max(from, Math.min(...day.map((s) => s.start)))
  const isToday = key === dayKey(now)
  const last = isToday ? to : Math.min(to, Math.max(...day.map((s) => s.end)))
  const bad = day
    .filter((s) => targets.get(s.targetId)?.productivity === 'unproductive')
    .map((s) => [Math.max(s.start, first), Math.min(s.end, last)] as const)
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0])
  let best = 0
  let cursor = first
  for (const [a, b] of bad) {
    best = Math.max(best, a - cursor)
    cursor = Math.max(cursor, b)
  }
  best = Math.max(best, last - cursor)
  return Math.max(0, Math.round(best / MINUTE))
}

/** Récord de detox de los últimos `days` días (con su fecha). */
export function bestDetoxRecord(
  usage: UsageSession[],
  targets: Map<ID, DistractionTarget>,
  now: Timestamp,
  days = 60,
): { key: DayKey; minutes: number } | null {
  const today = dayKey(now)
  let best: { key: DayKey; minutes: number } | null = null
  for (let i = 0; i < days; i++) {
    const key = addDays(today, -i)
    const minutes = longestDetox(usage, targets, key, now)
    if (minutes > 0 && (!best || minutes > best.minutes)) best = { key, minutes }
  }
  return best
}

/** Tiempo del día sin apps improductivas (hasta ahora si es hoy) y su porcentaje. */
export function timeWithoutDistractions(b: UsageBreakdown, key: DayKey, now: Timestamp): { minutes: number; pct: number } {
  const [from, to] = dayBounds(key, now)
  const elapsed = Math.max(1, (to - from) / MINUTE)
  const minutes = Math.max(0, elapsed - b.unproductive)
  return { minutes, pct: minutes / elapsed }
}
