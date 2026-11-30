import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-6 min-w-6 items-center justify-center rounded-[7px] bg-field px-1.5 font-sans text-[12px] font-semibold text-fg-2',
        className,
      )}
    >
      {children}
    </kbd>
  )
}
