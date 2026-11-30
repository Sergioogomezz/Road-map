/**
 * Datos de ejemplo realistas para que la app se vea viva desde el primer
 * render. Todo es relativo al día en que se abre: llevas cuatro semanas con
 * Aliento, vas por el día 13 del reto y hoy ya has superado dos respiros.
 * El generador tiene semilla fija, así que los datos salen siempre iguales.
 */
import { CATALOG, DEFAULT_COMMITMENT_PHRASE, ENTER_REASONS, ROUTINE_TEMPLATES, type CatalogEntry } from './catalog'
import { isRoutineActive } from './logic'
import type {
  ActivityLog,
  BlockGroupKey,
  BlockSession,
  BreathRule,
  DayKey,
  DistractionTarget,
  ID,
  PersistedState,
  Preferences,
  Routine,
  Timestamp,
} from './types'
import { mulberry32, pick, randInt, weighted } from '../lib/random'
import { addDays, atTime, dayKey, MINUTE, weekdayOf } from '../lib/time'

export const targetIdFor = (catalogId: string): ID => `t-${catalogId}`

export function targetFromCatalog(entry: CatalogEntry): DistractionTarget {
  return {
    id: targetIdFor(entry.id),
    kind: entry.kind,
    name: entry.name,
    match: [...entry.match],
    category: entry.category,
    hue: entry.hue,
    monogram: entry.monogram,
    catalogId: entry.id,
  }
}

export function defaultPreferences(): Preferences {
  return {
    theme: 'dark',
    accent: 'slate',
    breathsEnabled: true,
    commitmentMode: false,
    commitmentPhrase: DEFAULT_COMMITMENT_PHRASE,
    cooldownSeconds: 30,
    minutesPerAvoided: 8,
    menuBarCountdown: true,
    lastBlock: { durationMin: 45, group: 'social', customTargetIds: [targetIdFor('youtube'), targetIdFor('instagram')] },
  }
}

const SEED_TARGETS = ['youtube', 'x', 'instagram', 'tiktok', 'reddit', 'twitch', 'whatsapp', 'noticias', 'linkedin', 'netflix', 'steam']

/** Ajustes de cada respiro de ejemplo: [pausa, recordatorio, activado, frase propia]. */
const SEED_RULES: Record<string, [5 | 10 | 15, number | null, boolean, string?]> = {
  youtube: [10, 10, true],
  x: [10, 10, true],
  instagram: [15, 5, true],
  tiktok: [15, 5, true],
  reddit: [5, 15, true],
  twitch: [10, 15, false],
  whatsapp: [5, null, true],
  noticias: [10, 15, true, 'Las noticias seguirán ahí dentro de una hora. Tú también puedes esperar.'],
  linkedin: [5, 10, true, '¿Vas a por algo concreto o solo a mirar?'],
}

const FOCUS_LABELS = [
  'Escribir la propuesta para el cliente',
  'Preparar la presentación del jueves',
  'Estudiar para el examen de inglés',
  'Revisar el presupuesto trimestral',
  'Diseñar la nueva página de inicio',
  'Leer sin interrupciones',
  'Responder los correos importantes',
  'Programar la función de exportar',
  'Terminar el informe mensual',
]

function buildRoutines(targets: DistractionTarget[], createdAt: Timestamp): Routine[] {
  const idsFor = (cats: string[]) => targets.filter((t) => cats.includes(t.category)).map((t) => t.id)
  const fromTemplate = (templateId: string, enabled: boolean): Routine => {
    const tpl = ROUTINE_TEMPLATES.find((t) => t.id === templateId)!
    return {
      id: `r-${templateId}`,
      name: tpl.name,
      days: [...tpl.days],
      start: tpl.start,
      end: tpl.end,
      targetIds: idsFor(tpl.categories),
      mode: tpl.mode,
      enabled,
      templateId,
      createdAt,
    }
  }
  return [
    fromTemplate('deep-mornings', true),
    fromTemplate('no-social-afternoon', true),
    fromTemplate('night-off', true),
    {
      id: 'r-reading',
      name: 'Hora de lectura',
      days: [0, 2, 4],
      start: '21:30',
      end: '22:30',
      targetIds: idsFor(['social', 'entertainment']),
      mode: 'block',
      enabled: false,
      createdAt,
    },
  ]
}

