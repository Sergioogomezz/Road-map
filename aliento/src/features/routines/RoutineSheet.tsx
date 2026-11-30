import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronRight, Info, Plus } from 'lucide-react'
import { EMOJI_CHOICES, ROUTINE_SUGGESTIONS, WEEKDAY_NAME, WEEKDAY_SHORT } from '../../domain/catalog'
import { describeDays, isOvernight, routineDurationMin } from '../../domain/logic'
import { targetIdFor } from '../../domain/seed'
import type { ID, Routine, Weekday } from '../../domain/types'
import { useTargetsById } from '../../hooks/useDerived'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { formatDuration } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { Switch } from '../../ui/Switch'
import { TimeField } from '../../ui/TimeField'
import { TargetTile, TileStack } from '../../ui/TargetTile'
import { requestDeleteRoutine } from '../actions'
import { AppPickerSheet } from '../apps/AppPickerSheet'

/** Hoja para crear o editar una rutina, con el mismo esquema que en el iPhone. */
export function RoutineSheet() {
  const editor = useUI((s) => s.routineEditor)
  const close = () => useUI.getState().setRoutineEditor(null)
  const routine = useApp((s) => (editor?.id ? s.routines.find((r) => r.id === editor.id) : undefined))
  return (
    <Modal open={Boolean(editor)} onClose={close} label={routine ? 'Editar rutina' : 'Crear rutina'} width={600}>
      {editor && <SheetBody key={editor.id ?? 'new'} routine={routine} onClose={close} />}
    </Modal>
  )
}

