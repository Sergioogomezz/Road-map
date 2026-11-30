import type { DetoxChallengeId, InterventionMode, PauseSeconds, Productivity, TargetCategory, TargetKind, Weekday } from './types'

/** Nombre de la app en un solo sitio, por si cambia. */
export const APP_NAME = 'Aliento'
export const APP_TAGLINE = 'Usa tu Mac con intención.'

// ─── Categorías (como el selector de apps de Tiempo de uso) ─────────────────

export interface CategoryDef {
  key: TargetCategory
  label: string
  emoji: string
  productivity: Productivity
}

export const CATEGORIES: CategoryDef[] = [
  { key: 'social', label: 'Social', emoji: '💬', productivity: 'unproductive' },
  { key: 'games', label: 'Juegos', emoji: '🚀', productivity: 'unproductive' },
  { key: 'entertainment', label: 'Entretenimiento', emoji: '🍿', productivity: 'unproductive' },
  { key: 'shopping', label: 'Compras y comida', emoji: '🛍️', productivity: 'unproductive' },
  { key: 'creativity', label: 'Creatividad', emoji: '🎨', productivity: 'productive' },
  { key: 'education', label: 'Formación', emoji: '🌍', productivity: 'productive' },
  { key: 'reading', label: 'Información y lectura', emoji: '📖', productivity: 'neutral' },
  { key: 'productivity', label: 'Productividad y finanzas', emoji: '✈️', productivity: 'productive' },
  { key: 'health', label: 'Salud y forma física', emoji: '🚴', productivity: 'neutral' },
  { key: 'utilities', label: 'Utilidades', emoji: '🧮', productivity: 'neutral' },
]

export const CATEGORY_LABEL = Object.fromEntries(CATEGORIES.map((c) => [c.key, c.label])) as Record<TargetCategory, string>

export const PRODUCTIVITY_LABEL: Record<Productivity, string> = {
  productive: 'Productiva',
  neutral: 'Neutral',
  unproductive: 'Improductiva',
}

// ─── Catálogo de apps y webs ────────────────────────────────────────────────

export interface CatalogEntry {
  id: string
  kind: TargetKind
  name: string
  match: string[]
  category: TargetCategory
  /** Si no se indica, la de su categoría. */
  productivity?: Productivity
  hue: number | null
  monogram: string
  /** Frase sugerida al crear su respiro. */
  phrase: string
  pauseSeconds: PauseSeconds
}

const entry = (
  id: string,
  kind: TargetKind,
  name: string,
  match: string[],
  category: TargetCategory,
  hue: number | null,
  monogram: string,
  phrase = '¿De verdad quieres entrar ahora?',
  pauseSeconds: PauseSeconds = 10,
  productivity?: Productivity,
): CatalogEntry => ({ id, kind, name, match, category, hue, monogram, phrase, pauseSeconds, productivity })

