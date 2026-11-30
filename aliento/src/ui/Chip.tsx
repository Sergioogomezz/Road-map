import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../lib/cn'

interface ChipProps extends Omit<ComponentProps<'button'>, 'children'> {
  selected?: boolean
  children: ReactNode
  leading?: ReactNode
}

/** Opción en forma de píldora: blanca cuando está elegida. */
export function Chip({ selected, children, leading, className, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'tap inline-flex h-10 select-none items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold transition-[background-color,color] duration-150 active:scale-[0.98]',
        selected ? 'bg-fg text-bg' : 'bg-field text-fg-2 hover:bg-field-2 hover:text-fg',
        className,
      )}
      {...rest}
    >
      {leading}
      {children}
    </button>
  )
}
