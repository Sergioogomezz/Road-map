import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

/** Contenedor de cada pantalla: centrado, con aire y hueco para la barra de pestañas. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'relative mx-auto w-full max-w-[1080px] pb-40 pl-[max(20px,env(safe-area-inset-left))] pr-[max(20px,env(safe-area-inset-right))] pt-2 sm:px-8',
        className,
      )}
    >
      {children}
    </div>
  )
}
