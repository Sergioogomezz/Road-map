import { describe, expect, it } from 'vitest'
import {
  abbreviateDays,
  bestDetoxRecord,
  describeDays,
  groupLogsByDay,
  hourlyUsage,
  longestDetox,
  timeWithoutDistractions,
  usageBreakdown,
  usageByTarget,
  isRoutineActive,
  matchTarget,
  nextRoutineStart,
  resolveIntervention,
  routineEndsAt,
  routineSegmentsForDay,
  statsFromLogs,
  summarizeChallenge,
} from './logic'
import { createSeedState, defaultPreferences } from './seed'
import type { ActivityLog, BlockSession, BreathRule, ChallengeProgress, Routine } from './types'
import { parseDurationQuery, normalizeDomain } from '../lib/duration'
import { addDays, dayKey, formatCountdown, formatDuration } from '../lib/time'

// 30 de noviembre de 2026 es lunes.
const at = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m).getTime()

const routine = (over: Partial<Routine>): Routine => ({
  id: 'r',
  name: 'Rutina',
  emoji: '📒',
  allDay: false,
  days: [0],
  start: '09:00',
  end: '13:00',
  targetIds: ['t-x'],
  mode: 'block',
  enabled: true,
  createdAt: 0,
  ...over,
})

describe('duraciones', () => {
  it('entiende lo que se escribe en el lanzador', () => {
    expect(parseDurationQuery('90')).toBe(90)
    expect(parseDurationQuery('45 min')).toBe(45)
    expect(parseDurationQuery('1h30')).toBe(90)
    expect(parseDurationQuery('1 h 30 min')).toBe(90)
    expect(parseDurationQuery('2 horas')).toBe(120)
    expect(parseDurationQuery('1,5h')).toBe(90)
    expect(parseDurationQuery('1:15')).toBe(75)
    expect(parseDurationQuery('3')).toBeNull()
    expect(parseDurationQuery('youtube')).toBeNull()
  })

  it('formatea cuentas atrás y duraciones', () => {
    expect(formatCountdown(4 * 60_000 + 7_000)).toBe('4:07')
    expect(formatCountdown(3_723_000)).toBe('1:02:03')
    expect(formatDuration(25)).toBe('25 min')
    expect(formatDuration(60)).toBe('1 h')
    expect(formatDuration(90)).toBe('1 h 30 min')
  })

  it('normaliza dominios', () => {
    expect(normalizeDomain('https://www.YouTube.com/watch?v=1')).toBe('youtube.com')
  })
})

describe('rutinas', () => {
  it('detecta franjas normales', () => {
    const r = routine({})
    expect(isRoutineActive(r, at(30, 10))).toBe(true)
    expect(isRoutineActive(r, at(30, 13))).toBe(false)
    expect(isRoutineActive(r, at(1 + 30, 10))).toBe(false)
    expect(isRoutineActive({ ...r, enabled: false }, at(30, 10))).toBe(false)
  })

  it('maneja franjas que cruzan la medianoche', () => {
    const night = routine({ start: '23:00', end: '07:30' })
    expect(isRoutineActive(night, at(30, 23, 30))).toBe(true)
    // Martes 1 de diciembre a las 7:00: viene de la noche del lunes.
    expect(isRoutineActive(night, new Date(2026, 11, 1, 7, 0).getTime())).toBe(true)
    expect(isRoutineActive(night, new Date(2026, 11, 1, 23, 30).getTime())).toBe(false)
    expect(isRoutineActive(night, at(30, 7))).toBe(false)
    expect(routineEndsAt(night, at(30, 23, 30))).toBe(new Date(2026, 11, 1, 7, 30).getTime())
    expect(routineSegmentsForDay(night, '2026-12-01')).toEqual([{ from: 0, to: 450 }])
    expect(routineSegmentsForDay(night, '2026-11-30')).toEqual([{ from: 1380, to: 1440 }])
  })

  it('calcula la próxima rutina', () => {
    const r = routine({ days: [1], start: '16:00', end: '19:00' })
    expect(nextRoutineStart([r], at(30, 18))?.at).toBe(new Date(2026, 11, 1, 16, 0).getTime())
  })

  it('trata «todo el día» como 24 horas', () => {
    const r = routine({ allDay: true, start: '00:00', end: '00:00', days: [0] })
    expect(isRoutineActive(r, at(30, 0, 5))).toBe(true)
    expect(isRoutineActive(r, at(30, 23, 55))).toBe(true)
    expect(isRoutineActive(r, new Date(2026, 11, 1, 10).getTime())).toBe(false)
    expect(routineSegmentsForDay(r, '2026-11-30')).toEqual([{ from: 0, to: 1440 }])
  })

  it('abrevia los días como en la tarjeta de rutina', () => {
    expect(abbreviateDays([0, 1, 2, 3])).toBe('Lu, Ma, Mi, Ju')
    expect(abbreviateDays([0, 1, 2, 3, 4, 5, 6])).toBe('Todos los días')
  })

  it('describe los días en castellano', () => {
    expect(describeDays([0, 1, 2, 3, 4])).toBe('Entre semana')
    expect(describeDays([5, 6])).toBe('Fines de semana')
    expect(describeDays([6])).toBe('Los domingos')
    expect(describeDays([4, 0, 2])).toBe('Lunes, miércoles y viernes')
  })
})

