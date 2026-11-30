import type { BlockGroupKey, PauseSeconds, TargetCategory, TargetKind, Weekday, InterventionMode } from './types'

/** Nombre de la app en un solo sitio, por si cambia. */
export const APP_NAME = 'Aliento'
export const APP_TAGLINE = 'Usa tu Mac con intención.'

export interface CatalogEntry {
  id: string
  kind: TargetKind
  name: string
  match: string[]
  category: TargetCategory
  hue: number | null
  monogram: string
  /** Frase sugerida al crear su respiro. */
  phrase: string
  pauseSeconds: PauseSeconds
}

/** Sugerencias principales que aparecen al añadir respiros. */
export const SUGGESTED: CatalogEntry[] = [
  {
    id: 'youtube',
    kind: 'web',
    name: 'YouTube',
    match: ['youtube.com', 'youtu.be'],
    category: 'entertainment',
    hue: 4,
    monogram: 'Y',
    phrase: '¿Vienes a buscar algo concreto o a dejarte llevar?',
    pauseSeconds: 10,
  },
  {
    id: 'x',
    kind: 'web',
    name: 'X (Twitter)',
    match: ['x.com', 'twitter.com'],
    category: 'social',
    hue: null,
    monogram: 'X',
    phrase: '¿De verdad quieres entrar ahora?',
    pauseSeconds: 10,
  },
  {
    id: 'instagram',
    kind: 'web',
    name: 'Instagram',
    match: ['instagram.com'],
    category: 'social',
    hue: 328,
    monogram: 'I',
    phrase: '¿Qué estabas haciendo justo antes de esto?',
    pauseSeconds: 15,
  },
  {
    id: 'tiktok',
    kind: 'web',
    name: 'TikTok',
    match: ['tiktok.com'],
    category: 'social',
    hue: 182,
    monogram: 'T',
    phrase: 'Tu atención vale más que el siguiente vídeo.',
    pauseSeconds: 15,
  },
  {
    id: 'reddit',
    kind: 'web',
    name: 'Reddit',
    match: ['reddit.com'],
    category: 'social',
    hue: 18,
    monogram: 'R',
    phrase: 'Respira. Entrar o no lo decides tú.',
    pauseSeconds: 5,
  },
  {
    id: 'twitch',
    kind: 'web',
    name: 'Twitch',
    match: ['twitch.tv'],
    category: 'entertainment',
    hue: 266,
    monogram: 'Tw',
    phrase: '¿Es un descanso elegido o una huida?',
    pauseSeconds: 10,
  },
  {
    id: 'whatsapp',
    kind: 'web',
    name: 'WhatsApp Web',
    match: ['web.whatsapp.com'],
    category: 'messaging',
    hue: 142,
    monogram: 'W',
    phrase: '¿Es importante o puede esperar un rato?',
    pauseSeconds: 5,
  },
  {
    id: 'noticias',
    kind: 'web',
    name: 'Noticias',
    match: ['elpais.com', 'elmundo.es', 'eldiario.es', '20minutos.es', 'abc.es', 'lavanguardia.com', 'marca.com'],
    category: 'news',
    hue: 212,
    monogram: 'N',
    phrase: 'Las noticias seguirán ahí dentro de una hora.',
    pauseSeconds: 10,
  },
]

/** Más ideas, incluidas apps de macOS. */
export const MORE_IDEAS: CatalogEntry[] = [
  {
    id: 'linkedin',
    kind: 'web',
    name: 'LinkedIn',
    match: ['linkedin.com'],
    category: 'social',
    hue: 204,
    monogram: 'in',
    phrase: '¿Vas a por algo concreto o solo a mirar?',
    pauseSeconds: 5,
  },
  {
    id: 'netflix',
    kind: 'web',
    name: 'Netflix',
    match: ['netflix.com'],
    category: 'entertainment',
    hue: 356,
    monogram: 'N',
    phrase: '¿Un capítulo elegido o el piloto automático?',
    pauseSeconds: 10,
  },
  {
    id: 'facebook',
    kind: 'web',
    name: 'Facebook',
    match: ['facebook.com'],
    category: 'social',
    hue: 222,
    monogram: 'f',
    phrase: '¿Qué esperas encontrar ahí dentro?',
    pauseSeconds: 10,
  },
  {
    id: 'steam',
    kind: 'app',
    name: 'Steam',
    match: ['com.valvesoftware.steam'],
    category: 'entertainment',
    hue: 210,
    monogram: 'S',
    phrase: '¿Has terminado lo que te habías propuesto hoy?',
    pauseSeconds: 15,
  },
  {
    id: 'discord',
    kind: 'app',
    name: 'Discord',
    match: ['com.hnc.Discord'],
    category: 'messaging',
    hue: 236,
    monogram: 'D',
    phrase: '¿Te están esperando o solo quieres mirar?',
    pauseSeconds: 5,
  },
  {
    id: 'telegram',
    kind: 'app',
    name: 'Telegram',
    match: ['ru.keepcoder.Telegram'],
    category: 'messaging',
    hue: 199,
    monogram: 'T',
    phrase: '¿Es importante o puede esperar un rato?',
    pauseSeconds: 5,
  },
]

