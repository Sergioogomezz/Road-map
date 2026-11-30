/**
 * Acciones que cruzan estado persistente e interfaz: abrir una web o app,
 * decidir en un respiro, lanzar bloqueos y las acciones protegidas por el
 * modo compromiso. Son funciones normales: las usan la interfaz, el lanzador
 * ⌘K, el menú nativo y, en Electron, la interceptación real.
 */
import { CHALLENGES, DEFAULT_PHRASE } from '../domain/catalog'
import {
  attemptsOnDay,
  dayMeetsGoal,
  distractingTargets,
  getActiveSession,
  isRoutineActive,
  resolveIntervention,
  statsFromLogs,
  summarizeChallenge,
  groupLogsByDay,
} from '../domain/logic'
import type { Allowance, DetoxChallengeId, ID, ResolvedBreath } from '../domain/types'
import { getApp } from '../store/app'
import { getUI, type Overlay } from '../store/ui'
import { dayKey, formatClock, formatCountdown, formatDuration, MINUTE } from '../lib/time'

type BreathOverlay = Extract<Overlay, { kind: 'breath' }>

const targetName = (id: ID) => getApp().targets.find((t) => t.id === id)?.name ?? 'esa web'

export function todayGoalMet(): boolean {
  const app = getApp()
  const key = dayKey(Date.now())
  const logs = app.logs.filter((l) => dayKey(l.at) === key)
  return dayMeetsGoal(statsFromLogs(key, logs, app.prefs.minutesPerAvoided), app.challenge.goal)
}

/** Si una decisión acaba de completar el día del reto, lo celebramos (con calma). */
export function celebrateIfDayCompleted(before: boolean) {
  if (before || !todayGoalMet()) return
  const app = getApp()
  const summary = summarizeChallenge(app.challenge, groupLogsByDay(app.logs), Date.now(), app.prefs.minutesPerAvoided)
  if (!summary.today.inChallenge) return
  getUI().toast({
    tone: 'success',
    title: `Día ${summary.dayNumber} del reto, completado`,
    body: summary.streak > 1 ? `Llevas ${summary.streak} días seguidos. Mañana, uno más.` : 'Primer día hecho. Así se empieza.',
    action: { label: 'Ver reto', run: () => (window.location.hash = 'reto') },
  })
}

// ─── Abrir una web o app (simulador, ⌘K o interceptación real) ─────────────

export function openTarget(targetId: ID) {
  const app = getApp()
  const ui = getUI()
  const now = Date.now()
  const target = app.targets.find((t) => t.id === targetId)
  if (!target) return
  const res = resolveIntervention(app, targetId, now)
  switch (res.type) {
    case 'block':
      app.logShieldHit(targetId, res.source === 'session' ? { sessionId: res.session.id } : { routineId: res.routine.id })
      ui.showOverlay({ kind: 'shield', targetId })
      return
    case 'allowed':
      ui.toast({
        title: `Ya estás dentro de ${target.name}`,
        body: `Te quedan ${formatCountdown(res.allowance.until - now)}. Al terminar aparecerá un respiro.`,
      })
      return
    case 'breath':
      ui.showOverlay({
        kind: 'breath',
        targetId,
        context: 'attempt',
        breath: res.rule,
        attempt: attemptsOnDay(app.logs, targetId, dayKey(now)) + 1,
      })
      return
    case 'none':
      ui.toast({
        title: `${target.name} se abriría sin pausa`,
        body: 'Ahora mismo no tiene respiro ni bloqueo.',
        action: {
          label: 'Añadir respiro',
          run: () => {
            getApp().ensureRule(targetId)
            getUI().toast({ tone: 'success', title: `Respiro activado para ${target.name}` })
          },
        },
      })
  }
}

/** Vista previa desde Respiros: no cuenta en las estadísticas. */
export function previewBreath(targetId: ID) {
  const app = getApp()
  const rule = app.breathRules.find((r) => r.targetId === targetId)
  if (!rule) return
  getUI().showOverlay({
    kind: 'breath',
    targetId,
    context: 'preview',
    breath: { pauseSeconds: rule.pauseSeconds, phrase: rule.phrase.trim() || DEFAULT_PHRASE, reminderEveryMin: rule.reminderEveryMin },
    attempt: attemptsOnDay(app.logs, targetId, dayKey(Date.now())) + 1,
  })
}

