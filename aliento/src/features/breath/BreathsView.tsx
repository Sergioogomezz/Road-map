import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Play, Plus, Trash } from 'lucide-react'
import { CATEGORY_LABEL, CATEGORY_ORDER, MORE_IDEAS, PAUSE_OPTIONS, PHRASE_IDEAS, REMINDER_OPTIONS, SUGGESTED, type CatalogEntry } from '../../domain/catalog'
import type { BreathRule, DistractionTarget, TargetCategory } from '../../domain/types'
import { useTodayStats } from '../../hooks/useDerived'
import { Page, PageHeader } from '../../layout/PageHeader'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { looksLikeDomain } from '../../lib/duration'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Card, SectionTitle } from '../../ui/Card'
import { FieldLabel, Select, TextArea, TextInput } from '../../ui/Field'
import { Segmented } from '../../ui/Segmented'
import { Switch } from '../../ui/Switch'
import { TargetTile } from '../../ui/TargetTile'
import { previewBreath } from '../actions'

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
    <Page>
      <PageHeader
        title="Respiros"
        subtitle="Una pausa de unos segundos antes de entrar. No te prohíbe nada: te devuelve la decisión."
        actions={
          <label className="flex items-center gap-3 rounded-[10px] bg-card px-3.5 py-2 shadow-card">
            <span className="text-[13px] font-medium">{enabled ? 'Respiros activados' : 'Respiros en pausa'}</span>
            <Switch checked={enabled} onChange={(v) => setPrefs({ breathsEnabled: v })} label="Activar o pausar todos los respiros" />
          </label>
        }
      />

      <TodayStrip />

      <SectionTitle className="mt-9">Tus respiros</SectionTitle>
      <Card className={cn('overflow-hidden transition-opacity', !enabled && 'opacity-60')}>
        {rows.length === 0 ? (
          <p className="px-6 py-10 text-center text-[14px] text-fg-2">Aún no tienes respiros. Empieza por una sugerencia de abajo.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map(({ rule, target }) => (
              <RuleRow
                key={rule.id}
                rule={rule}
                target={target}
                open={expanded === rule.id}
                onToggle={() => setExpanded(expanded === rule.id ? null : rule.id)}
              />
            ))}
          </ul>
        )}
      </Card>
      {!enabled && <p className="mt-2 text-[13px] text-fg-3">Con los respiros en pausa, solo actúan los bloqueos y las rutinas.</p>}

      <SectionTitle className="mt-9">Añadir distracciones</SectionTitle>
      <AddTargets onAdded={(ruleId) => setExpanded(ruleId)} />
    </Page>
  )
}

function TodayStrip() {
  const today = useTodayStats()
  const attempts = today.returned + today.entered
  const cells = [
    { label: 'Respiros hoy', value: String(attempts) },
    { label: 'Volviste a lo tuyo', value: String(today.returned) },
    { label: 'Entraste igualmente', value: String(today.entered) },
    { label: 'Índice de intención', value: today.intention === null ? '—' : `${Math.round(today.intention * 100)} %` },
  ]
  return (
    <Card className="grid grid-cols-2 overflow-hidden sm:grid-cols-4">
      {cells.map((c, i) => (
        <div
          key={c.label}
          className={cn('px-5 py-4', i % 2 === 1 && 'border-l border-line', i >= 2 && 'border-t border-line sm:border-t-0', i === 2 && 'sm:border-l')}
        >
          <p className="text-[12.5px] text-fg-3">{c.label}</p>
          <p className="mt-1 text-[24px] font-semibold tracking-[-0.02em]">{c.value}</p>
        </div>
      ))}
    </Card>
  )
}

