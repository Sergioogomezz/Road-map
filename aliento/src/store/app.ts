import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { CATALOG, DEFAULT_PHRASE, ROUTINE_TEMPLATES } from '../domain/catalog'
import { getActiveSession } from '../domain/logic'
import { createEmptyState, createSeedState, defaultPreferences, routineTargets, targetFromCatalog } from '../domain/seed'
import type {
  ActivityLog,
  BlockSession,
  BreathRule,
  DetoxChallengeId,
  DistractionTarget,
  ID,
  PersistedState,
  Preferences,
  Productivity,
  Profile,
  QuickTemplate,
  Routine,
  Timestamp,
  UsageSession,
} from '../domain/types'
import { looksLikeDomain, normalizeDomain, normalizeText } from '../lib/duration'
import { uid } from '../lib/id'
import { DAY, dayKey, MINUTE } from '../lib/time'
import { safeStorage } from '../lib/storage'

export const STORAGE_KEY = 'aliento:v1'
const STORAGE_VERSION = 2

/** Cuánto historial guardamos (los gráficos llegan a 30 días). */
const KEEP_DAYS = 120

export interface StartBlockInput {
  durationMin: number
  targetIds: ID[]
  label: string
  emoji: string
  templateId?: ID
  challenge?: DetoxChallengeId
}

export type RoutineInput = Omit<Routine, 'id' | 'createdAt'>
export type TemplateInput = Omit<QuickTemplate, 'id'>

interface Actions {
  // Bloqueos
  startBlock(input: StartBlockInput): BlockSession | null
  extendBlock(minutes: number): void
  cancelBlock(sessionId: ID): void
  completeExpiredBlocks(now: Timestamp): BlockSession[]
  // Plantillas de bloqueo rápido
  addTemplate(input: TemplateInput): QuickTemplate
  updateTemplate(id: ID, patch: Partial<TemplateInput>): void
  removeTemplate(id: ID): void
  // Apps, webs y respiros
  addTargetFromCatalog(catalogId: string): DistractionTarget
  addCustomTarget(raw: string): DistractionTarget | null
  ensureRule(targetId: ID): BreathRule
  updateTarget(id: ID, patch: Partial<Omit<DistractionTarget, 'id'>>): void
  setProductivity(id: ID, productivity: Productivity): void
  updateRule(id: ID, patch: Partial<Omit<BreathRule, 'id' | 'targetId'>>): void
  removeRule(id: ID): void
  // Registro de decisiones y uso
  logBreath(entry: Pick<ActivityLog, 'kind' | 'targetId' | 'context' | 'minutes' | 'reason'>): void
  logShieldHit(targetId: ID, ref: { sessionId?: ID; routineId?: ID }): void
  grantAllowance(targetId: ID, minutes: number, reminderEveryMin: number | null): void
  snoozeReminder(targetId: ID, reminderEveryMin: number | null): void
  clearAllowance(targetId: ID): void
  // Rutinas
  addRoutine(input: RoutineInput): Routine
  updateRoutine(id: ID, patch: Partial<RoutineInput>): void
  removeRoutine(id: ID): void
  setRoutineEnabled(id: ID, enabled: boolean): void
  addRoutineFromTemplate(templateId: string): Routine | null
  // Reto, preferencias y datos
  restartChallenge(lengthDays?: number): void
  setPrefs(patch: Partial<Preferences>): void
  setProfile(patch: Partial<Profile>): void
  resetDemo(): void
  clearAll(): void
}

export type AppState = PersistedState & Actions

const pickPersisted = (s: PersistedState): PersistedState => ({
  targets: s.targets,
  usage: s.usage,
  breathRules: s.breathRules,
  allowances: s.allowances,
  sessions: s.sessions,
  templates: s.templates,
  routines: s.routines,
  challenge: s.challenge,
  logs: s.logs,
  prefs: s.prefs,
  profile: s.profile,
})

