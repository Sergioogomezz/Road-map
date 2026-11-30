import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-[5px] bg-hover px-1 font-sans text-[11.5px] font-medium text-fg-3 shadow-[inset_0_0_0_1px_var(--line)]',
        className,
      )}
    >
      {children}
    </kbd>
  )
}
