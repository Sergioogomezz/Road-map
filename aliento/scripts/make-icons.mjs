/**
 * Genera los iconos de macOS sin dependencias (PNG a mano con zlib):
 *  - electron/assets/trayTemplate.png (+@2x): icono «plantilla» de la barra de menú.
 *  - build/icon.png (1024 px): icono de la app; electron-builder lo convierte a .icns.
 * Uso: node scripts/make-icons.mjs
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buf) => {
  let c = 0xffffffff
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bits
  ihdr[9] = 6 // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/** Pinta con supermuestreo: `shade(x, y)` devuelve [r, g, b, a] (0–1) en coordenadas 0–1. */
function render(size, shade, ss = 4) {
  const out = Buffer.alloc(size * size * 4)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const [cr, cg, cb, ca] = shade((px + (sx + 0.5) / ss) / size, (py + (sy + 0.5) / ss) / size)
          r += cr * ca
          g += cg * ca
          b += cb * ca
          a += ca
        }
      }
      const n = ss * ss
      const i = (py * size + px) * 4
      out[i + 3] = Math.round((a / n) * 255)
      if (a > 0) {
        out[i] = Math.round((r / a) * 255)
        out[i + 1] = Math.round((g / a) * 255)
        out[i + 2] = Math.round((b / a) * 255)
      }
    }
  }
  return out
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)

// Marca: anillo (r 9.25, trazo 1.75) y núcleo (r 5.25) en un lienzo de 24.
function markShade(x, y, { ring, core, bg }) {
  const d = Math.hypot(x - 0.5, y - 0.5) * 24
  if (d <= 5.25) return core
  if (Math.abs(d - 9.25) <= 0.875) return ring
  return bg
}

// Icono de la barra de menú: negro con transparencia (macOS lo tiñe solo).
for (const [size, name] of [
  [18, 'trayTemplate.png'],
  [36, 'trayTemplate@2x.png'],
]) {
  const rgba = render(size, (x, y) => markShade(x, y, { ring: [0, 0, 0, 0.55], core: [0, 0, 0, 1], bg: [0, 0, 0, 0] }), 6)
  mkdirSync('electron/assets', { recursive: true })
  writeFileSync(`electron/assets/${name}`, png(size, rgba))
}

// Icono de la app: cuadrado redondeado de macOS (824 px en un lienzo de 1024) en negro, con el halo verde.
const S = 1024
const inset = 100 / S
const radius = 185 / S
const bgTop = hex('#222225')
const bgBottom = hex('#0B0B0C')
const slate = hex('#4FB86C')
const light = hex('#C9F5D6')
const appIcon = render(
  S,
  (x, y) => {
    const qx = Math.max(Math.abs(x - 0.5) - (0.5 - inset - radius), 0)
    const qy = Math.max(Math.abs(y - 0.5) - (0.5 - inset - radius), 0)
    if (Math.hypot(qx, qy) > radius) return [0, 0, 0, 0]
    const t = (y - inset) / (1 - inset * 2)
    const base = bgTop.map((c, i) => c + (bgBottom[i] - c) * t)
    const d = Math.hypot(x - 0.5, y - 0.5)
    // Halo suave detrás del anillo.
    const glow = Math.max(0, 1 - d / 0.36) ** 2 * 0.35
    const bg = base.map((c, i) => c + (slate[i] - c) * glow)
    const u = d * (24 / 0.56)
    if (u <= 5.25) {
      const k = Math.min(1, u / 5.25)
      return [...light.map((c, i) => c + (slate[i] - c) * k * 0.35), 1]
    }
    if (Math.abs(u - 9.25) <= 0.875) return [...slate.map((c, i) => c * 0.8 + bg[i] * 0.2), 1]
    return [...bg, 1]
  },
  2,
)
mkdirSync('build', { recursive: true })
writeFileSync('build/icon.png', png(S, appIcon))
console.log('Iconos generados: electron/assets/trayTemplate(@2x).png y build/icon.png')
