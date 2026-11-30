import { APP_NAME } from '../../domain/catalog'
import type { ChallengeDayStatus } from '../../domain/logic'
import { formatDuration } from '../../lib/time'

export interface ShareCardData {
  lengthDays: number
  dayNumber: number
  completed: number
  streak: number
  statuses: ChallengeDayStatus[]
  recoveredMin: number
  returned: number
  focusMin: number
  theme: 'dark' | 'light'
  date: Date
}

export const CARD_W = 1080
export const CARD_H = 1350

const FONT = '"Figtree Variable", Figtree, -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, "Segoe UI", Roboto, sans-serif'

const PALETTE = {
  dark: { bg: '#0B0B0C', card: '#1B1B1D', fg: '#FFFFFF', fg2: '#A1A1A6', fg3: '#6E6E73', line: 'rgba(255,255,255,0.08)', empty: 'rgba(255,255,255,0.07)', check: '#0B0B0C' },
  light: { bg: '#F2F2F7', card: '#FFFFFF', fg: '#0B0B0C', fg2: '#6C6C70', fg3: '#8E8E93', line: 'rgba(0,0,0,0.08)', empty: 'rgba(0,0,0,0.06)', check: '#FFFFFF' },
}

/** Lee el acento actual (pizarra, salvia o índigo) en su versión clara u oscura. */
function readAccent(theme: 'dark' | 'light') {
  const css = getComputedStyle(document.documentElement)
  const pick = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
  return theme === 'dark'
    ? { fill: pick('--a-d', '#74D98D'), text: pick('--at-d', '#8FE3A5') }
    : { fill: pick('--a-l', '#2FB459'), text: pick('--at-l', '#23974A') }
}

function withAlpha(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/**
 * Dibuja la tarjeta para compartir (1080 × 1350, formato 4:5): sobria, con la
 * cuadrícula de los 21 días, los días completados, el tiempo recuperado y los
 * respiros superados.
 */
export function drawShareCard(canvas: HTMLCanvasElement, d: ShareCardData) {
  canvas.width = CARD_W
  canvas.height = CARD_H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const p = PALETTE[d.theme]
  const accent = readAccent(d.theme)
  const M = 88

  ctx.fillStyle = p.bg
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  const glow = ctx.createRadialGradient(CARD_W * 0.9, 40, 0, CARD_W * 0.9, 40, CARD_W * 0.95)
  glow.addColorStop(0, withAlpha(accent.fill, d.theme === 'dark' ? 0.32 : 0.2))
  glow.addColorStop(1, withAlpha(accent.fill, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, CARD_W, CARD_H)

  // Marca
  ctx.lineWidth = 5
  ctx.strokeStyle = withAlpha(accent.fill, 0.65)
  ctx.beginPath()
  ctx.arc(M + 24, 118, 24, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = accent.text
  ctx.beginPath()
  ctx.arc(M + 24, 118, 13, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = p.fg
  ctx.font = `600 38px ${FONT}`
  ctx.textBaseline = 'middle'
  ctx.fillText(APP_NAME.toLowerCase(), M + 66, 120)

  // Titular
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = p.fg2
  ctx.font = `500 38px ${FONT}`
  ctx.fillText(`Reto ${d.lengthDays} días`, M, 278)
  ctx.fillStyle = p.fg
  ctx.font = `700 118px ${FONT}`
  const day = Math.min(d.lengthDays, Math.max(1, d.dayNumber))
  ctx.fillText(d.dayNumber > d.lengthDays ? `${d.completed} de ${d.lengthDays}` : `Día ${day} de ${d.lengthDays}`, M - 4, 400)
  ctx.fillStyle = p.fg2
  ctx.font = `400 36px ${FONT}`
  const streakLine =
    d.streak > 1 ? `${d.streak} días seguidos usando mi Mac con intención.` : 'Usando mi Mac con intención, día a día.'
  ctx.fillText(streakLine, M, 466)

  // Cuadrícula de días (7 por fila); si hay más de tres filas, las casillas encogen.
  const cols = 7
  const gap = 20
  const rows = Math.max(1, Math.ceil(d.statuses.length / cols))
  const gridH = 3 * ((CARD_W - M * 2 - gap * (cols - 1)) / cols) + 2 * gap
  const cell = Math.min((CARD_W - M * 2 - gap * (cols - 1)) / cols, (gridH - gap * (rows - 1)) / rows)
  const left = (CARD_W - (cols * cell + (cols - 1) * gap)) / 2
  const top = 548 + (gridH - (rows * cell + (rows - 1) * gap)) / 2
  d.statuses.forEach((status, i) => {
    const x = left + (i % cols) * (cell + gap)
    const y = top + Math.floor(i / cols) * (cell + gap)
    roundRect(ctx, x, y, cell, cell, 22)
    if (status === 'done') {
      ctx.fillStyle = accent.fill
      ctx.fill()
      ctx.strokeStyle = p.check
      ctx.lineWidth = 7
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(x + cell * 0.32, y + cell * 0.52)
      ctx.lineTo(x + cell * 0.45, y + cell * 0.64)
      ctx.lineTo(x + cell * 0.69, y + cell * 0.38)
      ctx.stroke()
    } else if (status === 'today') {
      ctx.fillStyle = withAlpha(accent.fill, 0.16)
      ctx.fill()
      ctx.strokeStyle = accent.fill
      ctx.lineWidth = 5
      roundRect(ctx, x + 2.5, y + 2.5, cell - 5, cell - 5, 20)
      ctx.stroke()
      ctx.fillStyle = accent.text
      ctx.font = `600 34px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(i + 1), x + cell / 2, y + cell / 2 + 2)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
    } else {
      ctx.fillStyle = p.empty
      ctx.fill()
      ctx.fillStyle = p.fg3
      ctx.font = `500 30px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(status === 'missed' ? '–' : String(i + 1), x + cell / 2, y + cell / 2 + 2)
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
    }
  })

  // Cifras
  const statsTop = 548 + gridH + 96
  const stats = [
    { value: formatDuration(d.recoveredMin), label: 'tiempo recuperado' },
    { value: String(d.returned), label: 'respiros superados' },
    { value: String(d.completed), label: d.completed === 1 ? 'día completado' : 'días completados' },
  ]
  const colW = (CARD_W - M * 2) / 3
  stats.forEach((s, i) => {
    const x = M + i * colW
    ctx.fillStyle = p.fg
    ctx.font = `650 60px ${FONT}`
    let size = 60
    while (ctx.measureText(s.value).width > colW - 24 && size > 36) {
      size -= 2
      ctx.font = `650 ${size}px ${FONT}`
    }
    ctx.fillText(s.value, x, statsTop)
    ctx.fillStyle = p.fg3
    ctx.font = `400 30px ${FONT}`
    ctx.fillText(s.label, x, statsTop + 48)
  })

  // Pie
  const footY = CARD_H - 96
  ctx.fillStyle = p.line
  ctx.fillRect(M, footY - 58, CARD_W - M * 2, 2)
  ctx.fillStyle = p.fg2
  ctx.font = `500 30px ${FONT}`
  ctx.fillText('aliento · Usa tu Mac con intención.', M, footY)
  const date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(d.date)
  ctx.textAlign = 'right'
  ctx.fillStyle = p.fg3
  ctx.fillText(date, CARD_W - M, footY)
  ctx.textAlign = 'left'
}
