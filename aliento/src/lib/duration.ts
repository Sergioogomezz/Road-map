/**
 * Interpreta lo que escribes en el lanzador rápido como una duración:
 * «90», «90 min», «1h», «1 h 30», «1h30», «1:30», «1,5 h», «2 horas».
 * Devuelve minutos (entre 5 y 12 h) o null si no parece una duración.
 */
export function parseDurationQuery(raw: string): number | null {
  const q = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/,/g, '.')
    .trim()
  if (!q) return null
  let minutes: number | null = null

  const clock = q.match(/^(\d{1,2}):(\d{2})$/)
  const hoursAndMinutes = q.match(/^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hora|horas)\s*(?:y\s*)?(\d{1,2})?\s*(?:m|min|mins|minuto|minutos)?$/)
  const onlyMinutes = q.match(/^(\d{1,3})\s*(?:m|min|mins|minuto|minutos)?$/)

  if (clock) minutes = Number(clock[1]) * 60 + Number(clock[2])
  else if (hoursAndMinutes) minutes = Math.round(Number(hoursAndMinutes[1]) * 60) + Number(hoursAndMinutes[2] ?? 0)
  else if (onlyMinutes) minutes = Number(onlyMinutes[1])

  if (minutes === null || !Number.isFinite(minutes)) return null
  if (minutes < 5 || minutes > 720) return null
  return minutes
}

/** Quita acentos y pasa a minúsculas para buscar sin fricción. */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

/** «https://www.YouTube.com/watch?v=1» → «youtube.com». */
export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^www\./, '')
    .split(/[/?#\s]/)[0]
    .replace(/:\d+$/, '')
}

/** ¿Parece un dominio? (tiene punto y no tiene espacios). */
export function looksLikeDomain(input: string): boolean {
  const d = normalizeDomain(input)
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)
}
