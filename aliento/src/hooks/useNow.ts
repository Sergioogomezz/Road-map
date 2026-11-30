import { useSyncExternalStore } from 'react'

/**
 * Reloj compartido: un único temporizador alineado al segundo para toda la
 * app. Los componentes que solo necesitan el minuto (`useMinute`) no se
 * vuelven a pintar cada segundo.
 */
let now = Date.now()
let timer: number | undefined
const listeners = new Set<() => void>()

function loop() {
  now = Date.now()
  listeners.forEach((l) => l())
  timer = window.setTimeout(loop, 1000 - (now % 1000) + 8)
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  if (timer === undefined) {
    now = Date.now()
    timer = window.setTimeout(loop, 1000 - (now % 1000) + 8)
  }
  return () => {
    listeners.delete(cb)
    if (listeners.size === 0 && timer !== undefined) {
      window.clearTimeout(timer)
      timer = undefined
    }
  }
}

export function useNow(): number {
  return useSyncExternalStore(subscribe, () => now, () => now)
}

export function useMinute(): number {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(now / 60_000) * 60_000,
    () => Math.floor(now / 60_000) * 60_000,
  )
}
