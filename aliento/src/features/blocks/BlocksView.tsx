import { useMemo } from 'react'
import { CircleCheck, Lock, LockOpen } from 'lucide-react'
import { BLOCK_GROUPS } from '../../domain/catalog'
import { sumStats, targetsForGroup } from '../../domain/logic'
import type { BlockGroupKey } from '../../domain/types'
import { useActiveSession, useSeries } from '../../hooks/useDerived'
import { useMinute } from '../../hooks/useNow'
import { Page, PageHeader } from '../../layout/PageHeader'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { formatDuration, formatRelative } from '../../lib/time'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Card, CardHeader, SectionTitle } from '../../ui/Card'
import { Switch } from '../../ui/Switch'
import { TileStack } from '../../ui/TargetTile'
import { quickBlock, requestDisableCommitment } from '../actions'
import { ActiveBlockCard } from './ActiveBlockCard'
import { BlockComposer } from './BlockComposer'

export function BlocksView() {
  const session = useActiveSession()
  return (
    <Page>
      <PageHeader title="Bloqueos" subtitle="Cuando necesitas foco de verdad, quita las distracciones de en medio. Un clic y listo." />
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="p-5 sm:p-6 lg:col-span-7">
          {session ? (
            <>
              <CardHeader title="Bloqueo en curso" description="Mientras dure, lo que distrae se queda fuera." />
              <div className="mt-6">
                <ActiveBlockCard session={session} />
              </div>
            </>
          ) : (
            <>
              <CardHeader title="Nuevo bloqueo" description="Duración, qué apartar y, si quieres, en qué te vas a centrar." />
              <div className="mt-5">
                <BlockComposer variant="sheet" />
              </div>
            </>
          )}
        </Card>
        <div className="flex flex-col gap-4 lg:col-span-5 lg:gap-5">
          <GroupsCard disabled={Boolean(session)} />
          <CommitmentCard />
        </div>
      </div>
      <History />
    </Page>
  )
}

const QUICK: BlockGroupKey[] = ['social', 'entertainment', 'all']

function GroupsCard({ disabled }: { disabled: boolean }) {
  const targets = useApp((s) => s.targets)
  return (
    <Card className="p-5 sm:p-6">
      <CardHeader title="Grupos" description="Bloquea un grupo entero durante 45 min." />
      <ul className="mt-4 space-y-2">
        {QUICK.map((key) => {
          const def = BLOCK_GROUPS.find((g) => g.key === key)!
          const members = targetsForGroup(targets, key, [])
          return (
            <li key={key} className="flex items-center gap-3 rounded-[12px] bg-hover px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold text-fg">{def.label}</p>
                <div className="mt-1 flex items-center gap-2">
                  <TileStack targets={members} size={18} max={5} className="[&>span]:ring-card-2" />
                  <span className="truncate text-[12.5px] text-fg-3">{members.length} webs y apps</span>
                </div>
              </div>
              <Button size="sm" disabled={disabled || members.length === 0} onClick={() => quickBlock({ durationMin: 45, group: key })}>
                45 min
              </Button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function CommitmentCard() {
  const on = useApp((s) => s.prefs.commitmentMode)
  const cooldown = useApp((s) => s.prefs.cooldownSeconds)
  const setPrefs = useApp((s) => s.setPrefs)
  const toast = useUI((s) => s.toast)
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-[10px]', on ? 'bg-danger-soft text-danger-text' : 'bg-hover text-fg-2')}>
          <Lock size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-semibold">Modo compromiso</p>
            <Switch
              checked={on}
              label="Modo compromiso"
              onChange={(v) => {
                if (v) {
                  setPrefs({ commitmentMode: true })
                  toast({ tone: 'focus', title: 'Modo compromiso activado', body: 'Saltarte un bloqueo pedirá una pausa y una frase.' })
                } else requestDisableCommitment()
              }}
            />
          </div>
          <p className="mt-1 text-[13px] leading-snug text-fg-2">
            Para cancelar un bloqueo o desactivar una rutina tendrás que esperar {cooldown} s y escribir una frase. Ese momento suele bastar para
            pensártelo.
          </p>
        </div>
      </div>
    </Card>
  )
}

function History() {
  const sessions = useApp((s) => s.sessions)
  const minute = useMinute()
  const week = sumStats(useSeries(7))
  const groupLabel = (g: BlockGroupKey) => BLOCK_GROUPS.find((x) => x.key === g)?.label ?? 'Personalizado'
  const past = useMemo(() => sessions.filter((s) => s.status !== 'active').slice(0, 10), [sessions])

  return (
    <>
      <SectionTitle className="mt-9">Historial</SectionTitle>
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        <Card className="grid grid-cols-3 lg:col-span-12">
          {[
            { label: 'Foco esta semana', value: formatDuration(week.focusMin) },
            { label: 'Bloqueos completados', value: String(week.completedBlocks) },
            { label: 'Terminados antes', value: String(week.cancelledBlocks) },
          ].map((c, i) => (
            <div key={c.label} className={cn('px-4 py-4 sm:px-5', i > 0 && 'border-l border-line')}>
              <p className="text-[12.5px] text-fg-3">{c.label}</p>
              <p className="mt-1 text-[20px] font-semibold tracking-[-0.02em] sm:text-[24px]">{c.value}</p>
            </div>
          ))}
        </Card>
        <Card className="overflow-hidden lg:col-span-12">
          {past.length === 0 ? (
            <p className="px-6 py-10 text-center text-[14px] text-fg-2">Tus bloqueos terminados aparecerán aquí.</p>
          ) : (
            <ul className="divide-y divide-line">
              {past.map((s) => {
                const done = s.status === 'completed'
                const minutes = Math.round(((s.endedAt ?? s.endsAt) - s.startedAt) / 60_000)
                return (
                  <li key={s.id} className="flex items-center gap-3.5 px-4 py-3 sm:px-5">
                    <span
                      className={cn(
                        'grid h-8 w-8 shrink-0 place-items-center rounded-[9px]',
                        done ? 'bg-accent-soft text-accent-text' : 'bg-hover text-fg-3',
                      )}
                    >
                      {done ? <CircleCheck size={16} /> : <LockOpen size={15} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium text-fg">{s.label || 'Foco'}</p>
                      <p className="truncate text-[12.5px] text-fg-3">
                        {groupLabel(s.group)}, {done ? `${formatDuration(s.durationMin)} completos` : `terminado a los ${formatDuration(minutes)} de ${formatDuration(s.durationMin)}`}
                      </p>
                    </div>
                    <span className="shrink-0 text-right text-[12.5px] text-fg-3">{formatRelative(s.endedAt ?? s.startedAt, minute)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
