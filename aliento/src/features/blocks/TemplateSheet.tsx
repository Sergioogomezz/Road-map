import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { DURATION_PRESETS, EMOJI_CHOICES } from '../../domain/catalog'
import type { ID } from '../../domain/types'
import { useTargetsById } from '../../hooks/useDerived'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { TileStack } from '../../ui/TargetTile'
import { AppPickerSheet } from '../apps/AppPickerSheet'

/** Crear o editar una plantilla de bloqueo rápido. */
export function TemplateSheet() {
  const editor = useUI((s) => s.templateEditor)
  const close = () => useUI.getState().setTemplateEditor(null)
  const template = useApp((s) => (editor?.id ? s.templates.find((t) => t.id === editor.id) : undefined))
  return (
    <Modal open={Boolean(editor)} onClose={close} label={template ? 'Editar plantilla' : 'Nueva plantilla'} width={560} z={75}>
      {editor && <Body key={editor.id ?? 'new'} id={editor.id} onClose={close} />}
    </Modal>
  )
}

function Body({ id, onClose }: { id: ID | null; onClose: () => void }) {
  const template = useApp((s) => (id ? s.templates.find((t) => t.id === id) : undefined))
  const addTemplate = useApp((s) => s.addTemplate)
  const updateTemplate = useApp((s) => s.updateTemplate)
  const removeTemplate = useApp((s) => s.removeTemplate)
  const toast = useUI((s) => s.toast)
  const byId = useTargetsById()
  const [emoji, setEmoji] = useState(template?.emoji ?? '🎯')
  const [name, setName] = useState(template?.name ?? '')
  const [targetIds, setTargetIds] = useState<ID[]>(template?.targetIds ?? [])
  const [duration, setDuration] = useState(template?.durationMin ?? 45)
  const [picker, setPicker] = useState(false)
  const apps = targetIds.map((x) => byId.get(x)).filter((t) => t !== undefined)
  const valid = name.trim().length > 0 && targetIds.length > 0

  return (
    <div className="space-y-3 px-4 pb-5 pt-4 sm:px-5 sm:pt-5">
      <h2 className="px-1 text-[22px] font-bold">{template ? 'Editar plantilla' : 'Nueva plantilla'}</h2>
      <div className="surface rounded-[26px] p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-[16px] bg-field text-[30px]">{emoji}</span>
          <input
            data-autofocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={18}
            placeholder="Nombre de la plantilla"
            aria-label="Nombre de la plantilla"
            className="field h-14 text-[18px]"
          />
        </div>
        <div className="mt-3 grid grid-cols-8 gap-1.5">
          {EMOJI_CHOICES.slice(0, 16).map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => setEmoji(e)}
              aria-pressed={e === emoji}
              className={cn('grid aspect-square place-items-center rounded-[12px] text-[22px] transition hover:bg-field', e === emoji && 'bg-field-2')}
            >
              {e}
            </button>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => setPicker(true)} className="block w-full text-left">
        <div className="surface flex items-center gap-3 rounded-[26px] p-5 transition hover:brightness-110">
          <span className="min-w-0 flex-1">
            <span className="block text-[20px] font-semibold">Seleccionar apps</span>
            {apps.length > 0 && <span className="block text-[14px] text-fg-2">{apps.length} seleccionadas</span>}
          </span>
          {apps.length > 0 && <TileStack targets={apps} size={26} max={4} className="[&>span]:ring-[var(--card-top)]" />}
          <ChevronRight size={24} />
        </div>
      </button>
      <div className="surface rounded-[26px] p-5">
        <p className="text-[20px] font-semibold">Duración por defecto</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {DURATION_PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={duration === m}
              onClick={() => setDuration(m)}
              className={cn('tap h-12 rounded-[16px] text-[16px] font-semibold transition', duration === m ? 'bg-fg text-bg' : 'bg-field text-fg-2 hover:text-fg')}
            >
              {formatDuration(m)}
            </button>
          ))}
        </div>
      </div>
      <Button
        variant="cta"
        size="xl"
        className="w-full"
        disabled={!valid}
        onClick={() => {
          const data = { name: name.trim(), emoji, targetIds, durationMin: duration }
          if (template) updateTemplate(template.id, data)
          else addTemplate(data)
          toast({ tone: 'success', title: template ? 'Plantilla guardada' : `Plantilla «${data.name}» creada` })
          onClose()
        }}
      >
        {template ? 'Guardar plantilla' : 'Crear plantilla'}
      </Button>
      <div className="flex gap-2">
        <button type="button" onClick={onClose} className="tap flex-1 rounded-full py-3 text-[17px] font-semibold hover:bg-hover">
          Cancelar
        </button>
        {template && (
          <button
            type="button"
            onClick={() => {
              removeTemplate(template.id)
              toast({ title: `Plantilla «${template.name}» eliminada` })
              onClose()
            }}
            className="tap flex-1 rounded-full py-3 text-[17px] font-semibold text-bad-text hover:bg-bad-soft"
          >
            Eliminar
          </button>
        )}
      </div>
      <AppPickerSheet
        open={picker}
        initial={targetIds}
        onClose={() => setPicker(false)}
        onSave={(ids) => {
          setTargetIds(ids)
          setPicker(false)
        }}
      />
    </div>
  )
}
