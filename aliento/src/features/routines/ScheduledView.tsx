import { Check, Plus } from 'lucide-react'
import { ROUTINE_TEMPLATES } from '../../domain/catalog'
import { abbreviateDays, describeDays, isRoutineActive, nextRoutineStart, routineRange } from '../../domain/logic'
import { useNow } from '../../hooks/useNow'
import { Screen } from '../../layout/Screen'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { dayKey, diffDays, formatClock } from '../../lib/time'
import { Button } from '../../ui/Button'
import { SectionTitle } from '../../ui/Card'
import { Switch } from '../../ui/Switch'
import { requestToggleRoutine } from '../actions'
import { RoutineRow } from './RoutineView'
import { TodayTimeline } from './TodayTimeline'

/** Todas las rutinas programadas, con su interruptor, y las plantillas de un clic. */
export function ScheduledView() {
  const routines = useApp((s) => s.routines)
  const setEditor = useUI((s) => s.setRoutineEditor)
  const now = useNow()

  const nextText = (id: string) => {
    const r = routines.find((x) => x.id === id)
    if (!r || !r.enabled) return 'Desactivada'
    if (isRoutineActive(r, now)) return 'Activa ahora'
    const next = nextRoutineStart([r], now)
    if (!next) return describeDays(r.days)
    const d = diffDays(dayKey(now), dayKey(next.at))
    return `${d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : describeDays(r.days)} a las ${formatClock(next.at)}`
  }

  return (
    <Screen>
      <div className="surface rounded-[26px] p-5 sm:p-6">
        <p className="mb-4 text-[17px] text-fg-2">Hoy</p>
        <TodayTimeline routines={routines} />
      </div>

      <SectionTitle
        className="mt-10"
        actions={
          <Button variant="secondary" icon={Plus} onClick={() => setEditor({ id: null })}>
            Crear Rutina
          </Button>
        }
      >
        Programadas
      </SectionTitle>
      {routines.length === 0 ? (
        <div className="surface rounded-[26px] px-6 py-8 text-center">
          <p className="text-[19px] font-semibold">Aún no tienes rutinas</p>
          <p className="mt-1 text-[16px] text-fg-2">Empieza con una plantilla de abajo o crea la tuya.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
          {routines.map((r) => (
            <div key={r.id}>
              <RoutineRow
                emoji={r.emoji}
                name={r.name}
                subtitle={`${r.targetIds.length} apps · ${abbreviateDays(r.days)}`}
                pill={routineRange(r)}
                onClick={() => setEditor({ id: r.id })}
                strict={r.mode === 'block'}
                muted={!r.enabled}
                trailing={<Switch checked={r.enabled} onChange={(v) => requestToggleRoutine(r.id, v)} label={`Rutina ${r.name}`} />}
              />
              <p className="mt-2 px-3 text-[14px] text-fg-3">{nextText(r.id)}</p>
            </div>
          ))}
        </div>
      )}

      <SectionTitle className="mt-10">Plantillas</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:gap-5">
        {ROUTINE_TEMPLATES.map((t) => (
          <TemplateCard key={t.id} templateId={t.id} />
        ))}
      </div>
    </Screen>
  )
}

function TemplateCard({ templateId }: { templateId: string }) {
  const t = ROUTINE_TEMPLATES.find((x) => x.id === templateId)!
  const existing = useApp((s) => s.routines.find((r) => r.templateId === templateId))
  const add = useApp((s) => s.addRoutineFromTemplate)
  const toast = useUI((s) => s.toast)
  const added = Boolean(existing?.enabled)
  return (
    <div className="surface flex items-center gap-4 rounded-[26px] p-5">
      <span className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-[18px] bg-field text-[32px]">{t.emoji}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[19px] font-bold">{t.name}</p>
        <p className="text-[14px] text-fg-2">
          {abbreviateDays(t.days)}, {t.start}–{t.end}. {t.mode === 'block' ? 'Estricto.' : 'Con respiros.'}
        </p>
      </div>
      <Button
        variant={added ? 'secondary' : 'cta'}
        icon={added ? Check : Plus}
        disabled={added}
        onClick={() => {
          if (add(t.id)) toast({ tone: 'success', title: `«${t.name}» activada`, body: `${describeDays(t.days)}, de ${t.start} a ${t.end}.` })
        }}
      >
        {added ? 'Activa' : existing ? 'Activar' : 'Añadir'}
      </Button>
    </div>
  )
}