export function createSeedState(nowTs: Timestamp = Date.now()): PersistedState {
  const rng = mulberry32(21_2026)
  const today = dayKey(nowTs)
  const since = addDays(today, -28)
  const sinceTs = atTime(since, '10:00')

  const targets = SEED_TARGETS.map((id) => targetFromCatalog(CATALOG.find((c) => c.id === id)!))
  const byCatalog = new Map(targets.map((t) => [t.catalogId!, t]))

  const breathRules: BreathRule[] = Object.entries(SEED_RULES).map(([catalogId, [pause, reminder, enabled, phrase]], i) => {
    const entry = CATALOG.find((c) => c.id === catalogId)!
    return {
      id: `b-${catalogId}`,
      targetId: targetIdFor(catalogId),
      enabled,
      pauseSeconds: pause,
      phrase: phrase ?? entry.phrase,
      reminderEveryMin: reminder,
      createdAt: sinceTs + i * MINUTE,
    }
  })

  const routines = buildRoutines(targets, sinceTs)
  const prefs = defaultPreferences()

  const logs: ActivityLog[] = []
  const sessions: BlockSession[] = []
  let seq = 0
  const nextId = (prefix: string) => `${prefix}-${(seq++).toString(36)}`
  const log = (entry: Omit<ActivityLog, 'id'>) => logs.push({ id: nextId('l'), ...entry })

  const ruleFor = (targetId: ID) => breathRules.find((r) => r.targetId === targetId && r.enabled)

  /** Qué habría pasado al intentar abrir `targetId` en el instante `t`. */
  const outcomeAt = (targetId: ID, t: Timestamp): 'shield' | 'breath' | 'none' => {
    const inSession = sessions.some((s) => s.targetIds.includes(targetId) && s.startedAt <= t && t < (s.endedAt ?? s.endsAt))
    if (inSession) return 'shield'
    const active = routines.filter((r) => isRoutineActive(r, t))
    if (active.some((r) => r.mode === 'block' && r.targetIds.includes(targetId))) return 'shield'
    if (ruleFor(targetId)) return 'breath'
    if (active.some((r) => r.mode === 'breath' && r.targetIds.includes(targetId))) return 'breath'
    return 'none'
  }

  const targetWeights: [string, number][] = [
    ['youtube', 26],
    ['instagram', 20],
    ['x', 15],
    ['reddit', 9],
    ['tiktok', 9],
    ['noticias', 9],
    ['whatsapp', 6],
    ['linkedin', 4],
    ['twitch', 2],
  ]
  const reasonWeights = ENTER_REASONS.map((r, i) => [r, [5, 4, 3, 2][i]] as const)
  const groupWeights: [BlockGroupKey, number][] = [
    ['social', 5],
    ['all', 3],
    ['entertainment', 2],
  ]

  // Las etiquetas salen de una cola barajada: variedad sin repeticiones seguidas.
  const labelQueue = [...FOCUS_LABELS]
  for (let i = labelQueue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[labelQueue[i], labelQueue[j]] = [labelQueue[j], labelQueue[i]]
  }
  let labelIdx = 0
  const nextLabel = () => labelQueue[labelIdx++ % labelQueue.length]

  const groupTargets = (group: BlockGroupKey) =>
    targets.filter((t) => (group === 'all' ? true : group === 'social' ? t.category === 'social' : t.category === 'entertainment')).map((t) => t.id)

  /** Una sesión de bloqueo del historial (completada o terminada antes). */
  const addSession = (key: DayKey, startHM: string, durationMin: number, cancelled: boolean, limit: Timestamp) => {
    const startedAt = atTime(key, startHM) + randInt(rng, 0, 9) * MINUTE
    const endsAt = startedAt + durationMin * MINUTE
    const endedAt = cancelled ? startedAt + Math.round(durationMin * (0.35 + rng() * 0.4)) * MINUTE : endsAt
    if (endedAt >= limit) return
    const group = weighted(rng, groupWeights)
    const session: BlockSession = {
      id: nextId('s'),
      label: nextLabel(),
      targetIds: groupTargets(group),
      group,
      startedAt,
      endsAt,
      durationMin,
      status: cancelled ? 'cancelled' : 'completed',
      endedAt,
      committed: false,
    }
    sessions.push(session)
    log({ at: startedAt, kind: 'block_started', sessionId: session.id, minutes: durationMin })
    log({
      at: endedAt,
      kind: cancelled ? 'block_cancelled' : 'block_completed',
      sessionId: session.id,
      minutes: Math.round((endedAt - startedAt) / MINUTE),
    })
  }

  /** Un intento de abrir algo a una hora dada, con la decisión según la «madurez» del hábito. */
  const addAttempt = (
    targetId: ID,
    t: Timestamp,
    pReturn: number,
    limit: Timestamp,
    followUp = true,
  ): 'returned' | 'entered' | 'shield' | null => {
    const outcome = outcomeAt(targetId, t)
    if (outcome === 'none') return null
    if (outcome === 'shield') {
      const session = sessions.find((s) => s.targetIds.includes(targetId) && s.startedAt <= t && t < (s.endedAt ?? s.endsAt))
      const routine = routines.find((r) => isRoutineActive(r, t) && r.mode === 'block' && r.targetIds.includes(targetId))
      log({ at: t, kind: 'shield_hit', targetId, sessionId: session?.id, routineId: session ? undefined : routine?.id })
      return 'shield'
    }
    if (rng() < pReturn) {
      log({ at: t, kind: 'breath_returned', targetId, context: 'attempt' })
      return 'returned'
    }
    const minutes = pick(rng, [5, 5, 10, 15])
    log({ at: t, kind: 'breath_entered', targetId, context: 'attempt', minutes, reason: weighted(rng, reasonWeights) })
    // A veces salta el recordatorio dentro y decides cerrar.
    const reminder = ruleFor(targetId)?.reminderEveryMin
    const remindAt = t + (reminder && reminder < minutes ? reminder : minutes) * MINUTE
    if (followUp && remindAt < limit && rng() < 0.6) {
      if (rng() < 0.72) log({ at: remindAt, kind: 'breath_returned', targetId, context: 'reminder' })
      else log({ at: remindAt, kind: 'breath_entered', targetId, context: 'reminder', minutes: 5, reason: 'Descanso elegido' })
    }
    return 'entered'
  }

  const challengeStart = addDays(today, -12)

  for (let back = 27; back >= 1; back--) {
    const key = addDays(today, -back)
    const weekend = weekdayOf(key) >= 5
    const maturity = 1 - back / 27
    const inChallenge = key >= challengeStart
    const pReturn = Math.min(0.94, 0.5 + 0.36 * maturity + (inChallenge ? 0.06 : 0))
    const endOfDay = atTime(addDays(key, 1), 0)

    // Bloqueos manuales: casi a diario entre semana, alguno el fin de semana.
    const sessionCount = weekend ? (rng() < 0.4 ? 1 : 0) : rng() < 0.55 ? 2 : 1
    const slots = weekend ? ['11:00', '17:30'] : ['09:30', '15:00', '16:30', '18:00']
    const usedSlots = new Set<string>()
    for (let i = 0; i < sessionCount; i++) {
      let slot = pick(rng, slots)
      if (usedSlots.has(slot)) slot = slots.find((s) => !usedSlots.has(s)) ?? slot
      usedSlots.add(slot)
      addSession(key, slot, pick(rng, [25, 45, 45, 60, 60, 90]), rng() < 0.1, endOfDay)
    }

    // Intentos de abrir distracciones a lo largo del día.
    const attempts = weekend ? randInt(rng, 5, 9) : randInt(rng, 7, 13)
    let returned = 0
    for (let i = 0; i < attempts; i++) {
      const catalogId = weighted(rng, targetWeights)
      const t = atTime(key, randInt(rng, 8 * 60 + 30, 23 * 60 + 40))
      if (addAttempt(byCatalog.get(catalogId)!.id, t, pReturn, endOfDay) === 'returned') returned++
    }

    // Los días del reto se cumplieron: si faltaba, hubo algún respiro superado más por la tarde.
    if (inChallenge) {
      const dayLogs = logs.filter((l) => dayKey(l.at) === key)
      const focusOk = dayLogs.some((l) => l.kind === 'block_completed' && (l.minutes ?? 0) >= 25)
      let guard = 0
      while (!focusOk && returned < 3 && guard++ < 20) {
        const t = atTime(key, randInt(rng, 19 * 60, 22 * 60 + 50))
        const catalogId = pick(rng, ['youtube', 'instagram', 'x', 'reddit'])
        if (addAttempt(byCatalog.get(catalogId)!.id, t, 1, endOfDay) === 'returned') returned++
      }
    }
  }

  // Hoy: dos respiros superados y una entrada consciente (falta uno para cumplir el día 13).
  const startToday = atTime(today, '08:00')
  const latest = nowTs - 6 * MINUTE
  if (latest > startToday + 30 * MINUTE) {
    const plan: { catalogId: string; p: number }[] = [
      { catalogId: 'instagram', p: 1 },
      { catalogId: 'youtube', p: 0 },
      { catalogId: 'whatsapp', p: 1 },
      { catalogId: 'x', p: 1 },
      { catalogId: 'reddit', p: 1 },
    ]
    let returned = 0
    let entered = 0
    let shields = 0
    for (let tries = 0; tries < 40 && (returned < 2 || entered < 1); tries++) {
      const step = plan[tries % plan.length]
      if (step.p === 1 && returned >= 2) continue
      if (step.p === 0 && entered >= 1) continue
      const targetId = byCatalog.get(step.catalogId)!.id
      const t = startToday + Math.floor(rng() * (latest - startToday))
      const outcome = outcomeAt(targetId, t)
      if (outcome === 'none' || (outcome === 'shield' && shields >= 2)) continue
      const result = addAttempt(targetId, t, step.p, latest, false)
      if (result === 'returned') returned++
      if (result === 'entered') entered++
      if (result === 'shield') shields++
    }
  }

  logs.sort((a, b) => a.at - b.at)
  // Un permiso de «entrar» del pasado no debe seguir abierto: no hay allowances iniciales.
  return {
    targets,
    breathRules,
    allowances: [],
    sessions: sessions.sort((a, b) => b.startedAt - a.startedAt),
    routines,
    challenge: { startedOn: challengeStart, lengthDays: 21, goal: { breaths: 3, focusMinutes: 25 }, attempt: 1 },
    logs: logs.filter((l) => l.at <= nowTs),
    prefs,
    profile: { name: 'Alex', since },
  }
}

/** Estado limpio para empezar de cero (conserva las sugerencias principales sin respiros). */
export function createEmptyState(nowTs: Timestamp = Date.now(), prefs?: Preferences): PersistedState {
  const today = dayKey(nowTs)
  const targets = CATALOG.slice(0, 8).map(targetFromCatalog)
  return {
    targets,
    breathRules: [],
    allowances: [],
    sessions: [],
    routines: [],
    challenge: { startedOn: today, lengthDays: 21, goal: { breaths: 3, focusMinutes: 25 }, attempt: 1 },
    logs: [],
    prefs: { ...(prefs ?? defaultPreferences()), lastBlock: { durationMin: 45, group: 'social', customTargetIds: [] } },
    profile: { name: '', since: today },
  }
}
