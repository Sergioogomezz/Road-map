import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Play, Plus, Trash } from 'lucide-react'
import { BREATH_SUGGESTIONS, CATALOG, PAUSE_OPTIONS, PHRASE_IDEAS, REMINDER_OPTIONS } from '../../domain/catalog'
import type { BreathRule, DistractionTarget } from '../../domain/types'
import { useTodayStats } from '../../hooks/useDerived'
import { Screen } from '../../layout/Screen'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { looksLikeDomain } from '../../lib/duration'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Card, SectionTitle, StatLabel } from '../../ui/Card'
import { Segmented } from '../../ui/Segmented'
import { Switch } from '../../ui/Switch'
import { TargetTile } from '../../ui/TargetTile'
import { previewBreath } from '../actions'

const MORE_IDEAS = ['linkedin', 'netflix', 'facebook', 'steam', 'discord', 'telegram', 'amazon', 'primevideo']

/** Respiros por app: pausa de 5, 10 o 15 s, frase propia y recordatorio si decides entrar. */
export function BreathsView() {
  const enabled = useApp((s) => s.prefs.breathsEnabled)
  const setPrefs = useApp((s) => s.setPrefs)
  const rules = useApp((s) => s.breathRules)
  const targets = useApp((s) => s.targets)
  const [expanded, setExpanded] = useState<string | null>(null)

  const rows = useMemo(
    () =>
      rules
        .map((rule) => ({ rule, target: targets.find((t) => t.id === rule.targetId) }))
        .filter((r): r is { rule: BreathRule; target: DistractionTarget } => Boolean(r.target))
        .sort((a, b) => Number(b.rule.enabled) - Number(a.rule.enabled) || a.rule.createdAt - b.rule.createdAt),
    [rules, targets],
  )

  return (
    <Screen className="max-w-[860px]">
      <Card className="flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-[19px] font-bold">{enabled ? 'Respiros activados' : 'Respiros en pausa'}</p>
          <p className="text-[15px] text-fg-2">Una pausa antes de entrar. No te prohíbe nada: te devuelve la decisión.</p>
        </div>
        <Switch checked={enabled} onChange={(v) => setPrefs({ breathsEnabled: v })} label="Activar o pausar todos los respiros" />
      </Card>

      <TodayStrip />

      <SectionTitle className="mt-10">Tus respiros</SectionTitle>
      <Card className={cn('overflow-hidden p-2 transition-opacity', !enabled && 'opacity-60')}>
        {rows.length === 0 ? (
          <p className="px-6 py-10 text-center text-[16px] text-fg-2">Aún no tienes respiros. Empieza por una sugerencia de abajo.</p>
        ) : (
          <ul>
            {rows.map(({ rule, target }) => (
              <RuleRow key={rule.id} rule={rule} target={target} open={expanded === rule.id} onToggle={() => setExpanded(expanded === rule.id ? null : rule.id)} />
            ))}
          </ul>
        )}
      </Card>

      <SectionTitle className="mt-10">Añadir</SectionTitle>
      <AddTargets onAdded={(ruleId) => setExpanded(ruleId)} />
    </Screen>
  )
}

function TodayStrip() {
  const today = useTodayStats()
  const cells = [
    { label: 'Respiros hoy', value: String(today.returned + today.entered) },
    { label: 'Volviste', value: String(today.returned) },
    { label: 'Entraste', value: String(today.entered) },
    { label: 'Intención', value: today.intention === null ? '—' : `${Math.round(today.intention * 100)}%` },
  ]
  return (
    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
      {cells.map((c) => (
        <Card key={c.label} className="p-5">
          <StatLabel className="text-[15px]">{c.label}</StatLabel>
          <p className="mt-1 text-[30px] font-bold leading-none">{c.value}</p>
        </Card>
      ))}
    </div>
  )
}

