import { useEffect } from 'react'
import { TAB_ORDER } from '../layout/nav'
import { bridge } from '../platform/bridge'
import { getUI } from '../store/ui'
import { navigate, type Route } from './useHashRoute'

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

const anyLayerOpen = () => {
  const ui = getUI()
  return Boolean(ui.overlay || ui.palette || ui.newBlock || ui.confirm || ui.routineEditor || ui.share || ui.templateEditor || ui.challengeSheet)
}

/**
 * Atajos globales: ⌘K (o Ctrl+K) abre el lanzador rápido; N, el bloqueo
 * rápido; 1 y 2, Inicio y Rutina. En Electron llegan además desde el menú nativo.
 */
export function useHotkeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      const ui = getUI()
      if (mod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (ui.overlay || ui.confirm) return
        ui.setPalette(!ui.palette)
        return
      }
      if (mod || e.altKey || isTyping(e.target) || anyLayerOpen()) return
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        ui.setNewBlock(true)
        return
      }
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= TAB_ORDER.length) navigate(TAB_ORDER[n - 1])
    }
    window.addEventListener('keydown', onKey)

    const offMenu = bridge.onMenuAction((action) => {
      const ui = getUI()
      if (action.type === 'navigate') navigate(action.route as Route)
      if (action.type === 'new-block' && !ui.overlay) ui.setNewBlock(true)
      if (action.type === 'command-palette' && !ui.overlay) ui.setPalette(true)
    })

    return () => {
      window.removeEventListener('keydown', onKey)
      offMenu()
    }
  }, [])
}
