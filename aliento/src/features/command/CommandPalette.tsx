import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  CalendarDays,
  CalendarPlus,
  CircleUserRound,
  Clock,
  CornerDownLeft,
  House,
  Lock,
  LockOpen,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Share2,
  Sun,
  Trophy,
  Wind,
  type LucideIcon,
} from 'lucide-react'
import { CHALLENGES, DURATION_PRESETS } from '../../domain/catalog'
import { distractingTargets, getActiveSession, resolveIntervention } from '../../domain/logic'
import { navigate, type Route } from '../../hooks/useHashRoute'
import { useApp, getApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { normalizeText, parseDurationQuery } from '../../lib/duration'
import { formatClock, formatDuration, MINUTE } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Modal } from '../../ui/Modal'
import { TargetTile } from '../../ui/TargetTile'
import { Kbd } from '../../ui/Kbd'
import { extendActiveBlock, openTarget, quickBlock, requestDisableCommitment, requestEndBlock } from '../actions'

interface Command {
  id: string
  group: string
  title: string
  subtitle?: string
  keywords?: string
  icon?: LucideIcon
  leading?: ReactNode
  hint?: string
  run: () => void
}

const GO: { route: Route; title: string; subtitle: string; icon: LucideIcon; hint?: string }[] = [
  { route: 'inicio', title: 'Inicio', subtitle: 'Productividad y uso de hoy', icon: House, hint: '1' },
  { route: 'rutina', title: 'Rutina', subtitle: 'Rutinas activas y retos', icon: CalendarDays, hint: '2' },
  { route: 'programadas', title: 'Programadas', subtitle: 'Todas tus rutinas', icon: CalendarPlus },
  { route: 'reto', title: 'Reto', subtitle: 'Tu reto de hábito, día a día', icon: Trophy },
  { route: 'respiros', title: 'Respiros', subtitle: 'Pausas antes de entrar', icon: Wind },
  { route: 'perfil', title: 'Perfil', subtitle: 'Estadísticas', icon: CircleUserRound },
  { route: 'ajustes', title: 'Ajustes', subtitle: 'Modo compromiso, apariencia y datos', icon: Settings },
]

/**
 * Lanzador rápido al estilo Spotlight (⌘K). Abrir y pulsar ↩ repite tu último
 * bloqueo: dos segundos. Entiende duraciones escritas («90», «1h30») y busca
 * secciones, webs para simular y acciones.
 */
