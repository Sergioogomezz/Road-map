import { useState } from 'react'
import { Lock, Wind } from 'lucide-react'
import { WEEKDAY_NAME, WEEKDAY_SHORT } from '../../domain/catalog'
import { describeDays, isOvernight, routineDurationMin } from '../../domain/logic'
import type { InterventionMode, Routine, Weekday } from '../../domain/types'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Chip } from '../../ui/Chip'
import { FieldLabel, TextInput } from '../../ui/Field'
import { Modal, ModalHeader } from '../../ui/Modal'
import { Segmented } from '../../ui/Segmented'
import { TargetPicker } from '../blocks/TargetPicker'

/** Hoja para crear o editar una rutina. */
export function RoutineEditor() {
  const editor = useUI((s) => s.routineEditor)
  const close = () => useUI.getState().setRoutineEditor(null)
  const routine = useApp((s) => (editor?.id ? s.routines.find((r) => r.id === editor.id) : undefined))
  return (
    <Modal open={Boolean(editor)} onClose={close} label={routine ? 'Editar rutina' : 'Nueva rutina'} width={640}>
      {editor && <EditorBody key={editor.id ?? 'new'} routine={routine} onClose={close} />}
    </Modal>
  )
}

const DAY_PRESETS: { label: string; days: Weekday[] }[] = [
  { label: 'Entre semana', days: [0, 1, 2, 3, 4] },
  { label: 'Fines de semana', days: [5, 6] },
  { label: 'Todos los días', days: [0, 1, 2, 3, 4, 5, 6] },
]

function EditorBody({ routine, onClose }: { routine?: Routine; onClose: () => void }) {
  const targets = useApp((s) => s.targets)
  const addRoutine = useApp((s) => s.addRoutine)
  const updateRoutine = useApp((s) => s.updateRoutine)
  const toast = useUI((s) => s.toast)

  const [name, setName] = useState(routine?.name ?? '')
  const [days, setDays] = useState<Weekday[]>(routine?.days ?? [0, 1, 2, 3, 4])
  const [start, setStart] = useState(routine?.start ?? '09:00')
  const [end, setEnd] = useState(routine?.end ?? '12:00')
  const [mode, setMode] = useState<InterventionMode>(routine?.mode ?? 'block')
  const [targetIds, setTargetIds] = useState<string[]>(
    routine?.targetIds ?? targets.filter((t) => t.category === 'social' || t.category === 'entertainment').map((t) => t.id),
  )

  const sameTime = start === end
  const errors = [
    !name.trim() && 'Ponle un nombre.',
    days.length === 0 && 'Elige al menos un día.',
    sameTime && 'La hora de fin tiene que ser distinta a la de inicio.',
    targetIds.length === 0 && 'Elige al menos una web o app.',
  ].filter(Boolean) as string[]

  const save = () => {
    if (errors.length) return
    const data = { name: name.trim(), days: [...days].sort((a, b) => a - b), start, end, mode, targetIds }
    if (routine) {
      updateRoutine(routine.id, data)
      toast({ tone: 'success', title: 'Rutina guardada', body: `${describeDays(data.days)}, de ${start} a ${end}.` })
    } else {
      addRoutine({ ...data, enabled: true })
      toast({ tone: 'success', title: `«${data.name}» creada`, body: `${describeDays(data.days)}, de ${start} a ${end}.` })
    }
    onClose()
  }

  const toggleDay = (d: Weekday) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])
  const duration = sameTime ? null : routineDurationMin({ start, end })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <ModalHeader
        title={routine ? 'Editar rutina' : 'Nueva rutina'}
        description="Elige cuándo se activa y qué hace. Funciona aunque no te acuerdes."
        onClose={onClose}
      />
      <div className="space-y-6 px-6 pb-2 pt-3">
        <div>
          <FieldLabel htmlFor="routine-name">Nombre</FieldLabel>
          <TextInput
            id="routine-name"
            data-autofocus
            value={name}
            maxLength={40}
            placeholder="Por ejemplo: Mañanas de foco profundo"
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <FieldLabel hint={days.length ? describeDays(days) : undefined}>Días</FieldLabel>
          <div className="flex flex-wrap items-center gap-1.5">
            {WEEKDAY_SHORT.map((d, i) => {
              const on = days.includes(i as Weekday)
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  aria-label={WEEKDAY_NAME[i]}
                  onClick={() => toggleDay(i as Weekday)}
                  className={cn(
                    'tap grid h-9 w-9 place-items-center rounded-full text-[13px] font-semibold transition active:scale-95',
                    on ? 'bg-accent text-accent-fg' : 'bg-hover text-fg-2 hover:bg-press',
                  )}
                >
                  {d}
                </button>
              )
            })}
            <span className="mx-1 hidden h-5 w-px bg-line-strong sm:block" />
            {DAY_PRESETS.map((p) => (
              <Chip key={p.label} selected={p.days.join() === [...days].sort().join()} onClick={() => setDays(p.days)} className="h-8">
                {p.label}
              </Chip>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:max-w-[360px]">
          <div>
            <FieldLabel htmlFor="routine-start">Empieza</FieldLabel>
            <TextInput id="routine-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
          </div>
          <div>
            <FieldLabel htmlFor="routine-end">Termina</FieldLabel>
            <TextInput id="routine-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required />
          </div>
        </div>
        <p className="-mt-3 text-[12.5px] text-fg-3">
          {duration === null
            ? 'Elige dos horas distintas.'
            : `${formatDuration(duration)}${isOvernight({ start, end }) ? ', termina al día siguiente' : ''}.`}
        </p>

        <div>
          <FieldLabel>Qué hace</FieldLabel>
          <Segmented
            ariaLabel="Tipo de intervención"
            value={mode}
            onChange={setMode}
            options={[
              {
                value: 'breath',
                label: (
                  <>
                    <Wind size={14} /> Respiro
                  </>
                ),
              },
              {
                value: 'block',
                label: (
                  <>
                    <Lock size={14} /> Bloqueo total
                  </>
                ),
              },
            ]}
          />
          <p className="mt-2 text-[12.5px] text-fg-3">
            {mode === 'block'
              ? 'No podrás entrar en lo que elijas mientras dure la rutina.'
              : 'Antes de entrar aparecerá una pausa de 10 segundos. Después decides tú.'}
          </p>
        </div>

        <div>
          <FieldLabel hint={`${targetIds.length} elegidas`}>Webs y apps</FieldLabel>
          <TargetPicker targets={targets} selected={targetIds} onChange={setTargetIds} />
        </div>
      </div>

      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-elevated/95 px-6 py-4 backdrop-blur">
        <p className="text-[12.5px] text-fg-3">{errors[0] ?? 'Todo listo.'}</p>
        <div className="flex gap-2">
          <Button size="lg" onClick={onClose}>
            Cancelar
          </Button>
          <Button size="lg" variant="primary" type="submit" disabled={errors.length > 0}>
            {routine ? 'Guardar cambios' : 'Crear rutina'}
          </Button>
        </div>
      </div>
    </form>
  )
}
