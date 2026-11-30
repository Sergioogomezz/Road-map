import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../lib/cn'

interface ChipProps extends Omit<ComponentProps<'button'>, 'children'> {
  selected?: boolean
  children: ReactNode
  leading?: ReactNode
}

/** Opción conmutable en forma de píldora. */
export function Chip({ selected, children, leading, className, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'tap inline-flex h-8 select-none items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150 active:scale-[0.98]',
        selected
          ? 'bg-accent-soft text-accent-text shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--accent)_45%,transparent)]'
          : 'bg-hover text-fg-2 hover:bg-press hover:text-fg',
        className,
      )}
      {...rest}
    >
      {leading}
      {children}
    </button>
  )
}
