import type { Route } from '../hooks/useHashRoute'

export type TabRoute = 'rutina' | 'inicio'

export interface ScreenInfo {
  title: string
  /** Pestaña de la que cuelga (para el botón atrás y la pestaña activa). */
  parent: TabRoute | null
}

export const SCREENS: Record<Exclude<Route, 'menubar'>, ScreenInfo> = {
  inicio: { title: 'Inicio', parent: null },
  rutina: { title: 'Rutina', parent: null },
  programadas: { title: 'Programadas', parent: 'rutina' },
  reto: { title: 'Reto', parent: 'rutina' },
  perfil: { title: 'Perfil', parent: 'inicio' },
  ajustes: { title: 'Ajustes', parent: 'inicio' },
  respiros: { title: 'Respiros', parent: 'inicio' },
}

/** Pestaña que se ve activa en la barra inferior. */
export function activeTab(route: Route): TabRoute | null {
  if (route === 'inicio' || route === 'rutina') return route
  if (route === 'programadas' || route === 'reto') return 'rutina'
  return null
}

/** Orden de los atajos 1 y 2. */
export const TAB_ORDER: TabRoute[] = ['inicio', 'rutina']
