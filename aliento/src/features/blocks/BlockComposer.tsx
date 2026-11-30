import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Lock, Play } from 'lucide-react'
import { BLOCK_GROUPS, DURATION_PRESETS } from '../../domain/catalog'
import { targetsForGroup } from '../../domain/logic'
import type { BlockGroupKey, ID } from '../../domain/types'
import { useMinute } from '../../hooks/useNow'
import { useApp } from '../../store/app'
import { formatClock, formatDuration, MINUTE } from '../../lib/time'
import { cn } from '../../lib/cn'
import { MOD } from '../../lib/platform'
import { Button } from '../../ui/Button'
import { Chip } from '../../ui/Chip'
import { TextInput } from '../../ui/Field'
import { TileStack } from '../../ui/TargetTile'
import { quickBlock } from '../actions'
import { TargetPicker } from './TargetPicker'

interface BlockComposerProps {
  variant?: 'card' | 'sheet'
  onStarted?: () => void
}

/** Creador de bloqueos: duración, qué apartar y, si quieres, en qué te vas a centrar. */
export function BlockComposer({ variant = 'card', onStarted }: BlockComposerProps) {
  const targets = useApp((s) => s.targets)
  const last = useApp((s) => s.prefs.lastBlock)
  const commitment = useApp((s) => s.prefs.commitmentMode)
  const minute = useMinute()

  const isPreset = (DURATION_PRESETS as readonly number[]).includes(last.durationMin)
  const [duration, setDuration] = useState(last.durationMin)
  const [custom, setCustom] = useState(!isPreset)
  const [group, setGroup] = useState<BlockGroupKey>(last.group)
  const [customIds, setCustomIds] = useState<ID[]>(last.customTargetIds.length ? last.customTargetIds : [])
  const [label, setLabel] = useState('')

  const selected = useMemo(() => targetsForGroup(targets, group, customIds), [targets, group, customIds])
  const endsAt = Math.max(Date.now(), minute) + duration * MINUTE

  const start = () => {
    const s = quickBlock({ durationMin: duration, group, customIds, label })
    if (s) {
      setLabel('')
      onStarted?.()
    }
  }

  const names = selected.slice(0, 3).map((t) => t.name)
  const summary =
    selected.length === 0
      ? 'Elige al menos una web o app.'
      : `${names.join(', ')}${selected.length > 3 ? ` y ${selected.length - 3} más` : ''}`

  return (
    <div
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault()
          start()
        }
      }}
    >
      <p className="text-[13px] font-medium text-fg-2">¿Cuánto tiempo quieres para ti?</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {DURATION_PRESETS.map((m) => (
          <Chip
            key={m}
            selected={!custom && duration === m}
            onClick={() => {
              setCustom(false)
              setDuration(m)
            }}
          >
            {formatDuration(m)}
          </Chip>
        ))}
        <Chip selected={custom} onClick={() => setCustom(true)}>
          Personalizado
        </Chip>
      </div>
      <AnimatePresence initial={false}>
        {custom && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="flex items-center gap-4 pt-3">
              <input
                type="range"
                className="range flex-1"
                min={5}
                max={240}
                step={5}
                value={duration}
                aria-label="Duración del bloqueo en minutos"
                onChange={(e) => setDuration(Number(e.target.value))}
                style={{ ['--fill' as string]: `${((duration - 5) / 235) * 100}%` }}
              />
              <span className="w-[84px] shrink-0 text-right text-[15px] font-semibold tabular-nums">{formatDuration(duration)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-5 text-[13px] font-medium text-fg-2">¿Qué quieres apartar?</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {BLOCK_GROUPS.map((g) => (
          <Chip key={g.key} selected={group === g.key} onClick={() => setGroup(g.key)} title={g.description}>
            {g.label}
          </Chip>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {group === 'custom' && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="overflow-hidden"
          >
            <div className="pt-3">
              <TargetPicker targets={targets} selected={customIds} onChange={setCustomIds} compact={variant === 'card'} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-3 flex min-h-[26px] items-center gap-2.5">
        {selected.length > 0 && <TileStack targets={selected} size={22} max={5} />}
        <p className={cn('min-w-0 truncate text-[13px]', selected.length ? 'text-fg-2' : 'text-danger-text')}>{summary}</p>
      </div>

      <div className={cn('mt-4', variant === 'card' ? '' : 'mt-5')}>
        <label htmlFor={`focus-label-${variant}`} className="text-[13px] font-medium text-fg-2">
          ¿En qué te vas a centrar? <span className="font-normal text-fg-3">(opcional)</span>
        </label>
        <TextInput
          id={`focus-label-${variant}`}
          className="mt-2"
          value={label}
          maxLength={60}
          placeholder="Por ejemplo: terminar el informe"
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey) {
              e.preventDefault()
              start()
            }
          }}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-[13px] text-fg-2">
          {selected.length > 0 ? (
            <>
              {selected.length === 1 ? '1 web o app' : `${selected.length} webs y apps`} en pausa hasta las{' '}
              <span className="font-semibold tabular-nums text-fg">{formatClock(endsAt)}</span>.
            </>
          ) : (
            'Nada que bloquear todavía.'
          )}
          {commitment && (
            <span className="mt-1 flex items-center gap-1.5 text-[12.5px] text-fg-3">
              <Lock size={12} /> Modo compromiso: salir antes pedirá una pausa y una frase.
            </span>
          )}
        </p>
        <Button
          variant="primary"
          size="lg"
          icon={Play}
          onClick={start}
          disabled={selected.length === 0}
          title={`Empezar (${MOD}↩)`}
          className="w-full sm:w-auto"
        >
          Empezar bloqueo
        </Button>
      </div>
    </div>
  )
}
