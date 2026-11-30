/**
 * Modelo de datos de Aliento. Todo vive en local (localStorage en la web,
 * el mismo almacenamiento dentro de Electron) y se serializa tal cual.
 */

export type ID = string

/** Marca de tiempo en milisegundos (Date.now()). */
export type Timestamp = number

/** Día natural en hora local, «YYYY-MM-DD». */
export type DayKey = string

// ─── Apps y webs ────────────────────────────────────────────────────────────

export type TargetKind = 'web' | 'app'

/** Categorías como las del selector de apps de Tiempo de uso. */
export type TargetCategory =
  | 'social'
  | 'games'
  | 'entertainment'
  | 'shopping'
  | 'creativity'
  | 'education'
  | 'reading'
  | 'productivity'
  | 'health'
  | 'utilities'

/** Cómo cuenta el tiempo que pasas en una app (lo decides tú en Inicio). */
export type Productivity = 'productive' | 'neutral' | 'unproductive'

/** Una web o app del Mac. Respiros, bloqueos, rutinas y el uso apuntan a ella. */
export interface DistractionTarget {
  id: ID
  kind: TargetKind
  name: string
  /** Dominios (web) o bundle ids (app) que la identifican. */
  match: string[]
  category: TargetCategory
  productivity: Productivity
  /** Tono (0–360) de su icono; null = gris neutro. */
  hue: number | null
  monogram: string
  /** Id del catálogo del que salió, si viene de ahí. */
  catalogId?: string
}

/** Tiempo pasado en una app o web (lo registra el rastreador del Mac; en la web, la simulación). */
export interface UsageSession {
  id: ID
  targetId: ID
  start: Timestamp
  end: Timestamp
}

// ─── Respiros ───────────────────────────────────────────────────────────────

export type PauseSeconds = 5 | 10 | 15

/** Pausa consciente antes de entrar en una web o app. */
export interface BreathRule {
  id: ID
  targetId: ID
  enabled: boolean
  pauseSeconds: PauseSeconds
  /** Frase reflexiva que se muestra durante la pausa. */
  phrase: string
  /** Si decides entrar, cada cuántos minutos vuelve a aparecer un respiro (null = solo al acabar). */
  reminderEveryMin: number | null
  createdAt: Timestamp
}

/** Permiso temporal tras elegir «Entrar igualmente». */
export interface Allowance {
  targetId: ID
  grantedAt: Timestamp
  until: Timestamp
  /** Próximo respiro de recordatorio dentro del permiso (null = solo al terminar). */
  nextReminderAt: Timestamp | null
}

// ─── Bloqueos ───────────────────────────────────────────────────────────────

export type BlockStatus = 'active' | 'completed' | 'cancelled'

/** Retos de desconexión total: un bloqueo estricto de 24 o 48 horas. */
export type DetoxChallengeId = '24h' | '48h'

export interface BlockSession {
  id: ID
  /** Nombre visible: la plantilla («Focus») o en qué te centras. */
  label: string
  emoji: string
  targetIds: ID[]
  templateId?: ID
  challenge?: DetoxChallengeId
  startedAt: Timestamp
  endsAt: Timestamp
  durationMin: number
  status: BlockStatus
  endedAt?: Timestamp
  /** Se empezó con el modo compromiso activo: cancelarlo exige enfriamiento y frase. */
  committed: boolean
}

/** Plantilla de bloqueo rápido (Focus, Estudiar, Gym…). */
export interface QuickTemplate {
  id: ID
  name: string
  emoji: string
  targetIds: ID[]
  durationMin: number
}

// ─── Rutinas ────────────────────────────────────────────────────────────────

/** 0 = lunes … 6 = domingo (semana española). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** 'breath' = con respiros (puedes tomarte un descanso); 'block' = modo estricto. */
export type InterventionMode = 'breath' | 'block'

/** Bloqueo automático en una franja horaria recurrente. */
export interface Routine {
  id: ID
  name: string
  emoji: string
  days: Weekday[]
  /** Todo el día: la franja va de 00:00 a 00:00. */
  allDay: boolean
  /** «HH:MM». Si `end` <= `start`, la franja termina al día siguiente. */
  start: string
  end: string
  targetIds: ID[]
  mode: InterventionMode
  enabled: boolean
  templateId?: string
  createdAt: Timestamp
}

// ─── Retos ──────────────────────────────────────────────────────────────────

/**
 * Reto de hábito (7, 21 o 30 días). El estado de cada día no se guarda: se
 * deriva del registro de actividad, así nunca se desincroniza.
 */
export interface ChallengeProgress {
  /** Día 1 del reto. */
  startedOn: DayKey
  lengthDays: number
  /** Un día cuenta si cumples cualquiera de los dos objetivos. */
  goal: { breaths: number; focusMinutes: number }
  /** Cuántas veces se ha empezado (1 = el primer intento). */
  attempt: number
}

// ─── Registro de actividad ──────────────────────────────────────────────────

export type ActivityKind =
  | 'breath_returned'
  | 'breath_entered'
  | 'shield_hit'
  | 'block_started'
  | 'block_completed'
  | 'block_cancelled'

export interface ActivityLog {
  id: ID
  at: Timestamp
  kind: ActivityKind
  targetId?: ID
  sessionId?: ID
  routineId?: ID
  /** Respiros: al intentar entrar o como recordatorio estando dentro. */
  context?: 'attempt' | 'reminder'
  /** Minutos concedidos (breath_entered) o de foco (block_*). */
  minutes?: number
  /** Motivo elegido al entrar igualmente. */
  reason?: string
}

// ─── Preferencias y perfil ──────────────────────────────────────────────────

export type ThemePref = 'dark' | 'light' | 'system'
export type AccentName = 'mint' | 'slate' | 'indigo'

export interface Preferences {
  theme: ThemePref
  accent: AccentName
  /** Interruptor general de los respiros por app. */
  breathsEnabled: boolean
  /** Dificulta saltarse un bloqueo: enfriamiento + frase de confirmación. */
  commitmentMode: boolean
  commitmentPhrase: string
  cooldownSeconds: number
  /** Minutos que estimamos por cada distracción evitada. */
  minutesPerAvoided: number
  /** Mostrar la cuenta atrás junto al icono de la barra de menú. */
  menuBarCountdown: boolean
  /** Último bloqueo rápido, para repetirlo en un clic. */
  lastBlock: { templateId: ID | null; durationMin: number }
}

export interface Profile {
  name: string
  since: DayKey
}

/** Todo lo que se guarda en disco. */
export interface PersistedState {
  targets: DistractionTarget[]
  usage: UsageSession[]
  breathRules: BreathRule[]
  allowances: Allowance[]
  sessions: BlockSession[]
  templates: QuickTemplate[]
  routines: Routine[]
  challenge: ChallengeProgress
  logs: ActivityLog[]
  prefs: Preferences
  profile: Profile
}

// ─── Resultados derivados ───────────────────────────────────────────────────

/** Qué pasa si ahora mismo intentas abrir una web o app. */
export type Intervention =
  | { type: 'block'; source: 'session'; session: BlockSession; endsAt: Timestamp }
  | { type: 'block'; source: 'routine'; routine: Routine; endsAt: Timestamp }
  | { type: 'breath'; rule: ResolvedBreath }
  | { type: 'allowed'; allowance: Allowance }
  | { type: 'none' }

/** Respiro listo para mostrar: de una regla propia o impuesto por una rutina. */
export interface ResolvedBreath {
  pauseSeconds: PauseSeconds
  phrase: string
  reminderEveryMin: number | null
  routineName?: string
}
