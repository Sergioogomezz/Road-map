/**
 * Datos de ejemplo realistas para que la app se vea viva desde el primer
 * render. Todo es relativo al día en que se abre: llevas cuatro semanas con
 * Aliento, vas por el día 13 del reto de 21 días y hoy ya has superado dos
 * respiros. El uso de apps, los respiros, los bloqueos y las rutinas salen de
 * una misma línea de tiempo, así que todo cuadra entre sí. Semilla fija.
 */
import { CATALOG, CATEGORIES, DEFAULT_COMMITMENT_PHRASE, ENTER_REASONS, ROUTINE_TEMPLATES, TEMPLATE_SEEDS, type CatalogEntry } from './catalog'
import { isRoutineActive, targetsInCategories } from './logic'
import type {
  ActivityLog,
  BlockSession,
  BreathRule,
  DistractionTarget,
  ID,
  PersistedState,
  Preferences,
  QuickTemplate,
  Routine,
  Timestamp,
  UsageSession,
} from './types'
import { mulberry32, pick, randInt, weighted } from '../lib/random'
import { addDays, atTime, dayKey, MINUTE, minutesOfDay, weekdayOf } from '../lib/time'

export const targetIdFor = (catalogId: string): ID => `t-${catalogId}`

export function targetFromCatalog(entry: CatalogEntry): DistractionTarget {
  const category = CATEGORIES.find((c) => c.key === entry.category)
  return {
    id: targetIdFor(entry.id),
    kind: entry.kind,
    name: entry.name,
    match: [...entry.match],
    category: entry.category,
    productivity: entry.productivity ?? category?.productivity ?? 'neutral',
    hue: entry.hue,
    monogram: entry.monogram,
    catalogId: entry.id,
  }
}

export function defaultPreferences(): Preferences {
  return {
    theme: 'dark',
    accent: 'mint',
    breathsEnabled: true,
    commitmentMode: false,
    commitmentPhrase: DEFAULT_COMMITMENT_PHRASE,
    cooldownSeconds: 30,
    minutesPerAvoided: 8,
    menuBarCountdown: true,
    lastBlock: { templateId: 'q-focus', durationMin: 45 },
  }
}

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

export function buildTemplates(targets: DistractionTarget[]): QuickTemplate[] {
  return TEMPLATE_SEEDS.map((t) => ({
    id: `q-${t.id}`,
    name: t.name,
    emoji: t.emoji,
    targetIds: targetsInCategories(targets, t.categories)
      .filter((x) => x.productivity === 'unproductive')
      .map((x) => x.id),
    durationMin: t.durationMin,
  }))
}

/** Webs y apps de una plantilla de rutina: lo improductivo (y lo neutral, de noche). */
export function routineTargets(targets: DistractionTarget[], templateId: string): ID[] {
  const tpl = ROUTINE_TEMPLATES.find((t) => t.id === templateId)
  if (!tpl) return []
  const allowNeutral = templateId === 'night-off'
  return targetsInCategories(targets, tpl.categories)
    .filter((t) => t.productivity === 'unproductive' || (allowNeutral && t.productivity === 'neutral'))
    .map((t) => t.id)
}