function RuleRow({ rule, target, open, onToggle }: { rule: BreathRule; target: DistractionTarget; open: boolean; onToggle: () => void }) {
  const updateRule = useApp((s) => s.updateRule)
  const updateTarget = useApp((s) => s.updateTarget)
  const removeRule = useApp((s) => s.removeRule)
  const askConfirm = useUI((s) => s.askConfirm)
  const panelId = `rule-${rule.id}`

  return (
    <li>
      <div className={cn('flex items-center gap-3 px-4 py-3 sm:px-5', !rule.enabled && 'opacity-60')}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <TargetTile target={target} size={34} showKind />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-[14px] font-semibold text-fg">{target.name}</span>
              <span className="shrink-0 rounded-full bg-accent-soft px-1.5 py-px text-[11.5px] font-medium tabular-nums text-accent-text">
                {rule.pauseSeconds} s
              </span>
            </span>
            <span className="block truncate text-[13px] text-fg-3">
              <span className="hidden md:inline">«{rule.phrase}»</span>
              <span className="md:hidden">{target.kind === 'app' ? 'App de macOS' : target.match[0]}</span>
            </span>
          </span>
          <ChevronDown size={16} className={cn('hidden shrink-0 text-fg-3 transition-transform duration-200 sm:block', open && 'rotate-180')} aria-hidden />
        </button>
        <Button size="sm" icon={Play} onClick={() => previewBreath(target.id)} className="hidden sm:inline-flex" title="Ver cómo se verá">
          Probar
        </Button>
        <Switch checked={rule.enabled} onChange={(v) => updateRule(rule.id, { enabled: v })} label={`Respiro para ${target.name}`} />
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
            <div className="grid gap-5 bg-bg-sunken/60 px-4 py-5 sm:px-5 md:grid-cols-2 md:pl-[66px]">
              <div>
                <FieldLabel>Duración de la pausa</FieldLabel>
                <Segmented
                  ariaLabel="Duración de la pausa"
                  value={rule.pauseSeconds}
                  onChange={(v) => updateRule(rule.id, { pauseSeconds: v })}
                  options={PAUSE_OPTIONS.map((p) => ({ value: p, label: `${p} s` }))}
                />
                <FieldLabel className="mt-5">Si decides entrar, vuelve a preguntarme</FieldLabel>
                <Segmented
                  ariaLabel="Frecuencia del recordatorio"
                  value={rule.reminderEveryMin ?? 0}
                  onChange={(v) => updateRule(rule.id, { reminderEveryMin: v === 0 ? null : v })}
                  options={REMINDER_OPTIONS.map((m) => ({ value: m ?? 0, label: m === null ? 'Al acabar' : `${m} min` }))}
                />
                <p className="mt-2 text-[12.5px] leading-snug text-fg-3">
                  {rule.reminderEveryMin
                    ? `Un respiro cada ${rule.reminderEveryMin} min mientras estés dentro, para cortar el scroll infinito.`
                    : 'Solo aparecerá otro respiro cuando se acabe el tiempo que te diste.'}
                </p>
                {!target.catalogId && (
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div>
                      <FieldLabel htmlFor={`name-${rule.id}`}>Nombre</FieldLabel>
                      <TextInput id={`name-${rule.id}`} value={target.name} onChange={(e) => updateTarget(target.id, { name: e.target.value })} />
                    </div>
                    <div>
                      <FieldLabel htmlFor={`cat-${rule.id}`}>Categoría</FieldLabel>
                      <Select
                        id={`cat-${rule.id}`}
                        value={target.category}
                        onChange={(e) => updateTarget(target.id, { category: e.target.value as TargetCategory })}
                      >
                        {CATEGORY_ORDER.map((c) => (
                          <option key={c} value={c}>
                            {CATEGORY_LABEL[c]}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <FieldLabel htmlFor={`phrase-${rule.id}`} hint={`${rule.phrase.length}/120`}>
                  Frase reflexiva
                </FieldLabel>
                <TextArea
                  id={`phrase-${rule.id}`}
                  rows={3}
                  maxLength={120}
                  value={rule.phrase}
                  onChange={(e) => updateRule(rule.id, { phrase: e.target.value })}
                />
                <p className="mt-2 text-[12.5px] text-fg-3">Ideas:</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {PHRASE_IDEAS.filter((p) => p !== rule.phrase)
                    .slice(0, 4)
                    .map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateRule(rule.id, { phrase: p })}
                        className="rounded-full bg-hover px-2.5 py-1 text-left text-[12px] text-fg-2 transition hover:bg-press hover:text-fg"
                      >
                        {p}
                      </button>
                    ))}
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                  <Button icon={Play} onClick={() => previewBreath(target.id)}>
                    Probar respiro
                  </Button>
                  <Button
                    variant="ghost"
                    icon={Trash}
                    onClick={() =>
                      askConfirm({
                        variant: 'simple',
                        title: `¿Quitar el respiro de ${target.name}?`,
                        body: 'Dejará de aparecer la pausa al entrar. Los bloqueos y rutinas que la incluyan siguen igual.',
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

  const hasRule = (entry: CatalogEntry) => {
    const t = targets.find((x) => x.catalogId === entry.id)
    return Boolean(t && rules.some((r) => r.targetId === t.id))
  }

  const add = (entry: CatalogEntry) => {
    const t = addFromCatalog(entry.id)
    const rule = useApp.getState().breathRules.find((r) => r.targetId === t.id)
    if (rule) onAdded(rule.id)
    toast({ tone: 'success', title: `Respiro añadido para ${t.name}`, body: `Pausa de ${entry.pauseSeconds} s antes de entrar.` })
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
      <p className="text-[13px] font-medium text-fg-2">Sugerencias</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SUGGESTED.map((e) => (
          <SuggestionButton key={e.id} entry={e} added={hasRule(e)} onAdd={() => add(e)} />
        ))}
      </div>
      <p className="mt-5 text-[13px] font-medium text-fg-2">Más ideas, también apps</p>
      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {MORE_IDEAS.map((e) => (
          <SuggestionButton key={e.id} entry={e} added={hasRule(e)} onAdd={() => add(e)} />
        ))}
      </div>
      <form
        className="mt-6 border-t border-line pt-5"
        onSubmit={(e) => {
          e.preventDefault()
          submitCustom()
        }}
      >
        <FieldLabel htmlFor="custom-target" hint={kind === 'web' ? 'Se añadirá como web' : kind === 'app' ? 'Se añadirá como app' : undefined}>
          Añade una web o una app propia
        </FieldLabel>
        <div className="flex gap-2">
          <TextInput
            id="custom-target"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Por ejemplo: linkedin.com o Slack"
            autoComplete="off"
            spellCheck={false}
            className="h-10"
          />
          <Button type="submit" variant="primary" size="lg" icon={Plus} disabled={!value.trim()}>
            Añadir
          </Button>
        </div>
      </form>
    </Card>
  )
}

function SuggestionButton({ entry, added, onAdd }: { entry: CatalogEntry; added: boolean; onAdd: () => void }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      disabled={added}
      className={cn(
        'tap flex h-12 items-center gap-2.5 rounded-[11px] px-2.5 text-left transition active:scale-[0.98]',
        added ? 'bg-hover opacity-70' : 'bg-hover hover:bg-press',
      )}
    >
      <TargetTile target={entry} size={28} showKind />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-fg">{entry.name}</span>
        <span className="block truncate text-[11.5px] text-fg-3">{entry.kind === 'app' ? 'App' : entry.match[0]}</span>
      </span>
      <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-full', added ? 'bg-accent text-accent-fg' : 'bg-card text-fg-2 shadow-button')}>
        {added ? <Check size={11} strokeWidth={3} /> : <Plus size={12} strokeWidth={2.5} />}
      </span>
    </button>
  )
}
