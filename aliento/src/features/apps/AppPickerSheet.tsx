import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronLeft, ChevronRight, Globe, Layers, Minus, Plus, Search } from 'lucide-react'
import { CATEGORIES } from '../../domain/catalog'
import type { ID, TargetCategory } from '../../domain/types'
import { useApp } from '../../store/app'
import { looksLikeDomain, normalizeDomain, normalizeText } from '../../lib/duration'
import { cn } from '../../lib/cn'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { TargetTile } from '../../ui/TargetTile'

interface AppPickerSheetProps {
  open: boolean
  initial: ID[]
  onClose: () => void
  onSave: (ids: ID[]) => void
}

type Mark = 'none' | 'some' | 'all'

/** «Elige apps, categorías o sitios web»: categorías, detalle por categoría y búsqueda. */
export function AppPickerSheet({ open, initial, onClose, onSave }: AppPickerSheetProps) {
  return (
    <Modal open={open} onClose={onClose} label="Elegir apps, categorías o sitios web" width={560} z={80}>
      {open && <PickerBody initial={initial} onClose={onClose} onSave={onSave} />}
    </Modal>
  )
}

function PickerBody({ initial, onClose, onSave }: Omit<AppPickerSheetProps, 'open'>) {
  const targets = useApp((s) => s.targets)
  const addCustom = useApp((s) => s.addCustomTarget)
  const [selected, setSelected] = useState<Set<ID>>(() => new Set(initial))
  const [category, setCategory] = useState<TargetCategory | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => setQuery(''), [category])

  const byCategory = useMemo(() => {
    const map = new Map<TargetCategory, typeof targets>()
    for (const c of CATEGORIES) map.set(c.key, targets.filter((t) => t.category === c.key))
    return map
  }, [targets])

  const markOf = (ids: ID[]): Mark => {
    if (ids.length === 0) return 'none'
    const n = ids.filter((id) => selected.has(id)).length
    return n === 0 ? 'none' : n === ids.length ? 'all' : 'some'
  }

  const toggleMany = (ids: ID[]) => {
    const next = new Set(selected)
    const all = ids.every((id) => next.has(id))
    for (const id of ids) {
      if (all) next.delete(id)
      else next.add(id)
    }
    setSelected(next)
  }

  const results = useMemo(() => {
    const q = normalizeText(query)
    if (!q) return null
    return targets.filter((t) => normalizeText(t.name).includes(q) || t.match.some((m) => m.toLowerCase().includes(q)))
  }, [query, targets])

  const domain = query.trim() && looksLikeDomain(query) ? normalizeDomain(query) : null
  const count = selected.size
  const current = category ? CATEGORIES.find((c) => c.key === category)! : null

  return (
    <div className="flex max-h-[calc(100dvh-60px)] flex-col">
      <div className="px-5 pb-3 pt-5 sm:px-6">
        {current ? (
          <button type="button" onClick={() => setCategory(null)} className="-ml-2 flex items-center gap-1 rounded-full py-1 pr-3 text-fg hover:bg-hover">
            <ChevronLeft size={26} strokeWidth={2.2} />
            <span className="text-[20px] font-bold">
              {current.emoji} {current.label}
            </span>
          </button>
        ) : (
          <h2 className="text-[20px] font-semibold text-fg-2">Elige apps, categorías o sitios web</h2>
        )}
      </div>

      <div className="scroll-area min-h-0 flex-1 overflow-y-auto px-4 sm:px-5">
        <div className="surface overflow-hidden rounded-[24px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.ul
              key={results ? 'search' : (category ?? 'root')}
              initial={{ opacity: 0, x: category ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              {results ? (
                <>
                  {results.map((t) => (
                    <PickerRow
                      key={t.id}
                      mark={selected.has(t.id) ? 'all' : 'none'}
                      onToggle={() => toggleMany([t.id])}
                      icon={<TargetTile target={t} size={34} showKind />}
                      label={t.name}
                      hint={t.kind === 'web' ? t.match[0] : 'App'}
                    />
                  ))}
                  {domain && !results.some((t) => t.match.includes(domain)) && (
                    <PickerRow
                      mark="none"
                      onToggle={() => {
                        const t = addCustom(domain)
                        if (t) {
                          setSelected(new Set([...selected, t.id]))
                          setQuery('')
                        }
                      }}
                      icon={
                        <span className="grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-field text-fg-2">
                          <Globe size={18} />
                        </span>
                      }
                      label={`Añadir sitio web «${domain}»`}
                      action={<Plus size={20} className="text-fg-3" />}
                    />
                  )}
                  {results.length === 0 && !domain && <li className="px-5 py-8 text-center text-[15px] text-fg-2">Nada con «{query}». Escribe un dominio para añadir una web.</li>}
                </>
              ) : current ? (
                (byCategory.get(current.key) ?? []).map((t) => (
                  <PickerRow
                    key={t.id}
                    mark={selected.has(t.id) ? 'all' : 'none'}
                    onToggle={() => toggleMany([t.id])}
                    icon={<TargetTile target={t} size={34} showKind />}
                    label={t.name}
                    hint={t.kind === 'web' ? t.match[0] : 'App'}
                  />
                ))
              ) : (
                <>
                  <PickerRow
                    mark={markOf(targets.map((t) => t.id))}
                    onToggle={() => toggleMany(targets.map((t) => t.id))}
                    icon={<Layers size={26} className="text-[#e8a33d]" />}
                    label="Todas (apps y categorías)"
                  />
                  {CATEGORIES.map((c) => {
                    const ids = (byCategory.get(c.key) ?? []).map((t) => t.id)
                    if (ids.length === 0) return null
                    const n = ids.filter((id) => selected.has(id)).length
                    return (
                      <PickerRow
                        key={c.key}
                        mark={markOf(ids)}
                        onToggle={() => toggleMany(ids)}
                        onOpen={() => setCategory(c.key)}
                        icon={<span className="text-[26px] leading-none">{c.emoji}</span>}
                        label={c.label}
                        hint={n > 0 ? `${n} de ${ids.length}` : undefined}
                      />
                    )
                  })}
                </>
              )}
            </motion.ul>
          </AnimatePresence>
        </div>
      </div>

      <div className="px-4 pb-5 pt-3 sm:px-5">
        <label className="glass-bar flex h-14 items-center gap-3 rounded-full px-5">
          <Search size={22} className="shrink-0 text-fg-2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar o escribir una web"
            aria-label="Buscar apps o escribir una web"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-[17px] text-fg outline-none placeholder:text-fg-3"
          />
        </label>
        <Button variant="cta" size="xl" className="mt-3 w-full" disabled={count === 0} onClick={() => onSave([...selected])}>
          {count === 0 ? 'Selecciona al menos una app' : `Guardar (${count})`}
        </Button>
        <button type="button" onClick={onClose} className="tap mt-2 w-full rounded-full py-3 text-[17px] font-semibold text-fg hover:bg-hover">
          Cancelar
        </button>
      </div>
    </div>
  )
}

interface PickerRowProps {
  mark: Mark
  onToggle: () => void
  onOpen?: () => void
  icon: React.ReactNode
  label: string
  hint?: string
  action?: React.ReactNode
}

function PickerRow({ mark, onToggle, onOpen, icon, label, hint, action }: PickerRowProps) {
  return (
    <li className="flex items-center border-b border-line last:border-b-0">
      <button
        type="button"
        role="checkbox"
        aria-checked={mark === 'all' ? true : mark === 'some' ? 'mixed' : false}
        aria-label={label}
        onClick={onToggle}
        className="tap grid h-[60px] w-[60px] shrink-0 place-items-center"
      >
        <span
          className={cn(
            'grid h-7 w-7 place-items-center rounded-full transition',
            mark === 'none' ? 'shadow-[inset_0_0_0_2px_var(--fg-3)]' : 'bg-good text-[#0b0b0c]',
          )}
        >
          {mark === 'all' && <Check size={16} strokeWidth={3.2} />}
          {mark === 'some' && <Minus size={16} strokeWidth={3.2} />}
        </span>
      </button>
      <button
        type="button"
        onClick={onOpen ?? onToggle}
        className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3.5 py-2 pr-4 text-left"
      >
        <span className="grid w-9 shrink-0 place-items-center">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[18px] text-fg">{label}</span>
          {hint && <span className="block truncate text-[13px] text-fg-3">{hint}</span>}
        </span>
        {action ?? (onOpen && <ChevronRight size={22} className="shrink-0 text-fg-3" />)}
      </button>
    </li>
  )
}