/** Respiro de recordatorio o de fin de tiempo para un permiso de «entrar igualmente». */
export function promptAllowance(a: Allowance, context: 'reminder' | 'timeup') {
  const app = getApp()
  const rule = app.breathRules.find((r) => r.targetId === a.targetId)
  const name = targetName(a.targetId)
  const minutesIn = Math.max(1, Math.round((Date.now() - a.grantedAt) / MINUTE))
  const breath: ResolvedBreath = {
    pauseSeconds: rule?.pauseSeconds ?? 10,
    reminderEveryMin: rule?.reminderEveryMin ?? null,
    phrase:
      context === 'timeup'
        ? `Se acabó el tiempo que te diste en ${name}. ¿Lo dejas aquí?`
        : `Llevas ${formatDuration(minutesIn)} en ${name}. ¿Sigues aquí por algo concreto?`,
  }
  if (context === 'reminder') app.snoozeReminder(a.targetId, null)
  getUI().showOverlay({ kind: 'breath', targetId: a.targetId, context, breath, attempt: 0 })
}

// ─── Decisiones dentro del respiro ──────────────────────────────────────────

export function chooseReturn(o: BreathOverlay) {
  const app = getApp()
  const ui = getUI()
  if (o.context === 'preview') {
    ui.toast({ title: 'Así se verá tu respiro', body: 'La vista previa no cuenta en tus estadísticas.' })
    return
  }
  const before = todayGoalMet()
  app.logBreath({ kind: 'breath_returned', targetId: o.targetId, context: o.context === 'attempt' ? 'attempt' : 'reminder' })
  if (o.context !== 'attempt') app.clearAllowance(o.targetId)
  ui.toast({
    tone: 'success',
    title: o.context === 'attempt' ? 'Has vuelto a lo tuyo' : `Has cerrado ${targetName(o.targetId)} a tiempo`,
    body: `Unos ${app.prefs.minutesPerAvoided} min más para ti, según tu estimación.`,
  })
  celebrateIfDayCompleted(before)
}

export function chooseEnter(o: BreathOverlay, minutes: number, reason: string | null) {
  const app = getApp()
  const ui = getUI()
  const name = targetName(o.targetId)
  if (o.context === 'preview') {
    ui.toast({ title: 'Así se verá tu respiro', body: `Al entrar tendrías ${formatDuration(minutes)} en ${name}.` })
    return
  }
  app.logBreath({
    kind: 'breath_entered',
    targetId: o.targetId,
    context: o.context === 'attempt' ? 'attempt' : 'reminder',
    minutes,
    reason: reason ?? undefined,
  })
  if (o.context === 'reminder') {
    // Seguir dentro: el permiso no cambia, solo se aplaza el próximo recordatorio.
    app.snoozeReminder(o.targetId, o.breath.reminderEveryMin ?? minutes)
    ui.toast({ title: `Sigues en ${name}`, body: 'Te volveremos a preguntar en un rato.' })
    return
  }
  app.grantAllowance(o.targetId, minutes, o.breath.reminderEveryMin)
  ui.toast({
    title: `${formatDuration(minutes)} en ${name}`,
    body: o.breath.reminderEveryMin && o.breath.reminderEveryMin < minutes
      ? `Cada ${o.breath.reminderEveryMin} min aparecerá un respiro para cortar el scroll.`
      : 'Cuando se acabe el tiempo, aparecerá un respiro.',
  })
}

// ─── Bloqueos ───────────────────────────────────────────────────────────────

export interface QuickBlockOptions {
  templateId?: ID | null
  durationMin?: number
  targetIds?: ID[]
  label?: string
  emoji?: string
  challenge?: DetoxChallengeId
}

/** Empieza un bloqueo: de una plantilla (Focus, Estudiar…) o con lo que se indique. */
export function quickBlock(opts: QuickBlockOptions = {}) {
  const app = getApp()
  const ui = getUI()
  const now = Date.now()
  const active = getActiveSession(app.sessions, now)
  if (active) {
    ui.toast({
      tone: 'warning',
      title: 'Ya tienes un bloqueo en marcha',
      body: `Termina a las ${formatClock(active.endsAt)}. Puedes ampliarlo desde el bloqueo activo.`,
    })
    return null
  }
  const tpl = opts.templateId ? app.templates.find((t) => t.id === opts.templateId) : undefined
  const targetIds = opts.targetIds ?? tpl?.targetIds ?? distractingTargets(app.targets).map((t) => t.id)
  if (targetIds.length === 0) {
    ui.toast({ tone: 'warning', title: 'Elige al menos una app', body: 'Sin nada que apartar, no hay bloqueo que empezar.' })
    return null
  }
  const session = app.startBlock({
    durationMin: opts.durationMin ?? tpl?.durationMin ?? 45,
    targetIds,
    label: opts.label ?? tpl?.name ?? 'Foco',
    emoji: opts.emoji ?? tpl?.emoji ?? '🎯',
    templateId: tpl?.id,
    challenge: opts.challenge,
  })
  if (session) {
    ui.toast({
      tone: 'focus',
      title: `${session.emoji} ${session.label} en marcha`,
      body: `${targetIds.length === 1 ? '1 app' : `${targetIds.length} apps`} en pausa hasta las ${formatClock(session.endsAt)}.`,
    })
  }
  return session
}

