import { cn } from '../lib/cn'

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  size?: 'sm' | 'md'
  disabled?: boolean
  className?: string
}

/** Interruptor de macOS. El texto visible va fuera; `label` es el nombre accesible. */
export function Switch({ checked, onChange, label, size = 'md', disabled, className }: SwitchProps) {
  const d = size === 'sm' ? { w: 32, h: 19, k: 15 } : { w: 38, h: 22, k: 18 }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onChange(!checked)
      }}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-45',
        checked ? 'bg-accent' : 'bg-line-strong',
        className,
      )}
      style={{ width: d.w, height: d.h }}
    >
      <span
        aria-hidden
        className="block rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.28),0_0_0_0.5px_rgb(0_0_0/0.06)] transition-transform duration-200 ease-[cubic-bezier(0.3,1.3,0.5,1)]"
        style={{ width: d.k, height: d.k, transform: `translateX(${checked ? d.w - d.k - 2 : 2}px)` }}
      />
    </button>
  )
}