describe('intervenciones', () => {
  const rule: BreathRule = {
    id: 'b',
    targetId: 't-x',
    enabled: true,
    pauseSeconds: 10,
    phrase: 'Frase',
    reminderEveryMin: 10,
    createdAt: 0,
  }
  const session: BlockSession = {
    id: 's',
    label: 'Focus',
    emoji: '📈',
    targetIds: ['t-x'],
    startedAt: at(30, 9),
    endsAt: at(30, 10),
    durationMin: 60,
    status: 'active',
    committed: false,
  }
  const base = { sessions: [], routines: [], breathRules: [rule], allowances: [], prefs: defaultPreferences() }

  it('respeta la prioridad bloqueo → rutina → permiso → respiro', () => {
    expect(resolveIntervention({ ...base, sessions: [session] }, 't-x', at(30, 9, 30)).type).toBe('block')
    expect(resolveIntervention({ ...base, routines: [routine({})] }, 't-x', at(30, 11)).type).toBe('block')
    const allowance = { targetId: 't-x', grantedAt: at(30, 15), until: at(30, 15, 10), nextReminderAt: null }
    expect(resolveIntervention({ ...base, allowances: [allowance] }, 't-x', at(30, 15, 5)).type).toBe('allowed')
    expect(resolveIntervention(base, 't-x', at(30, 15)).type).toBe('breath')
    expect(resolveIntervention({ ...base, breathRules: [] }, 't-x', at(30, 15)).type).toBe('none')
  })

  it('una rutina de respiro impone pausa aunque no haya regla propia', () => {
    const r = routine({ mode: 'breath', start: '16:00', end: '19:00', name: 'Tarde sin redes' })
    const res = resolveIntervention({ ...base, breathRules: [], routines: [r] }, 't-x', at(30, 17))
    expect(res.type).toBe('breath')
    if (res.type === 'breath') expect(res.rule.routineName).toBe('Tarde sin redes')
  })

  it('reconoce subdominios', () => {
    const seed = createSeedState(at(30, 18))
    expect(matchTarget(seed.targets, 'https://m.youtube.com/shorts')?.name).toBe('YouTube')
    expect(matchTarget(seed.targets, 'Steam')?.kind).toBe('app')
  })
})

describe('reto de 21 días', () => {
  const challenge: ChallengeProgress = { startedOn: '2026-11-25', lengthDays: 21, goal: { breaths: 3, focusMinutes: 25 }, attempt: 1 }
  const returned = (key: string, n: number): ActivityLog[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `${key}-${i}`,
      at: new Date(`${key}T12:0${i}:00`).getTime(),
      kind: 'breath_returned',
      targetId: 't-x',
      context: 'attempt',
    }))

  it('calcula racha, mejor racha y días restantes', () => {
    const logs = [
      ...returned('2026-11-25', 3),
      ...returned('2026-11-26', 4),
      ...returned('2026-11-27', 3),
      ...returned('2026-11-28', 1),
      ...returned('2026-11-29', 3),
      ...returned('2026-11-30', 1),
    ]
    const s = summarizeChallenge(challenge, groupLogsByDay(logs), at(30, 18), 8)
    expect(s.dayNumber).toBe(6)
    expect(s.completed).toBe(4)
    expect(s.streak).toBe(1)
    expect(s.bestStreak).toBe(3)
    expect(s.remaining).toBe(16)
    expect(s.days[3].status).toBe('missed')
    expect(s.days[5].status).toBe('today')
    expect(s.today.breaths).toBe(1)
  })

  it('un bloqueo completado de 25 min también cumple el día', () => {
    const logs: ActivityLog[] = [{ id: 'c', at: at(30, 11), kind: 'block_completed', minutes: 25, sessionId: 's' }]
    const s = statsFromLogs('2026-11-30', logs, 8)
    expect(s.completedFocusMin).toBe(25)
    const summary = summarizeChallenge({ ...challenge, startedOn: '2026-11-30' }, groupLogsByDay(logs), at(30, 18), 8)
    expect(summary.days[0].status).toBe('done')
    expect(summary.streak).toBe(1)
  })
})

