import { CalendarClock, CircleUser, House, ShieldCheck, Sprout, Wind, type LucideIcon } from 'lucide-react'
import type { Route } from '../hooks/useHashRoute'

export interface NavItem {
  route: Exclude<Route, 'menubar'>
  label: string
  short: string
  icon: LucideIcon
  subtitle: string
}

export const NAV: NavItem[] = [
  { route: 'inicio', label: 'Inicio', short: 'Inicio', icon: House, subtitle: 'Tu día de un vistazo' },
  { route: 'respiros', label: 'Respiros', short: 'Respiros', icon: Wind, subtitle: 'Pausas antes de entrar' },
  { route: 'bloqueos', label: 'Bloqueos', short: 'Bloqueos', icon: ShieldCheck, subtitle: 'Foco en un clic' },
  { route: 'rutinas', label: 'Rutinas', short: 'Rutinas', icon: CalendarClock, subtitle: 'Bloqueos automáticos' },
  { route: 'reto', label: 'Reto 21 días', short: 'Reto', icon: Sprout, subtitle: 'El hábito, día a día' },
  { route: 'perfil', label: 'Perfil', short: 'Perfil', icon: CircleUser, subtitle: 'Estadísticas y preferencias' },
]
