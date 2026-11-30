import type { DayKey, Timestamp, Weekday } from '../domain/types'

export const SECOND = 1000
export const MINUTE = 60 * SECOND
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR

const pad = (n: number) => String(n).padStart(2, '0')

/** «YYYY-MM-DD» en hora local. */
export function dayKey(d: Date | Timestamp): DayKey {
  const date = typeof d === 'number' ? new Date(d) : d
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDayKey(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = parseDayKey(key)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}

/** Días naturales de `a` a `b` (positivo si b es posterior). Inmune al cambio de hora. */
export function diffDays(a: DayKey, b: DayKey): number {
  const da = parseDayKey(a)
  const db = parseDayKey(b)
  const ua = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())
  const ub = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate())
  return Math.round((ub - ua) / DAY)
}

export function startOfDay(d: Date | Timestamp): Timestamp {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x.getTime()
}

/** 0 = lunes … 6 = domingo. */
export function weekdayOf(d: Date | Timestamp | DayKey): Weekday {
  const date = typeof d === 'string' ? parseDayKey(d) : new Date(d)
  return ((date.getDay() + 6) % 7) as Weekday
}

/** Minutos desde medianoche, con decimales. */
export function minutesOfDay(d: Date | Timestamp): number {
  const x = new Date(d)
  return x.getHours() * 60 + x.getMinutes() + x.getSeconds() / 60 + x.getMilliseconds() / 60000
}

export function parseHM(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function hmToString(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

/** Timestamp del día `key` a la hora indicada («HH:MM» o minutos; admite más de 24 h). */
export function atTime(key: DayKey, hm: string | number): Timestamp {
  const minutes = typeof hm === 'string' ? parseHM(hm) : hm
  const d = parseDayKey(key)
  d.setMinutes(minutes)
  return d.getTime()
}

const clockFmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false })
const longDateFmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const shortDateFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const weekdayShortFmt = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
const monthShortFmt = new Intl.DateTimeFormat('es-ES', { month: 'short' })
const sinceFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })

/** «17:45». */
export function formatClock(ts: Timestamp | Date): string {
  return clockFmt.format(ts)
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** «lunes, 30 de noviembre». */
export function formatLongDate(d: Date | Timestamp | DayKey): string {
  return longDateFmt.format(typeof d === 'string' ? parseDayKey(d) : d)
}

/** «30 nov». */
export function formatShortDate(d: Date | Timestamp | DayKey): string {
  return shortDateFmt.format(typeof d === 'string' ? parseDayKey(d) : d).replace('.', '')
}

/** «2 de noviembre de 2026». */
export function formatSince(d: DayKey): string {
  return sinceFmt.format(parseDayKey(d))
}

/** Fecha de la barra de menú de macOS: «lun 30 nov». */
export function formatMenuBarDate(d: Date | Timestamp): string {
  const wd = weekdayShortFmt.format(d).replace('.', '')
  const mo = monthShortFmt.format(d).replace('.', '')
  return `${wd} ${new Date(d).getDate()} ${mo}`
}

/** Cuenta atrás: «4:07», «24:13» o «1:02:03». */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** «25 min», «1 h», «1 h 30 min». */
export function formatDuration(min: number): string {
  const total = Math.max(0, Math.round(min))
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** Formato compacto del panel: «1h 28min», «2h», «26 min». */
export function formatHm(min: number): string {
  const total = Math.max(0, Math.round(min))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}

/** «30/11/26». */
export function formatDdMmYy(d: Date | Timestamp | DayKey): string {
  const date = typeof d === 'string' ? parseDayKey(d) : new Date(d)
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${String(date.getFullYear()).slice(-2)}`
}

/** «Ahora mismo», «Hace 12 min», «Hace 2 h», «Ayer, 17:30», «23 nov, 10:15». */
export function formatRelative(ts: Timestamp, now: Timestamp): string {
  const diff = now - ts
  if (diff < MINUTE) return 'Ahora mismo'
  if (diff < HOUR) return `Hace ${Math.floor(diff / MINUTE)} min`
  const today = dayKey(now)
  const day = dayKey(ts)
  if (day === today) return `Hace ${Math.floor(diff / HOUR)} h`
  if (diffDays(day, today) === 1) return `Ayer, ${formatClock(ts)}`
  return `${formatShortDate(ts)}, ${formatClock(ts)}`
}

/** Saludo según la hora. */
export function greeting(d: Date | Timestamp): string {
  const h = new Date(d).getHours()
  if (h >= 6 && h < 14) return 'Buenos días'
  if (h >= 14 && h < 21) return 'Buenas tardes'
  return 'Buenas noches'
}