/** Tono estable a partir del nombre, para el icono de webs y apps propias. */
function hueFromName(name: string): number {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

function newRule(targetId: ID, phrase = DEFAULT_PHRASE): BreathRule {
  return { id: uid(), targetId, enabled: true, pauseSeconds: 10, phrase, reminderEveryMin: 10, createdAt: Date.now() }
}

/** Convierte un permiso de «entrar igualmente» en tiempo de uso real. */
function usageFromAllowance(targetId: ID, grantedAt: Timestamp, until: Timestamp, now: Timestamp): UsageSession[] {
  const end = Math.min(until, now)
  return end - grantedAt >= 30_000 ? [{ id: uid(), targetId, start: grantedAt, end }] : []
}

export const useApp = create<AppState>()(
  persist(
    (set, get) => ({
      ...createSeedState(),

      startBlock({ durationMin, targetIds, label, emoji, templateId, challenge }) {
        const now = Date.now()
        const s = get()
        if (getActiveSession(s.sessions, now) || targetIds.length === 0) return null
        const session: BlockSession = {
          id: uid(),
          label: label.trim() || 'Foco',
          emoji,
          targetIds: [...targetIds],
          templateId,
          challenge,
          startedAt: now,
          endsAt: now + durationMin * MINUTE,
          durationMin,
          status: 'active',
          committed: s.prefs.commitmentMode || Boolean(challenge),
        }
        const closing = s.allowances.filter((a) => targetIds.includes(a.targetId))
        set({
          sessions: [session, ...s.sessions],
          logs: [...s.logs, { id: uid(), at: now, kind: 'block_started', sessionId: session.id, minutes: durationMin }],
          // Un bloqueo manda sobre cualquier «entrar igualmente» pendiente.
          allowances: s.allowances.filter((a) => !targetIds.includes(a.targetId)),
          usage: [...s.usage, ...closing.flatMap((a) => usageFromAllowance(a.targetId, a.grantedAt, a.until, now))],
          prefs: templateId ? { ...s.prefs, lastBlock: { templateId, durationMin } } : s.prefs,
        })
        return session
      },

      extendBlock(minutes) {
        const active = getActiveSession(get().sessions, Date.now())
        if (!active) return
        set((s) => ({
          sessions: s.sessions.map((x) =>
            x.id === active.id ? { ...x, endsAt: x.endsAt + minutes * MINUTE, durationMin: x.durationMin + minutes } : x,
          ),
        }))
      },

      cancelBlock(sessionId) {
        const now = Date.now()
        const session = get().sessions.find((x) => x.id === sessionId)
        if (!session || session.status !== 'active') return
        const elapsed = Math.max(0, Math.round((Math.min(now, session.endsAt) - session.startedAt) / MINUTE))
        set((s) => ({
          sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, status: 'cancelled', endedAt: now } : x)),
          logs: [...s.logs, { id: uid(), at: now, kind: 'block_cancelled', sessionId, minutes: elapsed }],
        }))
      },

      completeExpiredBlocks(now) {
        const expired = get().sessions.filter((x) => x.status === 'active' && x.endsAt <= now)
        if (expired.length === 0) return []
        const ids = new Set(expired.map((x) => x.id))
        set((s) => ({
          sessions: s.sessions.map((x) => (ids.has(x.id) ? { ...x, status: 'completed', endedAt: x.endsAt } : x)),
          logs: [
            ...s.logs,
            ...expired.map(
              (x): ActivityLog => ({ id: uid(), at: x.endsAt, kind: 'block_completed', sessionId: x.id, minutes: x.durationMin }),
            ),
          ],
        }))
        return expired
      },

      addTemplate(input) {
        const t: QuickTemplate = { ...input, id: uid() }
        set((s) => ({ templates: [...s.templates, t] }))
        return t
      },

      updateTemplate(id, patch) {
        set((s) => ({ templates: s.templates.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
      },

      removeTemplate(id) {
        set((s) => ({
          templates: s.templates.filter((t) => t.id !== id),
          prefs: s.prefs.lastBlock.templateId === id ? { ...s.prefs, lastBlock: { ...s.prefs.lastBlock, templateId: null } } : s.prefs,
        }))
      },

      addTargetFromCatalog(catalogId) {
        const entry = CATALOG.find((c) => c.id === catalogId)
        if (!entry) throw new Error(`No existe la sugerencia ${catalogId}`)
        const existing = get().targets.find((t) => t.catalogId === catalogId)
        const target = existing ?? targetFromCatalog(entry)
        if (!existing) set((s) => ({ targets: [...s.targets, target] }))
        if (!get().breathRules.some((r) => r.targetId === target.id)) {
          set((s) => ({
            breathRules: [...s.breathRules, { ...newRule(target.id, entry.phrase), pauseSeconds: entry.pauseSeconds }],
          }))
        }
        return target
      },

      addCustomTarget(raw) {
        const input = raw.trim()
        if (!input) return null
        const isWeb = looksLikeDomain(input)
        const value = isWeb ? normalizeDomain(input) : input
        const s = get()
        const existing = s.targets.find((t) =>
          isWeb
            ? t.kind === 'web' && t.match.some((m) => value === m || value.endsWith(`.${m}`))
            : normalizeText(t.name) === normalizeText(value),
        )
        if (existing) {
          get().ensureRule(existing.id)
          return existing
        }
        const label = isWeb ? (value.split('.').slice(-2, -1)[0] ?? value) : value
        const name = isWeb ? label.charAt(0).toUpperCase() + label.slice(1) : value
        const target: DistractionTarget = {
          id: uid(),
          kind: isWeb ? 'web' : 'app',
          name,
          match: [value],
          category: 'entertainment',
          productivity: 'unproductive',
          hue: hueFromName(name),
          monogram: name.charAt(0).toUpperCase(),
        }
        set((st) => ({ targets: [...st.targets, target], breathRules: [...st.breathRules, newRule(target.id)] }))
        return target
      },

      ensureRule(targetId) {
        const existing = get().breathRules.find((r) => r.targetId === targetId)
        if (existing) {
          if (!existing.enabled) get().updateRule(existing.id, { enabled: true })
          return { ...existing, enabled: true }
        }
        const target = get().targets.find((t) => t.id === targetId)
        const entry = target?.catalogId ? CATALOG.find((c) => c.id === target.catalogId) : undefined
        const rule = entry ? { ...newRule(targetId, entry.phrase), pauseSeconds: entry.pauseSeconds } : newRule(targetId)
        set((s) => ({ breathRules: [...s.breathRules, rule] }))
        return rule
      },

      updateTarget(id, patch) {
        set((s) => ({ targets: s.targets.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
      },

      setProductivity(id, productivity) {
        get().updateTarget(id, { productivity })
      },

      updateRule(id, patch) {
        set((s) => ({ breathRules: s.breathRules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
      },

      removeRule(id) {
        const s = get()
        const rule = s.breathRules.find((r) => r.id === id)
        if (!rule) return
        set({
          breathRules: s.breathRules.filter((r) => r.id !== id),
          allowances: s.allowances.filter((a) => a.targetId !== rule.targetId),
        })
      },

      logBreath(entry) {
        set((s) => ({ logs: [...s.logs, { id: uid(), at: Date.now(), ...entry }] }))
      },

      logShieldHit(targetId, ref) {
        set((s) => ({ logs: [...s.logs, { id: uid(), at: Date.now(), kind: 'shield_hit', targetId, ...ref }] }))
      },

      grantAllowance(targetId, minutes, reminderEveryMin) {
        const now = Date.now()
        const until = now + minutes * MINUTE
        const next = reminderEveryMin && reminderEveryMin < minutes ? now + reminderEveryMin * MINUTE : null
        const previous = get().allowances.find((a) => a.targetId === targetId)
        set((s) => ({
          allowances: [...s.allowances.filter((a) => a.targetId !== targetId), { targetId, grantedAt: now, until, nextReminderAt: next }],
          usage: previous ? [...s.usage, ...usageFromAllowance(targetId, previous.grantedAt, previous.until, now)] : s.usage,
        }))
      },

      snoozeReminder(targetId, reminderEveryMin) {
        const now = Date.now()
        set((s) => ({
          allowances: s.allowances.map((a) => {
            if (a.targetId !== targetId) return a
            const next = reminderEveryMin ? now + reminderEveryMin * MINUTE : null
            return { ...a, nextReminderAt: next && next < a.until ? next : null }
          }),
        }))
      },

      clearAllowance(targetId) {
        const now = Date.now()
        const allowance = get().allowances.find((a) => a.targetId === targetId)
        if (!allowance) return
        set((s) => ({
          allowances: s.allowances.filter((a) => a.targetId !== targetId),
          usage: [...s.usage, ...usageFromAllowance(targetId, allowance.grantedAt, allowance.until, now)],
        }))
      },

      addRoutine(input) {
        const routine: Routine = { ...input, id: uid(), createdAt: Date.now() }
        set((s) => ({ routines: [...s.routines, routine] }))
        return routine
      },

      updateRoutine(id, patch) {
        set((s) => ({ routines: s.routines.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
      },

      removeRoutine(id) {
        set((s) => ({ routines: s.routines.filter((r) => r.id !== id) }))
      },

      setRoutineEnabled(id, enabled) {
        get().updateRoutine(id, { enabled })
      },

      addRoutineFromTemplate(templateId) {
        const tpl = ROUTINE_TEMPLATES.find((t) => t.id === templateId)
        if (!tpl) return null
        const existing = get().routines.find((r) => r.templateId === templateId)
        if (existing) {
          get().setRoutineEnabled(existing.id, true)
          return existing
        }
        return get().addRoutine({
          name: tpl.name,
          emoji: tpl.emoji,
          days: [...tpl.days],
          allDay: false,
          start: tpl.start,
          end: tpl.end,
          mode: tpl.mode,
          targetIds: routineTargets(get().targets, templateId),
          enabled: true,
          templateId,
        })
      },

      restartChallenge(lengthDays) {
        set((s) => ({
          challenge: {
            ...s.challenge,
            lengthDays: lengthDays ?? s.challenge.lengthDays,
            startedOn: dayKey(Date.now()),
            attempt: s.challenge.attempt + 1,
          },
        }))
      },

      setPrefs(patch) {
        set((s) => ({ prefs: { ...s.prefs, ...patch } }))
      },

      setProfile(patch) {
        set((s) => ({ profile: { ...s.profile, ...patch } }))
      },

      resetDemo() {
        const { theme, accent } = get().prefs
        const fresh = createSeedState(Date.now())
        set({ ...fresh, prefs: { ...fresh.prefs, theme, accent } })
      },

      clearAll() {
        const { prefs } = get()
        set(createEmptyState(Date.now(), { ...defaultPreferences(), theme: prefs.theme, accent: prefs.accent }))
      },
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => pickPersisted(s),
      // La versión 1 tenía otro modelo (sin uso de apps ni plantillas): se empieza con datos de ejemplo nuevos.
      migrate: (persisted, version) => {
        if (version >= STORAGE_VERSION) return persisted as PersistedState
        const fresh = createSeedState(Date.now())
        const old = (persisted ?? {}) as Partial<PersistedState>
        const theme = old.prefs?.theme
        return { ...fresh, prefs: { ...fresh.prefs, theme: theme === 'light' || theme === 'system' ? theme : 'dark' } }
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>
        const cutoff = Date.now() - KEEP_DAYS * DAY
        return {
          ...current,
          ...p,
          prefs: { ...current.prefs, ...(p.prefs ?? {}) },
          logs: (p.logs ?? current.logs).filter((l) => l.at >= cutoff),
          usage: (p.usage ?? current.usage).filter((u) => u.end >= cutoff),
        }
      },
    },
  ),
)

/** Varias ventanas (la principal y el popover de la barra de menú) comparten estado. */
if (typeof window !== 'undefined') {
  // La primera vez guardamos ya los datos de ejemplo, para que no cambien al recargar.
  if (safeStorage.getItem(STORAGE_KEY) === null) useApp.setState({})
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) void useApp.persist.rehydrate()
  })
}

export const getApp = () => useApp.getState()