export const CATALOG: CatalogEntry[] = [
  // Social
  entry('instagram', 'web', 'Instagram', ['instagram.com'], 'social', 328, 'I', '¿Qué estabas haciendo justo antes de esto?', 15),
  entry('x', 'web', 'X (Twitter)', ['x.com', 'twitter.com'], 'social', null, 'X'),
  entry('tiktok', 'web', 'TikTok', ['tiktok.com'], 'social', 182, 'T', 'Tu atención vale más que el siguiente vídeo.', 15),
  entry('reddit', 'web', 'Reddit', ['reddit.com'], 'social', 18, 'R', 'Respira. Entrar o no lo decides tú.', 5),
  entry('whatsapp', 'web', 'WhatsApp', ['web.whatsapp.com', 'net.whatsapp.WhatsApp'], 'social', 142, 'W', '¿Es importante o puede esperar un rato?', 5, 'neutral'),
  entry('telegram', 'app', 'Telegram', ['ru.keepcoder.Telegram'], 'social', 199, 'T', '¿Es importante o puede esperar un rato?', 5, 'neutral'),
  entry('discord', 'app', 'Discord', ['com.hnc.Discord'], 'social', 236, 'D', '¿Te están esperando o solo quieres mirar?', 5),
  entry('linkedin', 'web', 'LinkedIn', ['linkedin.com'], 'social', 204, 'in', '¿Vas a por algo concreto o solo a mirar?', 5, 'neutral'),
  entry('facebook', 'web', 'Facebook', ['facebook.com'], 'social', 222, 'f', '¿Qué esperas encontrar ahí dentro?'),
  // Juegos
  entry('steam', 'app', 'Steam', ['com.valvesoftware.steam'], 'games', 212, 'S', '¿Has terminado lo que te habías propuesto hoy?', 15),
  entry('chess', 'web', 'Chess.com', ['chess.com'], 'games', 95, 'C', '¿Una partida o diez?', 10),
  // Entretenimiento
  entry('youtube', 'web', 'YouTube', ['youtube.com', 'youtu.be'], 'entertainment', 4, 'Y', '¿Vienes a buscar algo concreto o a dejarte llevar?', 10),
  entry('netflix', 'web', 'Netflix', ['netflix.com'], 'entertainment', 356, 'N', '¿Un capítulo elegido o el piloto automático?', 10),
  entry('twitch', 'web', 'Twitch', ['twitch.tv'], 'entertainment', 266, 'Tw', '¿Es un descanso elegido o una huida?', 10),
  entry('primevideo', 'web', 'Prime Video', ['primevideo.com'], 'entertainment', 200, 'P', '¿Un capítulo elegido o el piloto automático?', 10),
  entry('spotify', 'app', 'Spotify', ['com.spotify.client'], 'entertainment', 141, 'S', '¿Música para concentrarte o para escapar?', 5, 'neutral'),
  // Compras y comida
  entry('amazon', 'web', 'Amazon', ['amazon.es', 'amazon.com'], 'shopping', 33, 'a', '¿Lo necesitas o solo quieres mirar?', 10),
  entry('wallapop', 'web', 'Wallapop', ['wallapop.com'], 'shopping', 170, 'W', '¿Lo necesitas o solo quieres mirar?', 10),
  entry('glovo', 'web', 'Glovo', ['glovoapp.com'], 'shopping', 48, 'G', '¿Hambre de verdad o aburrimiento?', 5),
  // Creatividad
  entry('figma', 'app', 'Figma', ['com.figma.Desktop', 'figma.com'], 'creativity', 280, 'F'),
  entry('lightroom', 'app', 'Lightroom', ['com.adobe.lightroomCC'], 'creativity', 210, 'Lr'),
  entry('canva', 'web', 'Canva', ['canva.com'], 'creativity', 190, 'C'),
  // Formación
  entry('duolingo', 'web', 'Duolingo', ['duolingo.com'], 'education', 100, 'D'),
  entry('coursera', 'web', 'Coursera', ['coursera.org'], 'education', 214, 'C'),
  // Información y lectura
  entry(
    'noticias',
    'web',
    'Noticias',
    ['elpais.com', 'elmundo.es', 'eldiario.es', '20minutos.es', 'abc.es', 'lavanguardia.com', 'marca.com'],
    'reading',
    212,
    'N',
    'Las noticias seguirán ahí dentro de una hora.',
  ),
  entry('wikipedia', 'web', 'Wikipedia', ['wikipedia.org'], 'reading', null, 'W'),
  // Productividad y finanzas
  entry('vscode', 'app', 'Visual Studio Code', ['com.microsoft.VSCode'], 'productivity', 207, '{}'),
  entry('notion', 'app', 'Notion', ['notion.id', 'notion.so'], 'productivity', null, 'N'),
  entry('slack', 'app', 'Slack', ['com.tinyspeck.slackmacgap'], 'productivity', 300, 'S'),
  entry('mail', 'app', 'Mail', ['com.apple.mail'], 'productivity', 210, '@'),
  entry('calendario', 'app', 'Calendario', ['com.apple.iCal'], 'productivity', 4, '31'),
  // Salud y forma física
  entry('strava', 'web', 'Strava', ['strava.com'], 'health', 20, 'S'),
  // Utilidades
  entry('1password', 'app', '1Password', ['com.1password.1password'], 'utilities', 216, '1'),
]

export const catalogById = (id: string) => CATALOG.find((c) => c.id === id)

/** Sugerencias para respiros (las del encargo original). */
export const BREATH_SUGGESTIONS = ['youtube', 'x', 'instagram', 'tiktok', 'reddit', 'twitch', 'whatsapp', 'noticias']

/** Sugerencias al crear una rutina. */
export const ROUTINE_SUGGESTIONS = ['youtube', 'instagram', 'tiktok', 'x', 'netflix', 'reddit']

// ─── Bloqueos rápidos y rutinas ─────────────────────────────────────────────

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

