import { Check } from 'lucide-react'
import { CATEGORY_LABEL, CATEGORY_ORDER } from '../../domain/catalog'
import type { DistractionTarget, ID } from '../../domain/types'
import { cn } from '../../lib/cn'
import { TargetTile } from '../../ui/TargetTile'

interface TargetPickerProps {
  targets: DistractionTarget[]
  selected: ID[]
  onChange: (ids: ID[]) => void
  compact?: boolean
}

/** Selección una a una de webs y apps, agrupadas por categoría. */
export function TargetPicker({ targets, selected, onChange, compact }: TargetPickerProps) {
  const toggle = (id: ID) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id])
  const groups = CATEGORY_ORDER.map((cat) => ({ cat, items: targets.filter((t) => t.category === cat) })).filter((g) => g.items.length)
  return (
    <div className="space-y-3">
      {groups.map(({ cat, items }) => {
        const all = items.every((t) => selected.includes(t.id))
        return (
          <div key={cat}>
            <div className="mb-1.5 flex items-center justify-between">
              <p className="text-[12px] font-semibold text-fg-3">{CATEGORY_LABEL[cat]}</p>
              <button
                type="button"
                onClick={() =>
                  onChange(all ? selected.filter((id) => !items.some((t) => t.id === id)) : [...new Set([...selected, ...items.map((t) => t.id)])])
                }
                className="text-[12px] font-medium text-accent-text hover:underline"
              >
                {all ? 'Quitar todas' : 'Todas'}
              </button>
            </div>
            <div className={cn('grid gap-1.5', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3')}>
              {items.map((t) => {
                const on = selected.includes(t.id)
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(t.id)}
                    className={cn(
                      'tap flex h-10 items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[13px] font-medium transition-[background-color,box-shadow]',
                      on
                        ? 'bg-accent-soft text-fg shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--accent)_50%,transparent)]'
                        : 'bg-hover text-fg-2 hover:bg-press',
                    )}
                  >
                    <TargetTile target={t} size={22} />
                    <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    <span
                      className={cn(
                        'grid h-4 w-4 shrink-0 place-items-center rounded-full transition',
                        on ? 'bg-accent text-accent-fg' : 'shadow-[inset_0_0_0_1.5px_var(--line-strong)]',
                      )}
                    >
                      {on && <Check size={10} strokeWidth={3.5} />}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