function buildRoutines(targets: DistractionTarget[], createdAt: Timestamp): Routine[] {
  const fromTemplate = (templateId: string, enabled: boolean): Routine => {
    const tpl = ROUTINE_TEMPLATES.find((t) => t.id === templateId)!
    return {
      id: `r-${templateId}`,
      name: tpl.name,
      emoji: tpl.emoji,
      days: [...tpl.days],
      allDay: false,
      start: tpl.start,
      end: tpl.end,
      targetIds: routineTargets(targets, templateId),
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
      emoji: '📚',
      days: [0, 2, 4],
      allDay: false,
      start: '21:30',
      end: '22:30',
      targetIds: targetsInCategories(targets, ['social', 'entertainment'])
        .filter((t) => t.productivity === 'unproductive')
        .map((t) => t.id),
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

  const targets = CATALOG.map(targetFromCatalog)
  const byCatalog = new Map(targets.map((t) => [t.catalogId!, t]))
  const tid = (catalogId: string) => byCatalog.get(catalogId)!.id

  const breathRules: BreathRule[] = Object.entries(SEED_RULES).map(([catalogId, [pause, reminder, enabled, phrase]], i) => ({
    id: `b-${catalogId}`,
    targetId: tid(catalogId),
    enabled,
    pauseSeconds: pause,
    phrase: phrase ?? CATALOG.find((c) => c.id === catalogId)!.phrase,
    reminderEveryMin: reminder,
    createdAt: sinceTs + i * MINUTE,
  }))

  const templates = buildTemplates(targets)
  const routines = buildRoutines(targets, sinceTs)
  const prefs = defaultPreferences()

  const logs: ActivityLog[] = []
  const sessions: BlockSession[] = []
  const usage: UsageSession[] = []
  let seq = 0
  const nextId = (prefix: string) => `${prefix}-${(seq++).toString(36)}`
  const log = (e: Omit<ActivityLog, 'id'>) => logs.push({ id: nextId('l'), ...e })
  const use = (targetId: ID, start: Timestamp, end: Timestamp) => {
    if (end > start) usage.push({ id: nextId('u'), targetId, start, end })
  }

  const ruleFor = (targetId: ID) => breathRules.find((r) => r.targetId === targetId && r.enabled)

  const sessionAt = (targetId: ID, t: Timestamp) =>
    sessions.find((s) => s.targetIds.includes(targetId) && s.startedAt <= t && t < (s.endedAt ?? s.endsAt))

  /** Qué habría pasado al intentar abrir `targetId` en el instante `t`. */
  const outcomeAt = (targetId: ID, t: Timestamp): 'shield' | 'breath' | 'none' => {
    if (sessionAt(targetId, t)) return 'shield'
    const active = routines.filter((r) => isRoutineActive(r, t))
    if (active.some((r) => r.mode === 'block' && r.targetIds.includes(targetId))) return 'shield'
    if (ruleFor(targetId)) return 'breath'
    if (active.some((r) => r.mode === 'breath' && r.targetIds.includes(targetId))) return 'breath'
    return 'none'
  }

  const distractions: [string, number][] = [
    ['youtube', 24],
    ['instagram', 20],
    ['x', 14],
    ['whatsapp', 10],
    ['reddit', 8],
    ['tiktok', 8],
    ['noticias', 8],
    ['linkedin', 5],
    ['twitch', 3],
  ]
  const productive: [string, number][] = [
    ['vscode', 34],
    ['notion', 18],
    ['slack', 14],
    ['mail', 14],
    ['figma', 10],
    ['calendario', 4],
  ]
  const neutralFree = ['telegram', 'spotify', 'wikipedia', 'strava']
  const leisureFree: [string, number][] = [
    ['netflix', 5],
    ['primevideo', 2],
    ['steam', 2],
    ['amazon', 2],
    ['chess', 1],
  ]
  const reasonWeights = ENTER_REASONS.map((r, i) => [r, [5, 4, 3, 2][i]] as const)

  // Cola barajada de plantillas para los bloqueos del historial.
  const blockKinds: { templateId: string; durations: number[] }[] = [
    { templateId: 'q-focus', durations: [25, 45, 45, 60, 90] },
    { templateId: 'q-estudiar', durations: [60, 60, 90] },
    { templateId: 'q-focus', durations: [45, 60] },
  ]

  const addBlock = (startT: Timestamp, durationMin: number, templateId: string, cancelled: boolean, limit: Timestamp) => {
    const tpl = templates.find((t) => t.id === templateId)!
    const endsAt = startT + durationMin * MINUTE
    const endedAt = cancelled ? startT + Math.round(durationMin * (0.35 + rng() * 0.4)) * MINUTE : endsAt
    if (endedAt >= limit) return
    const s: BlockSession = {
      id: nextId('s'),
      label: tpl.name,
      emoji: tpl.emoji,
      targetIds: [...tpl.targetIds],
      templateId,
      startedAt: startT,
      endsAt,
      durationMin,
      status: cancelled ? 'cancelled' : 'completed',
      endedAt,
      committed: false,
    }
    sessions.push(s)
    log({ at: startT, kind: 'block_started', sessionId: s.id, minutes: durationMin })
    log({ at: endedAt, kind: cancelled ? 'block_cancelled' : 'block_completed', sessionId: s.id, minutes: Math.round((endedAt - startT) / MINUTE) })
  }

  interface DayCaps {
    returned: number
    entered: number
    shields: number
  }

  /** Un intento de abrir una distracción en `t`. Devuelve hasta cuándo dura lo que pasa. */
  const attempt = (
    targetId: ID,
    t: Timestamp,
    pReturn: number,
    limit: Timestamp,
    count: DayCaps,
    caps?: Partial<DayCaps>,
    followUp = true,
  ): Timestamp => {
    const outcome = outcomeAt(targetId, t)
    if (outcome === 'shield') {
      if (caps?.shields !== undefined && count.shields >= caps.shields) return t
      const session = sessionAt(targetId, t)
      const routine = routines.find((r) => isRoutineActive(r, t) && r.mode === 'block' && r.targetIds.includes(targetId))
      log({ at: t, kind: 'shield_hit', targetId, sessionId: session?.id, routineId: session ? undefined : routine?.id })
      count.shields++
      return t + MINUTE
    }
    if (outcome === 'none') {
      const end = Math.min(limit, t + randInt(rng, 10, 35) * MINUTE)
      use(targetId, t, end)
      return end
    }
    const wantsReturn = rng() < pReturn
    if (wantsReturn && (caps?.returned === undefined || count.returned < caps.returned)) {
      log({ at: t, kind: 'breath_returned', targetId, context: 'attempt' })
      count.returned++
      return t + MINUTE
    }
    if (caps?.entered !== undefined && count.entered >= caps.entered) return t
    const minutes = pick(rng, [5, 5, 10, 15])
    let end = Math.min(limit, t + minutes * MINUTE)
    log({ at: t, kind: 'breath_entered', targetId, context: 'attempt', minutes, reason: weighted(rng, reasonWeights) })
    count.entered++
    if (followUp && end + MINUTE < limit && rng() < 0.6) {
      if (rng() < 0.72) {
        log({ at: end, kind: 'breath_returned', targetId, context: 'reminder' })
      } else {
        log({ at: end, kind: 'breath_entered', targetId, context: 'reminder', minutes: 5, reason: 'Descanso elegido' })
        end = Math.min(limit, end + 5 * MINUTE)
      }
    }
    use(targetId, t, end)
    return end
  }

  const challengeStart = addDays(today, -12)

  /** Recorre un día entero: trabajo, comida, tarde y noche, con sus tentaciones. */
  const walkDay = (key: string, limit: Timestamp, pReturn: number, count: DayCaps, caps?: Partial<DayCaps>) => {
    const weekend = weekdayOf(key) >= 5
    let cursor = atTime(key, weekend ? randInt(rng, 630, 690) : randInt(rng, 520, 555))
    const end = Math.min(limit, atTime(key, randInt(rng, 1365, 1420)))
    const followUp = !caps
    while (cursor < end - 5 * MINUTE) {
      const min = minutesOfDay(cursor)
      const r = rng()
      const work = !weekend && ((min >= 510 && min < 810) || (min >= 900 && min < 1140))
      const lunch = !weekend && min >= 810 && min < 900
      const night = min >= 1290
      let next = cursor
      const shopping = () => {
        const app = tid(pick(rng, ['amazon', 'glovo', 'wallapop']))
        if (outcomeAt(app, cursor) !== 'none') return cursor + 2 * MINUTE
        const until = Math.min(end, cursor + randInt(rng, 4, 14) * MINUTE)
        use(app, cursor, until)
        return until
      }
      if (work) {
        if (r < 0.66) {
          const app = weighted(rng, productive)
          const len = app === 'slack' || app === 'mail' ? randInt(rng, 5, 20) : randInt(rng, 18, 65)
          next = Math.min(end, cursor + len * MINUTE)
          use(tid(app), cursor, next)
        } else if (r < 0.8) {
          next = Math.min(end, cursor + randInt(rng, 3, 10) * MINUTE)
          use(tid(pick(rng, neutralFree)), cursor, next)
        } else if (r < 0.85) {
          next = shopping()
        } else {
          next = attempt(tid(weighted(rng, distractions)), cursor, pReturn, end, count, caps, followUp)
        }
      } else if (lunch) {
        if (r < 0.4) next = attempt(tid(weighted(rng, distractions)), cursor, pReturn, end, count, caps, followUp)
        else if (r < 0.62) next = shopping()
        else if (r < 0.8) {
          next = Math.min(end, cursor + randInt(rng, 4, 12) * MINUTE)
          use(tid(pick(rng, neutralFree)), cursor, next)
        } else next = cursor + randInt(rng, 10, 25) * MINUTE
      } else {
        if (r < (night ? 0.45 : 0.33)) next = attempt(tid(weighted(rng, distractions)), cursor, pReturn, end, count, caps, followUp)
        else if (r < (night ? 0.7 : 0.55)) {
          const app = tid(weighted(rng, leisureFree))
          next = outcomeAt(app, cursor) === 'none' ? attempt(app, cursor, pReturn, end, count, caps, followUp) : cursor + 5 * MINUTE
        } else if (r < 0.72) {
          next = Math.min(end, cursor + randInt(rng, 8, 30) * MINUTE)
          use(tid(pick(rng, neutralFree)), cursor, next)
        } else if (r < 0.82 && !night) {
          next = Math.min(end, cursor + randInt(rng, 12, 35) * MINUTE)
          use(tid(pick(rng, ['duolingo', 'coursera', 'canva', 'notion'])), cursor, next)
        } else next = cursor + randInt(rng, 15, 45) * MINUTE
      }
      // Pequeños huecos entre apps.
      cursor = Math.max(next, cursor + MINUTE) + randInt(rng, 0, 4) * MINUTE
    }
  }

  for (let back = 27; back >= 1; back--) {
    const key = addDays(today, -back)
    const weekend = weekdayOf(key) >= 5
    const maturity = 1 - back / 27
    const inChallenge = key >= challengeStart
    const pReturn = Math.min(0.94, 0.5 + 0.36 * maturity + (inChallenge ? 0.06 : 0))
    const endOfDay = atTime(addDays(key, 1), 0)

    // Bloqueos manuales: casi a diario entre semana, alguno el fin de semana.
    const blocks = weekend ? (rng() < 0.4 ? 1 : 0) : rng() < 0.55 ? 2 : 1
    const slots = weekend ? ['11:00', '17:30'] : ['09:30', '15:10', '16:40']
    const used = new Set<string>()
    for (let i = 0; i < blocks; i++) {
      let slot = pick(rng, slots)
      if (used.has(slot)) slot = slots.find((s) => !used.has(s)) ?? slot
      used.add(slot)
      const kind = pick(rng, blockKinds)
      addBlock(atTime(key, slot) + randInt(rng, 0, 9) * MINUTE, pick(rng, kind.durations), kind.templateId, rng() < 0.1, endOfDay)
    }

    const count: DayCaps = { returned: 0, entered: 0, shields: 0 }
    walkDay(key, endOfDay, pReturn, count)

    // Los días del reto se cumplieron: si faltaba, hubo algún respiro superado más por la noche.
    if (inChallenge) {
      const focusOk = logs.some((l) => l.kind === 'block_completed' && dayKey(l.at) === key && (l.minutes ?? 0) >= 25)
      let guard = 0
      while (!focusOk && count.returned < 3 && guard++ < 25) {
        const t = atTime(key, randInt(rng, 1140, 1370))
        const target = tid(pick(rng, ['youtube', 'instagram', 'x', 'reddit']))
        if (outcomeAt(target, t) !== 'breath') continue
        log({ at: t, kind: 'breath_returned', targetId: target, context: 'attempt' })
        count.returned++
      }
    }
  }

  // Hoy: dos respiros superados, una entrada consciente y como mucho dos choques con un bloqueo.
  const latest = nowTs - 6 * MINUTE
  if (latest > atTime(today, 9 * 60)) {
    const count: DayCaps = { returned: 0, entered: 0, shields: 0 }
    walkDay(today, latest, 0.75, count, { returned: 2, entered: 1, shields: 2 })
    const busy = (a: number, b: number) => usage.some((u) => u.start < b && u.end > a)
    for (let guard = 0; guard < 80 && (count.returned < 2 || count.entered < 1); guard++) {
      const t = atTime(today, randInt(rng, 9 * 60, Math.max(9 * 60 + 1, Math.floor(minutesOfDay(latest)) - 15)))
      if (t >= latest) continue
      const wantEnter = count.entered < 1 && count.returned >= 2
      const target = tid(wantEnter ? 'youtube' : pick(rng, ['instagram', 'x', 'reddit', 'whatsapp']))
      if (outcomeAt(target, t) !== 'breath') continue
      if (wantEnter) {
        if (busy(t, t + 10 * MINUTE) || t + 10 * MINUTE > latest) continue
        log({ at: t, kind: 'breath_entered', targetId: target, context: 'attempt', minutes: 10, reason: 'Descanso elegido' })
        use(target, t, t + 10 * MINUTE)
        count.entered++
      } else {
        log({ at: t, kind: 'breath_returned', targetId: target, context: 'attempt' })
        count.returned++
      }
    }
  }

  logs.sort((a, b) => a.at - b.at)
  usage.sort((a, b) => a.start - b.start)

  return {
    targets,
    usage: usage.filter((u) => u.start < nowTs).map((u) => ({ ...u, end: Math.min(u.end, nowTs) })),
    breathRules,
    allowances: [],
    sessions: sessions.sort((a, b) => b.startedAt - a.startedAt),
    templates,
    routines,
    challenge: { startedOn: challengeStart, lengthDays: 21, goal: { breaths: 3, focusMinutes: 25 }, attempt: 1 },
    logs: logs.filter((l) => l.at <= nowTs),
    prefs,
    profile: { name: 'Alex', since },
  }
}

/** Estado limpio para empezar de cero: el catálogo de apps, sin historial. */
export function createEmptyState(nowTs: Timestamp = Date.now(), prefs?: Preferences): PersistedState {
  const today = dayKey(nowTs)
  const targets = CATALOG.map(targetFromCatalog)
  return {
    targets,
    usage: [],
    breathRules: [],
    allowances: [],
    sessions: [],
    templates: buildTemplates(targets),
    routines: [],
    challenge: { startedOn: today, lengthDays: 21, goal: { breaths: 3, focusMinutes: 25 }, attempt: 1 },
    logs: [],
    prefs: { ...(prefs ?? defaultPreferences()), lastBlock: { templateId: 'q-focus', durationMin: 45 } },
    profile: { name: '', since: today },
  }
}
