import { Check, Coffee, Moon, Pencil, Plus, Sunrise, Sunset, Trash, Wind, Lock, type LucideIcon } from 'lucide-react'
import { ROUTINE_TEMPLATES, WEEKDAY_NAME, WEEKDAY_SHORT, type RoutineTemplate } from '../../domain/catalog'
import { describeDays, isOvernight, isRoutineActive, nextRoutineStart, routineDurationMin, routineEndsAt } from '../../domain/logic'
import type { Routine } from '../../domain/types'
import { useTargetsById } from '../../hooks/useDerived'
import { useMinute } from '../../hooks/useNow'
import { Page, PageHeader } from '../../layout/PageHeader'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { capitalize, dayKey, diffDays, formatClock, formatDuration, formatLongDate } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button, IconButton } from '../../ui/Button'
import { Card, CardHeader, SectionTitle } from '../../ui/Card'
import { Switch } from '../../ui/Switch'
import { TileStack } from '../../ui/TargetTile'
import { requestDeleteRoutine, requestToggleRoutine } from '../actions'
import { TodayTimeline } from './TodayTimeline'

const TEMPLATE_ICON: Record<RoutineTemplate['icon'], LucideIcon> = { sunrise: Sunrise, sunset: Sunset, moon: Moon, coffee: Coffee }

export function RoutinesView() {
  const routines = useApp((s) => s.routines)
  const setEditor = useUI((s) => s.setRoutineEditor)
  const minute = useMinute()
  const activeCount = routines.filter((r) => isRoutineActive(r, minute)).length

  return (
    <Page>
      <PageHeader
        title="Rutinas"
        subtitle="Deja que tus buenos hábitos se activen solos: bloqueos o respiros que se encienden a su hora."
        actions={
          <Button variant="primary" size="lg" icon={Plus} onClick={() => setEditor({ id: null })}>
            Nueva rutina
          </Button>
        }
      />

      <Card className="p-5 sm:p-6">
        <CardHeader
          title={`Hoy, ${formatLongDate(minute).split(',')[0]}`}
          description={activeCount ? `${activeCount === 1 ? 'Hay una rutina activa' : `Hay ${activeCount} rutinas activas`} ahora mismo.` : 'Ninguna rutina activa en este momento.'}
        />
        <div className="mt-5">
          <TodayTimeline routines={routines} />
        </div>
      </Card>

      <SectionTitle className="mt-9">Tus rutinas</SectionTitle>
      {routines.length === 0 ? (
        <Card className="px-6 py-10 text-center">
          <p className="text-[15px] font-semibold">Aún no tienes rutinas</p>
          <p className="mt-1 text-[13.5px] text-fg-2">Empieza con una plantilla o crea la tuya.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
          {routines.map((r) => (
            <RoutineCard key={r.id} routine={r} now={minute} />
          ))}
        </div>
      )}

      <SectionTitle className="mt-9">Plantillas</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 lg:gap-5">
        {ROUTINE_TEMPLATES.map((t) => (
          <TemplateCard key={t.id} template={t} />
        ))}
      </div>
    </Page>
  )
}

function nextLabel(r: Routine, now: number): string | null {
  const next = nextRoutineStart([r], now)
  if (!next) return null
  const d = diffDays(dayKey(now), dayKey(next.at))
  const when = d === 0 ? 'hoy' : d === 1 ? 'mañana' : `el ${WEEKDAY_NAME[(new Date(next.at).getDay() + 6) % 7]}`
  return `Próxima vez: ${when} a las ${formatClock(next.at)}`
}

function RoutineCard({ routine: r, now }: { routine: Routine; now: number }) {
  const byId = useTargetsById()
  const setEditor = useUI((s) => s.setRoutineEditor)
  const active = isRoutineActive(r, now)
  const targets = r.targetIds.map((id) => byId.get(id)).filter((t) => t !== undefined)
  const ModeIcon = r.mode === 'block' ? Lock : Wind

  return (
    <Card className={cn('flex flex-col p-5 transition-opacity', !r.enabled && 'opacity-70')}>
      <div className="flex items-start gap-3">
        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-[10px]', r.enabled ? 'bg-accent-soft text-accent-text' : 'bg-hover text-fg-3')}>
          <ModeIcon size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-fg">{r.name}</p>
          <p className="text-[13px] text-fg-2">{r.mode === 'block' ? 'Bloqueo total' : 'Respiro antes de entrar'}</p>
        </div>
        <Switch checked={r.enabled} onChange={(v) => requestToggleRoutine(r.id, v)} label={`Rutina ${r.name}`} />
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-[26px] font-semibold tabular-nums tracking-[-0.02em]">
          {r.start} – {r.end}
        </p>
        <p className="text-[13px] text-fg-3">
          {formatDuration(routineDurationMin(r))}
          {isOvernight(r) && ', acaba al día siguiente'}
        </p>
        {active && (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-0.5 text-[12px] font-medium text-accent-text">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent-text" />
            Activa hasta las {formatClock(routineEndsAt(r, now))}
          </span>
        )}
      </div>

      <div className="mt-3 flex gap-1" aria-label={describeDays(r.days)}>
        {WEEKDAY_SHORT.map((d, i) => (
          <span
            key={d}
            className={cn(
              'grid h-7 w-7 place-items-center rounded-full text-[12px] font-semibold',
              r.days.includes(i as 0) ? 'bg-accent text-accent-fg' : 'bg-hover text-fg-3',
            )}
          >
            {d}
          </span>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-2.5">
        <TileStack targets={targets} size={20} max={6} />
        <span className="text-[13px] text-fg-2">{targets.length} webs y apps</span>
      </div>

      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-3 border-t border-line pt-3.5">
          <p className="truncate text-[12.5px] text-fg-3">{r.enabled ? (nextLabel(r, now) ?? describeDays(r.days)) : 'Desactivada'}</p>
          <div className="flex shrink-0 items-center gap-1">
            <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEditor({ id: r.id })}>
              Editar
            </Button>
            <IconButton size="sm" icon={Trash} label={`Eliminar ${r.name}`} onClick={() => requestDeleteRoutine(r.id)} />
          </div>
        </div>
      </div>
    </Card>
  )
}

function TemplateCard({ template: t }: { template: RoutineTemplate }) {
  const existing = useApp((s) => s.routines.find((r) => r.templateId === t.id))
  const addFromTemplate = useApp((s) => s.addRoutineFromTemplate)
  const toast = useUI((s) => s.toast)
  const Icon = TEMPLATE_ICON[t.icon]
  const added = Boolean(existing?.enabled)
  return (
    <Card className="flex flex-col p-5">
      <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-accent-soft text-accent-text">
        <Icon size={19} />
      </span>
      <p className="mt-4 text-[15px] font-semibold">{t.name}</p>
      <p className="mt-1 text-[13px] leading-snug text-fg-2">{t.description}</p>
      <p className="mt-3 text-[12.5px] text-fg-3">
        {capitalize(describeDays(t.days))}, {t.start}–{t.end}. {t.mode === 'block' ? 'Bloqueo total.' : 'Respiro.'}
      </p>
      <div className="mt-auto pt-4">
        <Button
          className="w-full"
          variant={added ? 'secondary' : 'primary'}
          icon={added ? Check : Plus}
          disabled={added}
          onClick={() => {
            const r = addFromTemplate(t.id)
            if (r) toast({ tone: 'success', title: `«${t.name}» activada`, body: `${describeDays(t.days)}, de ${t.start} a ${t.end}.` })
          }}
        >
          {added ? 'Activada' : existing ? 'Volver a activar' : 'Activar'}
        </Button>
      </div>
    </Card>
  )
}
