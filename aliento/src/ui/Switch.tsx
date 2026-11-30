import { cn } from '../lib/cn'

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  size?: 'sm' | 'md'
  disabled?: boolean
  className?: string
}

/** Interruptor estilo iOS: verde cuando está activo. */
export function Switch({ checked, onChange, label, size = 'md', disabled, className }: SwitchProps) {
  const d = size === 'sm' ? { w: 42, h: 26, k: 22 } : { w: 52, h: 32, k: 28 }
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
      className={cn('relative inline-flex shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-45', className)}
      style={{ width: d.w, height: d.h, background: checked ? 'var(--good)' : 'var(--toggle-off)' }}
    >
      <span
        aria-hidden
        className="block rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.2),0_1px_1px_rgb(0_0_0/0.12)] transition-transform duration-200 ease-[cubic-bezier(0.3,1.3,0.5,1)]"
        style={{ width: d.k, height: d.k, transform: `translateX(${checked ? d.w - d.k - 2 : 2}px)` }}
      />
    </button>
  )
}
