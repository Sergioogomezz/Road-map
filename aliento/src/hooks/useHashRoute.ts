import { useSyncExternalStore } from 'react'

export type Route = 'inicio' | 'rutina' | 'programadas' | 'reto' | 'perfil' | 'ajustes' | 'respiros' | 'menubar'

const ROUTES: Route[] = ['inicio', 'rutina', 'programadas', 'reto', 'perfil', 'ajustes', 'respiros', 'menubar']

/** Rutas antiguas (versión con barra lateral) que siguen funcionando. */
const ALIASES: Record<string, Route> = { rutinas: 'rutina', bloqueos: 'rutina' }

/** «#respiros» (o «#/respiros») → 'respiros'. Cualquier otra cosa lleva a inicio. */
function parse(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  const name = (ALIASES[raw] ?? raw) as Route
  return ROUTES.includes(name) ? name : 'inicio'
}

let cachedHash: string | null = null
let cachedRoute: Route = 'inicio'

function getSnapshot(): Route {
  if (location.hash !== cachedHash) {
    cachedHash = location.hash
    cachedRoute = parse(cachedHash)
  }
  return cachedRoute
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export function navigate(to: Route) {
  const hash = `#${to}`
  if (location.hash !== hash) location.hash = hash
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, getSnapshot, () => 'inicio')
}