function SheetBody({ routine, onClose }: { routine?: Routine; onClose: () => void }) {
  const byId = useTargetsById()
  const addRoutine = useApp((s) => s.addRoutine)
  const updateRoutine = useApp((s) => s.updateRoutine)
  const commitment = useApp((s) => s.prefs.commitmentMode)
  const toast = useUI((s) => s.toast)

  const [emoji, setEmoji] = useState(routine?.emoji ?? '📈')
  const [pickingEmoji, setPickingEmoji] = useState(false)
  const [name, setName] = useState(routine?.name ?? '')
  const [targetIds, setTargetIds] = useState<ID[]>(routine?.targetIds ?? [])
  const [picker, setPicker] = useState(false)
  const [days, setDays] = useState<Weekday[]>(routine?.days ?? [0, 1, 2, 3, 4])
  const [allDay, setAllDay] = useState(routine?.allDay ?? false)
  const [start, setStart] = useState(routine && !routine.allDay ? routine.start : '09:00')
  const [end, setEnd] = useState(routine && !routine.allDay ? routine.end : '17:00')
  const [strict, setStrict] = useState(routine ? routine.mode === 'block' : true)

  const selected = targetIds.map((id) => byId.get(id)).filter((t) => t !== undefined)
  const suggestions = ROUTINE_SUGGESTIONS.map((id) => byId.get(targetIdFor(id))).filter((t) => t !== undefined)

  const problem = !name.trim()
    ? 'Ponle un nombre a la rutina'
    : targetIds.length === 0
      ? 'Selecciona al menos una app'
      : days.length === 0
        ? 'Elige al menos un día'
        : !allDay && start === end
          ? 'La hora de fin debe ser distinta'
          : null

  const save = () => {
    if (problem) return
    const data = {
      name: name.trim(),
      emoji,
      days: [...days].sort((a, b) => a - b),
      allDay,
      start: allDay ? '00:00' : start,
      end: allDay ? '00:00' : end,
      mode: strict ? ('block' as const) : ('breath' as const),
      targetIds,
    }
    if (routine) {
      updateRoutine(routine.id, data)
      toast({ tone: 'success', title: 'Rutina guardada', body: `${describeDays(data.days)}, ${allDay ? 'todo el día' : `de ${start} a ${end}`}.` })
    } else {
      addRoutine({ ...data, enabled: true })
      toast({ tone: 'success', title: `«${data.name}» creada`, body: `${describeDays(data.days)}, ${allDay ? 'todo el día' : `de ${start} a ${end}`}.` })
    }
    onClose()
  }

  const toggleDay = (d: Weekday) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])
  const toggleTarget = (id: ID) => setTargetIds(targetIds.includes(id) ? targetIds.filter((x) => x !== id) : [...targetIds, id])
  const duration = allDay || start === end ? null : routineDurationMin({ start, end })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      className="space-y-3 px-4 pb-5 pt-4 sm:px-5 sm:pt-5"
    >
      {/* Emoji + nombre */}
      <Block>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPickingEmoji(!pickingEmoji)}
            aria-label="Elegir emoji"
            aria-expanded={pickingEmoji}
            className="tap grid h-14 w-14 shrink-0 place-items-center rounded-[16px] bg-field text-[30px] transition hover:bg-field-2"
          >
            {emoji}
          </button>
          <input
            data-autofocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
            placeholder="Nombre de la rutina"
            aria-label="Nombre de la rutina"
            className="field h-14 text-[18px]"
          />
        </div>
        <AnimatePresence initial={false}>
          {pickingEmoji && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-8 gap-1.5 pt-3">
                {EMOJI_CHOICES.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => {
                      setEmoji(e)
                      setPickingEmoji(false)
                    }}
                    className={cn('grid aspect-square place-items-center rounded-[12px] text-[24px] transition hover:bg-field', e === emoji && 'bg-field-2')}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Block>

      {/* Seleccionar apps */}
      <button type="button" onClick={() => setPicker(true)} className="block w-full text-left">
        <Block className="flex items-center gap-3 py-5 transition hover:brightness-110">
          <span className="min-w-0 flex-1">
            <span className="block text-[21px] font-semibold">Seleccionar apps</span>
            {selected.length > 0 && <span className="block text-[14px] text-fg-2">{selected.length} seleccionadas</span>}
          </span>
          {selected.length > 0 && <TileStack targets={selected} size={28} max={4} className="[&>span]:ring-[var(--card-top)]" />}
          <ChevronRight size={26} className="shrink-0 text-fg" />
        </Block>
      </button>

      {/* Sugeridas */}
      <Block>
        <p className="text-[21px] font-semibold">Sugeridas</p>
        <div className="mt-4 flex flex-wrap gap-4">
          {suggestions.map((t) => {
            const on = targetIds.includes(t.id)
            return (
              <button key={t.id} type="button" onClick={() => toggleTarget(t.id)} aria-pressed={on} aria-label={`${on ? 'Quitar' : 'Añadir'} ${t.name}`} title={t.name} className="relative">
                <TargetTile target={t} size={54} />
                <span
                  className={cn(
                    'absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full shadow-[0_0_0_2px_var(--card)]',
                    on ? 'bg-good text-[#0b0b0c]' : 'bg-white text-black',
                  )}
                >
                  {on ? <Check size={14} strokeWidth={3.2} /> : <Plus size={14} strokeWidth={3} />}
                </span>
              </button>
            )
          })}
        </div>
      </Block>

      {/* Días */}
      <Block>
        <p className="text-[21px] font-semibold">Días</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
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
                  'tap grid h-[52px] w-[52px] place-items-center rounded-[16px] text-[20px] font-medium transition active:scale-95',
                  on ? 'bg-fg text-bg' : 'bg-field text-fg-3 hover:text-fg-2',
                )}
              >
                {d}
              </button>
            )
          })}
        </div>
      </Block>

      {/* Horario */}
      <Block>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[21px] font-semibold">Todo el día</p>
          <Switch checked={allDay} onChange={setAllDay} label="Todo el día" />
        </div>
        <AnimatePresence initial={false}>
          {!allDay && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid grid-cols-2 gap-3 pt-4">
                <div>
                  <p className="text-[16px] text-fg-2">Hora Inicio</p>
                  <TimeField label="Hora de inicio" value={start} onChange={setStart} className="mt-2" />
                </div>
                <div>
                  <p className="text-[16px] text-fg-2">Hora Fin</p>
                  <TimeField label="Hora de fin" value={end} onChange={setEnd} className="mt-2" />
                </div>
              </div>
              {duration !== null && (
                <p className="pt-2 text-[13px] text-fg-3">
                  {formatDuration(duration)}
                  {isOvernight({ start, end }) && ', termina al día siguiente'}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Block>

      {/* Modo estricto */}
      <Block className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[21px] font-semibold">Modo estricto</p>
          <p className="text-[15px] text-fg-2">{strict ? 'Estricto' : 'Con respiros'}</p>
        </div>
        <Switch checked={strict} onChange={setStrict} label="Modo estricto" />
      </Block>

      <p className="flex gap-3 px-2 pt-1 text-[16px] leading-snug text-fg-2">
        <Info size={20} className="mt-0.5 shrink-0" />
        {strict
          ? `No podrás tomarte ningún descanso${commitment ? ' y desactivarla pedirá una pausa y una frase' : ', y desactivarla mientras esté activa pedirá una pausa y una frase'}.`
          : 'Al abrir una app de la rutina tendrás un respiro y podrás tomarte un descanso consciente.'}
      </p>

      <div className="pt-2">
        <Button type="submit" variant="cta" size="xl" className="w-full" disabled={Boolean(problem)}>
          {routine ? 'Guardar cambios' : 'Crear Rutina'}
        </Button>
        <p className="mt-2 h-5 text-center text-[13px] text-fg-3">{problem ?? ''}</p>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="tap flex-1 rounded-full py-3 text-[17px] font-semibold text-fg hover:bg-hover">
            Cancelar
          </button>
          {routine && (
            <button
              type="button"
              onClick={() => {
                onClose()
                requestDeleteRoutine(routine.id)
              }}
              className="tap flex-1 rounded-full py-3 text-[17px] font-semibold text-bad-text hover:bg-bad-soft"
            >
              Eliminar
            </button>
          )}
        </div>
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
    </form>
  )
}

function Block({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('surface rounded-[26px] p-5', className)}>{children}</div>
}
