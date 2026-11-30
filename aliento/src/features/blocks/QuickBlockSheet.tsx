import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { DURATION_PRESETS } from '../../domain/catalog'
import { useActiveSession, useTargetsById } from '../../hooks/useDerived'
import { useNow } from '../../hooks/useNow'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { formatClock, formatCountdown, formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { ProgressBar } from '../../ui/ProgressBar'
import { TileStack } from '../../ui/TargetTile'
import { extendActiveBlock, quickBlock, requestEndBlock } from '../actions'

/** Hoja del botón +: plantillas (Focus, Estudiar, Gym…) e «Iniciar Bloqueo Rápido». */
export function QuickBlockSheet() {
  const open = useUI((s) => s.newBlock)
  const setOpen = useUI((s) => s.setNewBlock)
  return (
    <Modal open={open} onClose={() => setOpen(false)} label="Bloqueo rápido" width={600}>
      {open && <SheetBody onClose={() => setOpen(false)} />}
    </Modal>
  )
}

function SheetBody({ onClose }: { onClose: () => void }) {
  const session = useActiveSession()
  return session ? <ActiveBody onClose={onClose} /> : <PickBody onClose={onClose} />
}

function PickBody({ onClose }: { onClose: () => void }) {
  const templates = useApp((s) => s.templates)
  const last = useApp((s) => s.prefs.lastBlock)
  const setTemplateEditor = useUI((s) => s.setTemplateEditor)
  const initial = templates.find((t) => t.id === last.templateId) ?? templates[0]
  const [selectedId, setSelectedId] = useState<string | null>(initial?.id ?? null)
  const selected = templates.find((t) => t.id === selectedId)
  const [duration, setDuration] = useState<number>(selected?.durationMin ?? 45)
  const byId = useTargetsById()
  const apps = selected ? selected.targetIds.map((id) => byId.get(id)).filter((t) => t !== undefined) : []

  return (
    <div className="px-4 pb-5 pt-4 sm:px-5 sm:pt-5">
      <div className="grid grid-cols-3 gap-3">
        {templates.map((t) => {
          const on = t.id === selectedId
          return (
            <div key={t.id} className="relative">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSelectedId(t.id)
                  setDuration(t.durationMin)
                }}
                className={cn(
                  'surface flex h-[118px] w-full flex-col justify-between rounded-[24px] p-4 text-left transition active:scale-[0.98]',
                  on ? 'shadow-[inset_0_0_0_2px_var(--fg)]' : 'hover:brightness-110',
                )}
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-field text-[22px]">{t.emoji}</span>
                <span className="truncate text-[19px] font-bold">{t.name}</span>
              </button>
              {on && (
                <button
                  type="button"
                  onClick={() => setTemplateEditor({ id: t.id })}
                  aria-label={`Editar plantilla ${t.name}`}
                  className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-field text-fg-2 transition hover:text-fg"
                >
                  <Pencil size={14} />
                </button>
              )}
            </div>
          )
        })}
        <button
          type="button"
          onClick={() => setTemplateEditor({ id: null })}
          className="flex h-[118px] flex-col justify-between rounded-[24px] bg-card/60 p-4 text-left text-fg-2 transition hover:bg-card"
        >
          <Plus size={30} strokeWidth={1.6} />
          <span className="text-[19px] font-bold">Plantilla</span>
        </button>
      </div>

      {selected && (
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[16px] font-semibold">Duración</p>
            <div className="flex items-center gap-2 text-[14px] text-fg-2">
              <TileStack targets={apps} size={22} max={5} className="[&>span]:ring-[var(--elevated)]" />
              {apps.length} apps
            </div>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {DURATION_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={duration === m}
                onClick={() => setDuration(m)}
                className={cn(
                  'tap h-12 rounded-[16px] text-[16px] font-semibold transition',
                  duration === m ? 'bg-fg text-bg' : 'bg-field text-fg-2 hover:text-fg',
                )}
              >
                {formatDuration(m)}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[14px] text-fg-2">Hasta las {formatClock(Date.now() + duration * 60_000)}.</p>
        </div>
      )}

      <Button
        variant="cta"
        size="xl"
        className="mt-6 w-full"
        disabled={!selected || apps.length === 0}
        onClick={() => {
          if (!selected) return
          if (quickBlock({ templateId: selected.id, durationMin: duration })) onClose()
        }}
      >
        Iniciar Bloqueo Rápido
      </Button>
    </div>
  )
}

function ActiveBody({ onClose }: { onClose: () => void }) {
  const session = useActiveSession()!
  const now = useNow()
  const byId = useTargetsById()
  const apps = session.targetIds.map((id) => byId.get(id)).filter((t) => t !== undefined)
  const progress = (now - session.startedAt) / (session.endsAt - session.startedAt)
  return (
    <div className="px-4 pb-5 pt-4 sm:px-5 sm:pt-5">
      <div className="surface rounded-[26px] p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-[16px] bg-field text-[30px]">{session.emoji}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[21px] font-bold">{session.label}</p>
            <p className="text-[15px] text-fg-2">Termina a las {formatClock(session.endsAt)}</p>
          </div>
        </div>
        <p className="mt-5 text-[52px] font-bold leading-none tabular-nums tracking-[-0.03em]">{formatCountdown(session.endsAt - now)}</p>
        <ProgressBar value={progress} className="mt-4" label="Progreso del bloqueo" />
        <div className="mt-4 flex items-center gap-2 text-[14px] text-fg-2">
          <TileStack targets={apps} size={22} max={6} className="[&>span]:ring-[var(--card)]" />
          {apps.length} apps en pausa
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button size="xl" variant="secondary" icon={Plus} onClick={() => extendActiveBlock(15)}>
          15 min
        </Button>
        <Button
          size="xl"
          variant="secondary"
          onClick={() => {
            onClose()
            requestEndBlock(session.id)
          }}
        >
          Terminar
        </Button>
      </div>
    </div>
  )
}
