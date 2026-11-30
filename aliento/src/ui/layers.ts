import { useEffect, useRef } from 'react'

/**
 * Pila de capas (modales, lanzador, respiros…). Solo la de arriba responde a
 * Escape, así un diálogo de compromiso abierto sobre el escudo no cierra los dos.
 */
const stack: symbol[] = []

export function useLayer(open: boolean, onEscape?: () => void) {
  const handler = useRef(onEscape)
  useEffect(() => {
    handler.current = onEscape
  })
  useEffect(() => {
    if (!open) return
    const id = Symbol('layer')
    stack.push(id)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || stack[stack.length - 1] !== id) return
      e.preventDefault()
      e.stopPropagation()
      handler.current?.()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const i = stack.indexOf(id)
      if (i >= 0) stack.splice(i, 1)
    }
  }, [open])
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Mantiene el foco dentro del panel y lo devuelve al cerrar. */
export function useFocusTrap(open: boolean, panel: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const focusFirst = window.setTimeout(() => {
      const root = panel.current
      if (!root) return
      const target = root.querySelector<HTMLElement>('[data-autofocus]') ?? root.querySelector<HTMLElement>(FOCUSABLE) ?? root
      target.focus({ preventScroll: true })
    }, 40)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    panel.current?.addEventListener('keydown', onKey)
    const node = panel.current
    return () => {
      window.clearTimeout(focusFirst)
      node?.removeEventListener('keydown', onKey)
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    }
  }, [open, panel])
}