export const CATALOG: CatalogEntry[] = [...SUGGESTED, ...MORE_IDEAS]

export const CATEGORY_LABEL: Record<TargetCategory, string> = {
  social: 'Redes sociales',
  entertainment: 'Entretenimiento',
  news: 'Noticias',
  messaging: 'Mensajería',
  shopping: 'Compras',
  other: 'Otras',
}

export const CATEGORY_ORDER: TargetCategory[] = ['social', 'entertainment', 'news', 'messaging', 'shopping', 'other']

export interface BlockGroupDef {
  key: BlockGroupKey
  label: string
  description: string
  /** Categorías que incluye (vacío = selección manual). */
  categories: TargetCategory[]
}

export const BLOCK_GROUPS: BlockGroupDef[] = [
  { key: 'social', label: 'Redes sociales', description: 'X, Instagram, TikTok, Reddit…', categories: ['social'] },
  { key: 'entertainment', label: 'Entretenimiento', description: 'Vídeo, streaming y juegos', categories: ['entertainment'] },
  {
    key: 'all',
    label: 'Todo lo que distrae',
    description: 'Todas tus webs y apps',
    categories: ['social', 'entertainment', 'news', 'messaging', 'shopping', 'other'],
  },
  { key: 'custom', label: 'Personalizado', description: 'Elige una a una', categories: [] },
]

export const DURATION_PRESETS = [25, 45, 60, 120] as const

export const PAUSE_OPTIONS: PauseSeconds[] = [5, 10, 15]

export const REMINDER_OPTIONS: (number | null)[] = [null, 5, 10, 15, 30]

/** Opciones de «Entrar igualmente». */
export const ENTER_MINUTES = [1, 5, 10, 15] as const

export const ENTER_REASONS = ['Es por trabajo', 'Busco algo concreto', 'Descanso elegido', 'Por inercia'] as const

export const DEFAULT_PHRASE = '¿De verdad quieres entrar ahora?'

/** Ideas de frases para los respiros. */
export const PHRASE_IDEAS = [
  '¿De verdad quieres entrar ahora?',
  '¿Qué estabas haciendo justo antes de esto?',
  '¿Es un descanso elegido o una huida?',
  'Respira. Entrar o no lo decides tú.',
  '¿Qué esperas encontrar ahí dentro?',
  'Tu atención vale más que el siguiente vídeo.',
]

export const DEFAULT_COMMITMENT_PHRASE = 'Elijo salir del foco de forma consciente'

export interface RoutineTemplate {
  id: string
  name: string
  description: string
  days: Weekday[]
  start: string
  end: string
  mode: InterventionMode
  /** Categorías de las que toma sus webs y apps. */
  categories: TargetCategory[]
  icon: 'sunrise' | 'sunset' | 'moon' | 'coffee'
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: 'deep-mornings',
    name: 'Mañanas de foco profundo',
    description: 'Las mejores horas del día, para lo importante.',
    days: [0, 1, 2, 3, 4],
    start: '09:00',
    end: '13:00',
    mode: 'block',
    categories: ['social', 'entertainment', 'news'],
    icon: 'sunrise',
  },
  {
    id: 'no-social-afternoon',
    name: 'Tarde sin redes',
    description: 'Un respiro antes de cada red social por la tarde.',
    days: [0, 1, 2, 3, 4],
    start: '16:00',
    end: '19:00',
    mode: 'breath',
    categories: ['social'],
    icon: 'sunset',
  },
  {
    id: 'night-off',
    name: 'Desconexión nocturna',
    description: 'La pantalla se apaga antes que tú.',
    days: [0, 1, 2, 3, 4, 5, 6],
    start: '23:00',
    end: '07:30',
    mode: 'block',
    categories: ['social', 'entertainment', 'news', 'messaging', 'shopping', 'other'],
    icon: 'moon',
  },
  {
    id: 'present-weekend',
    name: 'Fin de semana presente',
    description: 'Respiros suaves para que el sábado no se escape entre pestañas.',
    days: [5, 6],
    start: '10:00',
    end: '20:00',
    mode: 'breath',
    categories: ['social', 'entertainment'],
    icon: 'coffee',
  },
]

export const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const
export const WEEKDAY_NAME = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const

export interface Milestone {
  day: number
  title: string
  text: string
}

export const MILESTONES: Milestone[] = [
  { day: 3, title: 'Primer impulso', text: 'Tres días seguidos eligiendo con intención.' },
  { day: 7, title: 'Una semana entera', text: 'El piloto automático ya no manda tanto.' },
  { day: 14, title: 'El hábito toma forma', text: 'Parar antes de entrar empieza a salir solo.' },
  { day: 21, title: 'Hábito construido', text: 'Tres semanas usando tu Mac con intención.' },
]