/** Reto de desconexión de 24 o 48 horas: un bloqueo estricto de todo lo improductivo. */
export function startDetoxChallenge(id: DetoxChallengeId) {
  const def = CHALLENGES.find((c) => c.id === id)
  if (!def || def.kind !== 'detox') return null
  return quickBlock({ durationMin: def.hours * 60, label: `Reto ${def.label}`, emoji: '🏆', challenge: id })
}

export function extendActiveBlock(minutes: number) {
  const app = getApp()
  app.extendBlock(minutes)
  const s = getActiveSession(getApp().sessions, Date.now())
  if (s) getUI().toast({ tone: 'focus', title: `+${minutes} min de foco`, body: `Ahora termina a las ${formatClock(s.endsAt)}.` })
}

// ─── Acciones protegidas por el modo compromiso ─────────────────────────────

export function requestEndBlock(sessionId?: ID) {
  const app = getApp()
  const now = Date.now()
  const session = sessionId ? app.sessions.find((s) => s.id === sessionId) : getActiveSession(app.sessions, now)
  if (!session || session.status !== 'active') return
  const elapsedMin = Math.floor((now - session.startedAt) / MINUTE)
  const elapsed = elapsedMin < 1 ? 'menos de un minuto' : formatDuration(elapsedMin)
  getUI().askConfirm({
    variant: app.prefs.commitmentMode || session.committed ? 'commitment' : 'simple',
    title: '¿Terminar el bloqueo antes de tiempo?',
    body: `Llevas ${elapsed} de foco y quedan ${formatCountdown(session.endsAt - now)}. Lo que ya has hecho cuenta igual.`,
    confirmLabel: 'Terminar bloqueo',
    cancelLabel: 'Seguir en foco',
    onConfirm: () => {
      getApp().cancelBlock(session.id)
      getUI().toast({ title: 'Bloqueo terminado', body: `${elapsed.charAt(0).toUpperCase()}${elapsed.slice(1)} de foco que ya son tuyos.` })
    },
  })
}

export function requestToggleRoutine(id: ID, enabled: boolean) {
  const app = getApp()
  const routine = app.routines.find((r) => r.id === id)
  if (!routine) return
  const strictNow = routine.mode === 'block' && isRoutineActive(routine, Date.now())
  if (enabled || (!app.prefs.commitmentMode && !strictNow)) {
    app.setRoutineEnabled(id, enabled)
    return
  }
  getUI().askConfirm({
    variant: 'commitment',
    title: `¿Desactivar «${routine.name}»?`,
    body: strictNow
      ? 'Es una rutina en modo estricto y está activa ahora. Si después de la pausa sigues queriendo, escribe la frase.'
      : 'Tienes el modo compromiso activado. Si después de la pausa sigues queriendo, escribe la frase.',
    confirmLabel: 'Desactivar rutina',
    cancelLabel: 'Mantenerla',
    onConfirm: () => getApp().setRoutineEnabled(id, false),
  })
}

export function requestDeleteRoutine(id: ID) {
  const app = getApp()
  const routine = app.routines.find((r) => r.id === id)
  if (!routine) return
  const strictNow = routine.enabled && routine.mode === 'block' && isRoutineActive(routine, Date.now())
  getUI().askConfirm({
    variant: (app.prefs.commitmentMode && routine.enabled) || strictNow ? 'commitment' : 'simple',
    title: `¿Eliminar «${routine.name}»?`,
    body: 'La rutina desaparecerá de tu horario. Puedes volver a crearla cuando quieras.',
    confirmLabel: 'Eliminar rutina',
    cancelLabel: 'Cancelar',
    onConfirm: () => {
      getApp().removeRoutine(id)
      getUI().toast({ title: 'Rutina eliminada' })
    },
  })
}

export function requestDisableCommitment() {
  getUI().askConfirm({
    variant: 'commitment',
    title: '¿Desactivar el modo compromiso?',
    body: 'Quitarlo también exige la pausa y la frase. Es justo lo que lo hace útil.',
    confirmLabel: 'Desactivar',
    cancelLabel: 'Mantenerlo',
    onConfirm: () => {
      getApp().setPrefs({ commitmentMode: false })
      getUI().toast({ title: 'Modo compromiso desactivado' })
    },
  })
}
