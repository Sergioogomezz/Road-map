import { useEffect } from 'react'
import { APP_NAME } from '../domain/catalog'
import { activeRoutines, getActiveSession, matchTarget, routineEndsAt } from '../domain/logic'
import { celebrateIfDayCompleted, openTarget, promptAllowance, todayGoalMet } from '../features/actions'
import { bridge } from '../platform/bridge'
import { getApp } from '../store/app'
import { getUI } from '../store/ui'
import { formatClock, formatCountdown, formatDuration, MINUTE } from '../lib/time'

/**
 * El «motor» de Aliento. Una vez por segundo:
 *  1. cierra los bloqueos que han llegado a su fin,
 *  2. lanza los respiros de recordatorio de «entrar igualmente»,
 *  3. avisa cuando empieza una rutina,
 *  4. sincroniza la barra de menú (Electron) y el título de la ventana.
 * Solo corre en la ventana principal.
 */
export function useEngine() {
  useEffect(() => {
    let prevActive: Set<string> | null = null
    let lastTray = ''

    const tick = () => {
      const now = Date.now()
      const app = getApp()
      const ui = getUI()

      const goalBefore = todayGoalMet()
      const done = app.completeExpiredBlocks(now)
      for (const s of done) {
        ui.toast({
          tone: 'success',
          title: 'Bloqueo completado',
          body: s.label ? `${formatDuration(s.durationMin)} para «${s.label}».` : `${formatDuration(s.durationMin)} solo para lo tuyo.`,
        })
      }
      if (done.length) celebrateIfDayCompleted(goalBefore)

      if (!ui.overlay) {
        const { allowances } = getApp()
        for (const a of allowances.filter((x) => x.until <= now - 5 * MINUTE)) app.clearAllowance(a.targetId)
        const timeUp = allowances.find((a) => a.until <= now && a.until > now - 5 * MINUTE)
        const reminder = allowances.find((a) => a.until > now && a.nextReminderAt !== null && a.nextReminderAt <= now)
        if (timeUp) promptAllowance(timeUp, 'timeup')
        else if (reminder) promptAllowance(reminder, 'reminder')
      }

      const state = getApp()
      const active = activeRoutines(state.routines, now)
      if (prevActive) {
        for (const r of active) {
          if (prevActive.has(r.id)) continue
          const until = formatClock(routineEndsAt(r, now))
          ui.toast({
            tone: r.mode === 'block' ? 'focus' : 'neutral',
            title: `Empieza «${r.name}»`,
            body: r.mode === 'block' ? `Bloqueo total hasta las ${until}.` : `Respiro antes de entrar hasta las ${until}.`,
          })
        }
      }
      prevActive = new Set(active.map((r) => r.id))

      const session = getActiveSession(state.sessions, now)
      const blockRoutine = active.find((r) => r.mode === 'block')
      const busy = Boolean(session || blockRoutine)
      const title = session && state.prefs.menuBarCountdown ? formatCountdown(session.endsAt - now) : ''
      const tooltip = session
        ? `Foco hasta las ${formatClock(session.endsAt)}`
        : blockRoutine
          ? `«${blockRoutine.name}» hasta las ${formatClock(routineEndsAt(blockRoutine, now))}`
          : APP_NAME
      const trayKey = `${title}|${tooltip}|${busy}`
      if (trayKey !== lastTray) {
        lastTray = trayKey
        bridge.updateTray({ title, tooltip, active: busy })
      }
      const docTitle = session ? `${formatCountdown(session.endsAt - now)} · ${APP_NAME}` : `${APP_NAME} para Mac`
      if (document.title !== docTitle) document.title = docTitle
    }

    tick()
    const id = window.setInterval(tick, 1000)
    const offIntercept = bridge.onIntercept((req) => {
      const target = matchTarget(getApp().targets, req.value)
      if (target) openTarget(target.id)
    })
    return () => {
      window.clearInterval(id)
      offIntercept()
    }
  }, [])
}
