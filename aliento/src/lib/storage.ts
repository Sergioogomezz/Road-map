import type { StateStorage } from 'zustand/middleware'

/**
 * localStorage puede no existir o lanzar (ventanas privadas, iframes con
 * sandbox, cuotas llenas). Si falla, guardamos en memoria y la app sigue.
 */
const memory = new Map<string, string>()

export const safeStorage: StateStorage = {
  getItem(name) {
    try {
      return window.localStorage.getItem(name) ?? memory.get(name) ?? null
    } catch {
      return memory.get(name) ?? null
    }
  },
  setItem(name, value) {
    memory.set(name, value)
    try {
      window.localStorage.setItem(name, value)
    } catch {
      /* sin almacenamiento persistente: nos quedamos en memoria */
    }
  },
  removeItem(name) {
    memory.delete(name)
    try {
      window.localStorage.removeItem(name)
    } catch {
      /* ignorado */
    }
  },
}