/** Emojis para rutinas y plantillas. */
export const EMOJI_CHOICES = ['📈', '📚', '💪', '📒', '🧠', '💻', '🎯', '✍️', '🎨', '🧘', '🌙', '🌇', '☀️', '☕️', '🏃', '🎧', '🍃', '🔒', '🛌', '👨‍👩‍👧', '🏠', '💼', '🧪', '🎮']

export interface TemplateSeed {
  id: string
  name: string
  emoji: string
  categories: TargetCategory[]
  durationMin: number
}

export const TEMPLATE_SEEDS: TemplateSeed[] = [
  { id: 'focus', name: 'Focus', emoji: '📈', categories: ['social', 'entertainment', 'games'], durationMin: 45 },
  { id: 'estudiar', name: 'Estudiar', emoji: '📚', categories: ['social', 'entertainment', 'games', 'shopping', 'reading'], durationMin: 60 },
  { id: 'gym', name: 'Gym', emoji: '💪', categories: ['social', 'shopping'], durationMin: 75 },
]

export interface RoutineTemplate {
  id: string
  name: string
  emoji: string
  description: string
  days: Weekday[]
  start: string
  end: string
  mode: InterventionMode
  categories: TargetCategory[]
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: 'deep-mornings',
    name: 'Mañanas de foco',
    emoji: '📒',
    description: 'Las mejores horas del día, para lo importante.',
    days: [0, 1, 2, 3, 4],
    start: '09:00',
    end: '13:00',
    mode: 'block',
    categories: ['social', 'entertainment', 'games', 'reading'],
  },
  {
    id: 'no-social-afternoon',
    name: 'Tarde sin redes',
    emoji: '🌇',
    description: 'Un respiro antes de cada red social por la tarde.',
    days: [0, 1, 2, 3, 4],
    start: '16:00',
    end: '19:00',
    mode: 'breath',
    categories: ['social'],
  },
  {
    id: 'night-off',
    name: 'Desconexión nocturna',
    emoji: '🌙',
    description: 'La pantalla se apaga antes que tú.',
    days: [0, 1, 2, 3, 4, 5, 6],
    start: '23:00',
    end: '07:30',
    mode: 'block',
    categories: ['social', 'games', 'entertainment', 'shopping', 'reading'],
  },
  {
    id: 'present-weekend',
    name: 'Fin de semana presente',
    emoji: '☕️',
    description: 'Respiros suaves para que el sábado no se escape entre pestañas.',
    days: [5, 6],
    start: '10:00',
    end: '20:00',
    mode: 'breath',
    categories: ['social', 'entertainment'],
  },
]

// ─── Retos ──────────────────────────────────────────────────────────────────

export type ChallengeDef =
  | { id: DetoxChallengeId; kind: 'detox'; label: string; hours: number; description: string }
  | { id: '7d' | '21d' | '30d'; kind: 'habit'; label: string; days: number; description: string }

export const CHALLENGES: ChallengeDef[] = [
  { id: '24h', kind: 'detox', label: '24 Horas', hours: 24, description: 'Un día entero sin tus distracciones, en modo estricto.' },
  { id: '48h', kind: 'detox', label: '48 Horas', hours: 48, description: 'Dos días seguidos de desconexión. Para valientes.' },
  { id: '7d', kind: 'habit', label: '7 Días', days: 7, description: 'Una semana entera eligiendo con intención.' },
  { id: '30d', kind: 'habit', label: '30 Días', days: 30, description: 'Un mes para que el hábito se quede.' },
  { id: '21d', kind: 'habit', label: '21 Días', days: 21, description: 'Tres semanas para que parar antes de entrar salga solo.' },
]

export const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const
export const WEEKDAY_ABBR = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'] as const
export const WEEKDAY_NAME = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const

export interface Milestone {
  /** Fracción del reto (0–1) en la que se alcanza. */
  at: number
  title: string
  text: string
}

export const MILESTONES: Milestone[] = [
  { at: 1 / 7, title: 'Primer impulso', text: 'Los primeros días eligiendo con intención.' },
  { at: 1 / 3, title: 'Coge ritmo', text: 'El piloto automático ya no manda tanto.' },
  { at: 2 / 3, title: 'El hábito toma forma', text: 'Parar antes de entrar empieza a salir solo.' },
  { at: 1, title: 'Hábito construido', text: 'Reto completo: tu Mac, con intención.' },
]