function RuleRow({ rule, target, open, onToggle }: { rule: BreathRule; target: DistractionTarget; open: boolean; onToggle: () => void }) {
  const updateRule = useApp((s) => s.updateRule)
  const removeRule = useApp((s) => s.removeRule)
  const askConfirm = useUI((s) => s.askConfirm)
  const panelId = `rule-${rule.id}`
  return (
    <li className="rounded-[20px] transition-colors">
      <div className={cn('flex items-center gap-3 px-3 py-3', !rule.enabled && 'opacity-60')}>
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} className="flex min-w-0 flex-1 items-center gap-3.5 text-left">
          <TargetTile target={target} size={46} showKind />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-[18px] font-semibold">{target.name}</span>
              <span className="shrink-0 rounded-full bg-good-soft px-2 py-0.5 text-[12px] font-bold tabular-nums text-good">{rule.pauseSeconds} s</span>
            </span>
            <span className="block truncate text-[14px] text-fg-2">«{rule.phrase}»</span>
          </span>
          <ChevronDown size={18} className={cn('shrink-0 text-fg-3 transition-transform duration-200', open && 'rotate-180')} aria-hidden />
        </button>
        <Switch checked={rule.enabled} onChange={(v) => updateRule(rule.id, { enabled: v })} label={`Respiro para ${target.name}`} size="sm" />
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="mx-2 mb-3 space-y-5 rounded-[20px] bg-field/60 p-4 sm:p-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="mb-2 text-[15px] font-semibold">Duración de la pausa</p>
                  <Segmented
                    ariaLabel="Duración de la pausa"
                    size="sm"
                    value={rule.pauseSeconds}
                    onChange={(v) => updateRule(rule.id, { pauseSeconds: v })}
                    options={PAUSE_OPTIONS.map((p) => ({ value: p, label: `${p} s` }))}
                  />
                </div>
                <div>
                  <p className="mb-2 text-[15px] font-semibold">Si entras, vuelve a preguntarme</p>
                  <Segmented
                    ariaLabel="Frecuencia del recordatorio"
                    size="sm"
                    value={rule.reminderEveryMin ?? 0}
                    onChange={(v) => updateRule(rule.id, { reminderEveryMin: v === 0 ? null : v })}
                    options={REMINDER_OPTIONS.map((m) => ({ value: m ?? 0, label: m === null ? 'Al acabar' : `${m}′` }))}
                  />
                </div>
              </div>
              <div>
                <label htmlFor={`phrase-${rule.id}`} className="mb-2 block text-[15px] font-semibold">
                  Frase reflexiva
                </label>
                <textarea
                  id={`phrase-${rule.id}`}
                  rows={2}
                  maxLength={120}
                  value={rule.phrase}
                  onChange={(e) => updateRule(rule.id, { phrase: e.target.value })}
                  className="field"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PHRASE_IDEAS.filter((p) => p !== rule.phrase)
                    .slice(0, 3)
                    .map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateRule(rule.id, { phrase: p })}
                        className="rounded-full bg-field px-3 py-1.5 text-left text-[13px] text-fg-2 transition hover:bg-field-2 hover:text-fg"
                      >
                        {p}
                      </button>
                    ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button variant="cta" icon={Play} onClick={() => previewBreath(target.id)}>
                  Probar respiro
                </Button>
                <Button
                  variant="ghost"
                  icon={Trash}
                  onClick={() =>
                    askConfirm({
                      variant: 'simple',
                      title: `¿Quitar el respiro de ${target.name}?`,
                      body: 'Dejará de aparecer la pausa al entrar. Las rutinas que la incluyan siguen igual.',
                      confirmLabel: 'Quitar respiro',
                      cancelLabel: 'Cancelar',
                      onConfirm: () => removeRule(rule.id),
                    })
                  }
                >
                  Quitar
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  )
}

function AddTargets({ onAdded }: { onAdded: (ruleId: string) => void }) {
  const targets = useApp((s) => s.targets)
  const rules = useApp((s) => s.breathRules)
  const addFromCatalog = useApp((s) => s.addTargetFromCatalog)
  const addCustom = useApp((s) => s.addCustomTarget)
  const toast = useUI((s) => s.toast)
  const [value, setValue] = useState('')

  const hasRule = (catalogId: string) => {
    const t = targets.find((x) => x.catalogId === catalogId)
    return Boolean(t && rules.some((r) => r.targetId === t.id))
  }

  const add = (catalogId: string) => {
    const t = addFromCatalog(catalogId)
    const rule = useApp.getState().breathRules.find((r) => r.targetId === t.id)
    if (rule) onAdded(rule.id)
    toast({ tone: 'success', title: `Respiro añadido para ${t.name}` })
  }

  const submitCustom = () => {
    const t = addCustom(value)
    if (!t) return
    const rule = useApp.getState().breathRules.find((r) => r.targetId === t.id)
    if (rule) onAdded(rule.id)
    toast({ tone: 'success', title: `Respiro añadido para ${t.name}`, body: t.kind === 'app' ? 'App de macOS.' : t.match[0] })
    setValue('')
  }

  const kind = value.trim() ? (looksLikeDomain(value) ? 'web' : 'app') : null

  return (
    <Card className="p-5 sm:p-6">
      <p className="text-[17px] font-semibold">Sugeridas</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[...BREATH_SUGGESTIONS, ...MORE_IDEAS].map((id) => (
          <Suggestion key={id} catalogId={id} added={hasRule(id)} onAdd={() => add(id)} />
        ))}
      </div>
      <form
        className="mt-6 border-t border-line pt-5"
        onSubmit={(e) => {
          e.preventDefault()
          submitCustom()
        }}
      >
        <label htmlFor="custom-target" className="flex items-baseline justify-between text-[17px] font-semibold">
          Una web o app propia
          {kind && <span className="text-[13px] font-normal text-fg-3">Se añadirá como {kind === 'web' ? 'web' : 'app'}</span>}
        </label>
        <div className="mt-3 flex gap-2">
          <input
            id="custom-target"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="linkedin.com o Slack"
            autoComplete="off"
            spellCheck={false}
            className="field"
          />
          <Button type="submit" variant="cta" size="lg" icon={Plus} disabled={!value.trim()}>
            Añadir
          </Button>
        </div>
      </form>
    </Card>
  )
}

function Suggestion({ catalogId, added, onAdd }: { catalogId: string; added: boolean; onAdd: () => void }) {
  const entry = CATALOG.find((c) => c.id === catalogId)
  if (!entry) return null
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={added}
      className={cn('tap flex h-14 items-center gap-3 rounded-[18px] bg-field px-3 text-left transition active:scale-[0.98]', added ? 'opacity-60' : 'hover:bg-field-2')}
    >
      <TargetTile target={entry} size={34} />
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{entry.name}</span>
      <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full', added ? 'bg-good text-[#0b0b0c]' : 'bg-fg text-bg')}>
        {added ? <Check size={13} strokeWidth={3.2} /> : <Plus size={13} strokeWidth={3} />}
      </span>
    </button>
  )
}
