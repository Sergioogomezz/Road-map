/** Id único corto. Usa crypto.randomUUID cuando existe (https, localhost, Electron). */
export function uid(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID().slice(0, 13)
  } catch {
    /* contexto no seguro: seguimos con el plan B */
  }
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}
