import { CalendarClock, Plus } from 'lucide-react'
import { APP_NAME } from '../../domain/catalog'
import { nextRoutineStart } from '../../domain/logic'
import { useChallenge, useCurrentBlock, useTodayStats } from '../../hooks/useDerived'
import { useNow } from '../../hooks/useNow'
import { useApp } from '../../store/app'
import { formatClock, formatCountdown, formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { MOD } from '../../lib/platform'
import { AppMark } from '../../ui/AppMark'
import { ProgressRing } from '../../ui/ProgressRing'
import { extendActiveBlock, quickBlock, requestEndBlock } from '../actions'

interface MenuBarPopoverProps {
  /** Abre la ventana principal (en una sección concreta si se indica). */
  onOpenMain: (route?: string) => void
  onNewBlock: () => void
  onQuit?: () => void
}

/**
 * Contenido del popover de la barra de menú. Es el mismo en la web (bajo el
 * icono de la barra de menú simulada) y en Electron (ventana sin marco que se
 * abre al pulsar el icono de la bandeja).
 */
export function MenuBarPopover({ onOpenMain, onNewBlock, onQuit }: MenuBarPopoverProps) {
  const block = useCurrentBlock()
  const now = useNow()
  const today = useTodayStats()
  const challenge = useChallenge()
  const routines = useApp((s) => s.routines)
  const templates = useApp((s) => s.templates)
  const length = useApp((s) => s.challenge.lengthDays)
  const next = nextRoutineStart(routines, now)

  const intention = today.intention === null ? '—' : `${Math.round(today.intention * 100)} %`

  return (
    <div className="flex w-full select-none flex-col text-[13px]">
      <div className="flex items-center gap-2.5 px-4 pb-2 pt-3.5">
        <AppMark size={20} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold leading-tight">{APP_NAME}</p>
          <p className="text-[12px] leading-tight text-fg-3">
            {block ? (block.kind === 'session' ? 'Foco en curso' : 'Rutina de bloqueo activa') : 'Todo tranquilo'}
          </p>
        </div>
        <span className={cn('h-2 w-2 rounded-full', block ? 'live-dot bg-good' : 'bg-line-strong')} aria-hidden />
      </div>

      <div className="px-3 pb-3">
        {block ? (
          <div className="rounded-[20px] bg-field p-3.5">
            <div className="flex items-center gap-3.5">
              <ProgressRing
                value={1 - (now - block.startedAt) / (block.endsAt - block.startedAt)}
                size={64}
                stroke={5}
                instant
                barClassName="stroke-good"
                label="Tiempo restante"
              >
                <span className="text-[22px]">{block.emoji}</span>
              </ProgressRing>
              <div className="min-w-0 flex-1">
                <p className="text-[28px] font-bold leading-none tabular-nums tracking-[-0.02em]">{formatCountdown(block.endsAt - now)}</p>
                <p className="mt-1.5 truncate text-[12.5px] font-medium text-fg">{block.label}</p>
                <p className="text-[12px] text-fg-3">Termina a las {formatClock(block.endsAt)}</p>
              </div>
            </div>
            {block.kind === 'session' && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => extendActiveBlock(15)}
                  className="tap h-9 rounded-full bg-card text-[13px] font-semibold transition hover:bg-card-2"
                >
                  +15 min
                </button>
                <button
                  type="button"
                  onClick={() => requestEndBlock(block.session.id)}
                  className="tap h-9 rounded-full text-[13px] font-semibold text-fg-2 transition hover:bg-press hover:text-fg"
                >
                  Terminar antes
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-[20px] bg-field p-3">
            <p className="mb-2 px-1 text-[13px] font-semibold text-fg-2">Bloqueo rápido</p>
            <div className="grid grid-cols-3 gap-2">
              {templates.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => quickBlock({ templateId: t.id })}
                  className="tap flex flex-col items-start gap-1 rounded-[14px] bg-card p-2.5 text-left transition hover:bg-card-2 active:scale-[0.97]"
                >
                  <span className="text-[18px] leading-none">{t.emoji}</span>
                  <span className="w-full truncate text-[13px] font-bold">{t.name}</span>
                  <span className="text-[11.5px] text-fg-3">{formatDuration(t.durationMin)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-px border-y border-line bg-line">
        <MiniStat value={String(today.returned)} label="respiros superados" />
        <MiniStat value={intention} label="intención hoy" />
        <MiniStat value={formatDuration(today.recoveredMin)} label="recuperados" />
      </div>

      <div className="space-y-2.5 px-4 py-3">
        {next && (
          <div className="flex items-center gap-2.5 text-[12.5px]">
            <CalendarClock size={15} className="shrink-0 text-fg-3" />
            <p className="min-w-0 flex-1 truncate text-fg-2">
              Próxima rutina: <span className="font-medium text-fg">{next.routine.name}</span>
            </p>
            <span className="shrink-0 tabular-nums text-fg-3">{formatClock(next.at)}</span>
          </div>
        )}
        {challenge.today.inChallenge && (
          <button type="button" onClick={() => onOpenMain('reto')} className="block w-full text-left">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="text-fg-2">
                Reto {length} días: <span className="font-semibold text-fg">día {challenge.dayNumber}</span>
              </span>
              <span className="tabular-nums text-fg-3">
                {challenge.completed}/{length}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-track">
              <div className="h-full rounded-full bg-good" style={{ width: `${(challenge.completed / length) * 100}%` }} />
            </div>
          </button>
        )}
      </div>

      <div className="border-t border-line p-1.5">
        <MenuRow onClick={() => onOpenMain()} shortcut={`${MOD}O`}>
          Abrir {APP_NAME}
        </MenuRow>
        <MenuRow onClick={onNewBlock} shortcut="N" icon={<Plus size={14} />}>
          Bloqueo rápido…
        </MenuRow>
        <MenuRow onClick={() => onOpenMain('ajustes')} shortcut={`${MOD},`}>
          Ajustes…
        </MenuRow>
        {onQuit && (
          <>
            <div className="mx-2 my-1 h-px bg-line" />
            <MenuRow onClick={onQuit} shortcut={`${MOD}Q`}>
              Salir de {APP_NAME}
            </MenuRow>
          </>
        )}
      </div>
    </div>
  )
}

function MiniStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-elevated px-3 py-2.5 text-center">
      <p className="text-[15px] font-semibold leading-tight tracking-[-0.01em]">{value}</p>
      <p className="mt-0.5 text-[11.5px] leading-tight text-fg-3">{label}</p>
    </div>
  )
}

function MenuRow({ children, onClick, shortcut, icon }: { children: React.ReactNode; onClick: () => void; shortcut?: string; icon?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="tap flex h-8 w-full items-center gap-2 rounded-[10px] px-2.5 text-left text-[13px] text-fg transition-colors hover:bg-fg hover:text-bg"
    >
      {icon && <span className="opacity-80">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-[12px] opacity-50">{shortcut}</span>}
    </button>
  )
}