describe('uso de apps', () => {
  const targets = new Map([
    ['p', { id: 'p', kind: 'app', name: 'Code', match: [], category: 'productivity', productivity: 'productive', hue: 1, monogram: 'C' }],
    ['u', { id: 'u', kind: 'web', name: 'YT', match: [], category: 'entertainment', productivity: 'unproductive', hue: 1, monogram: 'Y' }],
    ['n', { id: 'n', kind: 'app', name: 'WA', match: [], category: 'social', productivity: 'neutral', hue: 1, monogram: 'W' }],
  ] as const)
  const map = new Map([...targets].map(([k, v]) => [k, { ...v, match: [] as string[] }]))
  const usage = [
    { id: '1', targetId: 'p', start: at(30, 9), end: at(30, 11) },
    { id: '2', targetId: 'u', start: at(30, 11), end: at(30, 11, 30) },
    { id: '3', targetId: 'n', start: at(30, 11, 30), end: at(30, 11, 40) },
    { id: '4', targetId: 'p', start: at(30, 11, 40), end: at(30, 13) },
  ]

  it('reparte el tiempo por productividad', () => {
    const b = usageBreakdown(usage, map, '2026-11-30', at(30, 18))
    expect(b).toEqual({ productive: 200, neutral: 10, unproductive: 30, total: 240 })
    expect(usageByTarget(usage, '2026-11-30', at(30, 18))[0]).toEqual({ targetId: 'p', minutes: 200 })
  })

  it('corta lo que aún no ha pasado', () => {
    const b = usageBreakdown(usage, map, '2026-11-30', at(30, 10))
    expect(b.total).toBe(60)
  })

  it('agrupa por horas y encuentra el mejor detox', () => {
    const h = hourlyUsage(usage, map, '2026-11-30', at(30, 18))
    expect(h[11]).toMatchObject({ productive: 20, neutral: 10, unproductive: 30 })
    // De 11:30 a las 18:00 (hoy, hasta ahora) no hay nada improductivo.
    expect(longestDetox(usage, map, '2026-11-30', at(30, 18))).toBe(390)
    expect(bestDetoxRecord(usage, map, at(30, 18), 3)?.minutes).toBe(390)
    const free = timeWithoutDistractions(usageBreakdown(usage, map, '2026-11-30', at(30, 18)), '2026-11-30', at(30, 18))
    expect(free.minutes).toBe(18 * 60 - 30)
  })
})

describe('datos de ejemplo', () => {
  it('dejan el reto en el día 13 con 12 días seguidos y nada en el futuro', () => {
    const now = at(30, 18)
    const seed = createSeedState(now)
    const s = summarizeChallenge(seed.challenge, groupLogsByDay(seed.logs), now, 8)
    expect(s.dayNumber).toBe(13)
    expect(s.completed).toBe(12)
    expect(s.streak).toBe(12)
    expect(s.today.breaths).toBe(2)
    expect(s.today.met).toBe(false)
    expect(seed.logs.every((l) => l.at <= now)).toBe(true)
    expect(seed.sessions.every((x) => x.status !== 'active')).toBe(true)
    expect(dayKey(seed.logs[0].at) >= addDays(dayKey(now), -27)).toBe(true)
  })

  it('el uso de apps no se solapa ni llega al futuro, y hay de todo un poco', () => {
    const now = at(30, 18)
    const seed = createSeedState(now)
    const sorted = [...seed.usage].sort((a, b) => a.start - b.start)
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].start).toBeGreaterThanOrEqual(sorted[i - 1].end)
    expect(seed.usage.every((u) => u.end <= now)).toBe(true)
    const map = new Map(seed.targets.map((t) => [t.id, t]))
    const b = usageBreakdown(seed.usage, map, '2026-11-30', now)
    expect(b.productive).toBeGreaterThan(b.unproductive)
    expect(b.unproductive).toBeGreaterThan(0)
    expect(seed.templates.map((t) => t.name)).toEqual(['Focus', 'Estudiar', 'Gym'])
  })

  it('son estables para la misma fecha', () => {
    const a = createSeedState(at(30, 18))
    const b = createSeedState(at(30, 18))
    expect(a.logs.length).toBe(b.logs.length)
  })
})
