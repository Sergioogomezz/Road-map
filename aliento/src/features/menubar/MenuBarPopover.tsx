import { CalendarClock, Lock, Plus, Repeat } from 'lucide-react'
import { APP_NAME, BLOCK_GROUPS, DURATION_PRESETS } from '../../domain/catalog'
import { nextRoutineStart } from '../../domain/logic'
import type { BlockGroupKey } from '../../domain/types'
import { useChallenge, useCurrentBlock, useTodayStats } from '../../hooks/useDerived'
import { useNow } from '../../hooks/useNow'
import { useState } from 'react'
import { useApp } from '../../store/app'
import { formatClock, formatCountdown, formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { MOD } from '../../lib/platform'
import { AppMark } from '../../ui/AppMark'
import { ProgressRing } from '../../ui/ProgressRing'
import { Segmented } from '../../ui/Segmented'
import { extendActiveBlock, quickBlock, requestEndBlock } from '../actions'

interface MenuBarPopoverProps {
  /** Abre la ventana principal (en una sección concreta si se indica). */
  onOpenMain: (route?: string) => void
  onNewBlock: () => void
  onQuit?: () => void
}

const QUICK_GROUPS: BlockGroupKey[] = ['social', 'entertainment', 'all']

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
  const lastGroup = useApp((s) => s.prefs.lastBlock.group)
  const [group, setGroup] = useState<BlockGroupKey>(QUICK_GROUPS.includes(lastGroup) ? lastGroup : 'social')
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
        <span className={cn('h-2 w-2 rounded-full', block ? 'live-dot bg-accent-text' : 'bg-line-strong')} aria-hidden />
      </div>

      <div className="px-3 pb-3">
        {block ? (
          <div className="rounded-[12px] bg-hover p-3.5">
            <div className="flex items-center gap-3.5">
              <ProgressRing
                value={1 - (now - block.startedAt) / (block.endsAt - block.startedAt)}
                size={64}
                stroke={5}
                instant
                label="Tiempo restante"
              >
                {block.kind === 'session' ? <Lock size={18} className="text-accent-text" /> : <Repeat size={18} className="text-accent-text" />}
              </ProgressRing>
              <div className="min-w-0 flex-1">
                <p className="text-[26px] font-semibold leading-none tabular-nums tracking-[-0.02em]">{formatCountdown(block.endsAt - now)}</p>
                <p className="mt-1.5 truncate text-[12.5px] font-medium text-fg">{block.label}</p>
                <p className="text-[12px] text-fg-3">Termina a las {formatClock(block.endsAt)}</p>
              </div>
            </div>
            {block.kind === 'session' && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => extendActiveBlock(15)}
                  className="tap h-8 rounded-[8px] bg-card text-[12.5px] font-medium shadow-button transition hover:bg-card-2"
                >
                  +15 min
                </button>
                <button
                  type="button"
                  onClick={() => requestEndBlock(block.session.id)}
                  className="tap h-8 rounded-[8px] text-[12.5px] font-medium text-fg-2 transition hover:bg-press hover:text-fg"
                >
                  Terminar antes
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-[12px] bg-hover p-3">
            <p className="mb-2 px-0.5 text-[12.5px] font-medium text-fg-2">Bloqueo rápido</p>
            <Segmented
              ariaLabel="Qué bloquear"
              size="sm"
              full
              value={group}
              onChange={setGroup}
              options={QUICK_GROUPS.map((g) => ({
                value: g,
                label: g === 'all' ? 'Todo' : BLOCK_GROUPS.find((x) => x.key === g)!.label.replace('Entretenimiento', 'Ocio'),
              }))}
            />
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {DURATION_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => quickBlock({ durationMin: m, group })}
                  className="tap h-9 rounded-[8px] bg-card text-[12.5px] font-semibold shadow-button transition hover:bg-card-2 active:scale-[0.97]"
                >
                  {formatDuration(m)}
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
                Reto 21 días: <span className="font-medium text-fg">día {challenge.dayNumber}</span>
              </span>
              <span className="tabular-nums text-fg-3">{challenge.completed}/21</span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-track">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(challenge.completed / 21) * 100}%` }} />
            </div>
          </button>
        )}
      </div>

      <div className="border-t border-line p-1.5">
        <MenuRow onClick={() => onOpenMain()} shortcut={`${MOD}O`}>
          Abrir {APP_NAME}
        </MenuRow>
        <MenuRow onClick={onNewBlock} shortcut="N" icon={<Plus size={14} />}>
          Nuevo bloqueo…
        </MenuRow>
        <MenuRow onClick={() => onOpenMain('perfil')} shortcut={`${MOD},`}>
          Preferencias…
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
      className="tap flex h-7 w-full items-center gap-2 rounded-[6px] px-2.5 text-left text-[13px] text-fg transition-colors hover:bg-accent hover:text-accent-fg"
    >
      {icon && <span className="opacity-80">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-[12px] opacity-50">{shortcut}</span>}
    </button>
  )
}