export function CommandPalette() {
  const open = useUI((s) => s.palette)
  const setOpen = useUI((s) => s.setPalette)
  return (
    <Modal open={open} onClose={() => setOpen(false)} label="Lanzador rápido" width={620} placement="top" className="overflow-hidden">
      {open && <PaletteBody onClose={() => setOpen(false)} />}
    </Modal>
  )
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const prefs = useApp((s) => s.prefs)
  const targets = useApp((s) => s.targets)
  const sessions = useApp((s) => s.sessions)
  const templates = useApp((s) => s.templates)

  const commands = useMemo<Command[]>(() => {
    const now = Date.now()
    const ui = useUI.getState()
    const run = (fn: () => void) => () => {
      onClose()
      fn()
    }
    const session = getActiveSession(sessions, now)
    const out: Command[] = []
    const duration = parseDurationQuery(query)
    const last = templates.find((t) => t.id === prefs.lastBlock.templateId) ?? templates[0]

    if (session) {
      out.push(
        {
          id: 'extend',
          group: 'Bloqueo en marcha',
          title: 'Ampliar 15 minutos',
          subtitle: `Terminaría a las ${formatClock(session.endsAt + 15 * MINUTE)}`,
          icon: Plus,
          keywords: 'mas ampliar alargar',
          run: run(() => extendActiveBlock(15)),
        },
        {
          id: 'end',
          group: 'Bloqueo en marcha',
          title: 'Terminar el bloqueo',
          subtitle: prefs.commitmentMode || session.committed ? 'Pide una pausa y una frase' : 'Lo que llevas de foco cuenta igual',
          icon: LockOpen,
          keywords: 'parar cancelar acabar',
          run: run(() => requestEndBlock(session.id)),
        },
      )
    } else {
      if (duration && last) {
        out.push({
          id: 'typed',
          group: 'Bloqueo rápido',
          title: `${last.emoji} ${last.name} durante ${formatDuration(duration)}`,
          subtitle: `Hasta las ${formatClock(now + duration * MINUTE)}`,
          icon: Lock,
          run: run(() => quickBlock({ templateId: last.id, durationMin: duration })),
        })
      }
      if (last) {
        out.push({
          id: 'repeat',
          group: 'Bloqueo rápido',
          title: `Repetir: ${last.emoji} ${last.name}, ${formatDuration(prefs.lastBlock.durationMin)}`,
          subtitle: `${last.targetIds.length} apps hasta las ${formatClock(now + prefs.lastBlock.durationMin * MINUTE)}`,
          icon: RotateCcw,
          keywords: 'ultimo repetir otra vez foco bloquear',
          run: run(() => quickBlock({ templateId: last.id, durationMin: prefs.lastBlock.durationMin })),
        })
      }
      for (const t of templates) {
        out.push({
          id: `tpl-${t.id}`,
          group: 'Bloqueo rápido',
          title: `${t.emoji} ${t.name}`,
          subtitle: `${formatDuration(t.durationMin)}, ${t.targetIds.length} apps en pausa`,
          icon: Clock,
          keywords: `bloquear plantilla ${t.name}`,
          run: run(() => quickBlock({ templateId: t.id })),
        })
      }
      for (const m of DURATION_PRESETS) {
        out.push({
          id: `preset-${m}`,
          group: 'Bloqueo rápido',
          title: `Bloquear todo lo improductivo ${formatDuration(m)}`,
          subtitle: `${distractingTargets(targets).length} apps hasta las ${formatClock(now + m * MINUTE)}`,
          icon: Lock,
          keywords: `todo ${m} minutos`,
          run: run(() => quickBlock({ durationMin: m, label: 'Foco', emoji: '🎯' })),
        })
      }
    }

    for (const g of GO) {
      out.push({ id: `nav-${g.route}`, group: 'Ir a', title: g.title, subtitle: g.subtitle, icon: g.icon, hint: g.hint, run: run(() => navigate(g.route)) })
    }

    if (query.trim()) {
      const state = getApp()
      for (const t of targets) {
        const res = resolveIntervention(state, t.id, now)
        const status =
          res.type === 'block'
            ? 'Bloqueada ahora'
            : res.type === 'breath'
              ? `Respiro de ${res.rule.pauseSeconds} s`
              : res.type === 'allowed'
                ? 'Ya estás dentro'
                : 'Se abriría sin pausa'
        out.push({
          id: `open-${t.id}`,
          group: 'Simular apertura',
          title: `Abrir ${t.name}`,
          subtitle: status,
          leading: <TargetTile target={t} size={24} />,
          keywords: `${t.match.join(' ')} simular probar`,
          run: run(() => openTarget(t.id)),
        })
      }
      for (const c of CHALLENGES) {
        out.push({
          id: `challenge-${c.id}`,
          group: 'Retos',
          title: `Reto ${c.label}`,
          subtitle: c.description,
          icon: Trophy,
          keywords: 'reto desafio laurel',
          run: run(() => ui.setChallengeSheet(c.id)),
        })
      }
    }

    const dark = document.documentElement.getAttribute('data-theme') === 'dark'
    out.push(
      {
        id: 'routine',
        group: 'Acciones',
        title: 'Crear rutina',
        subtitle: 'Bloqueos automáticos por horario',
        icon: CalendarPlus,
        run: run(() => {
          navigate('rutina')
          ui.setRoutineEditor({ id: null })
        }),
      },
      {
        id: 'share',
        group: 'Acciones',
        title: 'Compartir mi progreso del reto',
        icon: Share2,
        keywords: 'reto dias imagen png',
        run: run(() => {
          navigate('reto')
          ui.setShare(true)
        }),
      },
      {
        id: 'theme',
        group: 'Acciones',
        title: dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
        icon: dark ? Sun : Moon,
        keywords: 'tema apariencia oscuro claro',
        run: run(() => getApp().setPrefs({ theme: dark ? 'light' : 'dark' })),
      },
      {
        id: 'commitment',
        group: 'Acciones',
        title: prefs.commitmentMode ? 'Desactivar el modo compromiso' : 'Activar el modo compromiso',
        subtitle: 'Pausa y frase para saltarte un bloqueo',
        icon: Lock,
        keywords: 'compromiso estricto',
        run: run(() => {
          if (prefs.commitmentMode) requestDisableCommitment()
          else {
            getApp().setPrefs({ commitmentMode: true })
            ui.toast({ tone: 'focus', title: 'Modo compromiso activado', body: 'Saltarte un bloqueo pedirá una pausa y una frase.' })
          }
        }),
      },
    )

    const tokens = normalizeText(query).split(/\s+/).filter(Boolean)
    if (tokens.length === 0) return out
    return out.filter((c) => {
      if (c.id === 'typed') return true
      const hay = normalizeText(`${c.title} ${c.subtitle ?? ''} ${c.keywords ?? ''} ${c.group}`)
      return tokens.every((tok) => hay.includes(tok))
    })
  }, [query, prefs, targets, sessions, templates, onClose])

  useEffect(() => setActive(0), [query])

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(commands.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      commands[active]?.run()
    }
  }

  let lastGroup = ''
  return (
    <div onKeyDown={onKeyDown}>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} className="shrink-0 text-fg-3" aria-hidden />
        <input
          data-autofocus
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Escribe una duración (90, 1h30), una web o una sección…"
          aria-label="Buscar en el lanzador"
          aria-controls="palette-list"
          aria-activedescendant={commands[active] ? `cmd-${commands[active].id}` : undefined}
          className="h-16 w-full bg-transparent text-[18px] text-fg outline-none placeholder:text-fg-3"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <div ref={listRef} id="palette-list" role="listbox" aria-label="Resultados" className="scroll-area max-h-[min(440px,55vh)] overflow-y-auto p-2">
        {commands.length === 0 && <p className="px-3 py-8 text-center text-[13.5px] text-fg-3">No hay nada con «{query}». Prueba con una duración, como «45».</p>}
        {commands.map((c, i) => {
          const header = c.group !== lastGroup ? c.group : null
          lastGroup = c.group
          const Icon = c.icon
          const isActive = i === active
          return (
            <div key={c.id}>
              {header && <p className="px-3 pb-1 pt-3 text-[12px] font-semibold text-fg-3 first:pt-1">{header}</p>}
              <div
                id={`cmd-${c.id}`}
                role="option"
                aria-selected={isActive}
                data-index={i}
                onMouseMove={() => setActive(i)}
                onClick={c.run}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-[16px] px-3 py-2 transition-colors',
                  isActive ? 'bg-fg text-bg' : 'text-fg',
                )}
              >
                <span className={cn('grid h-6 w-6 shrink-0 place-items-center', isActive ? 'text-bg' : 'text-fg-2')}>
                  {c.leading ?? (Icon ? <Icon size={17} strokeWidth={1.9} /> : null)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{c.title}</span>
                  {c.subtitle && <span className={cn('block truncate text-[13px]', isActive ? 'text-bg/70' : 'text-fg-3')}>{c.subtitle}</span>}
                </span>
                {isActive ? (
                  <CornerDownLeft size={15} className="shrink-0 opacity-80" aria-hidden />
                ) : (
                  c.hint && <Kbd>{c.hint}</Kbd>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[12px] text-fg-3">
        <span className="flex items-center gap-1.5">
          <Kbd>↩</Kbd> ejecutar
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> moverse
        </span>
        <span className="ml-auto flex items-center gap-1.5">
          <Kbd>esc</Kbd> cerrar
        </span>
      </div>
    </div>
  )
}
