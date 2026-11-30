import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../lib/cn'

export function Card({ className, children, ...rest }: ComponentProps<'section'>) {
  return (
    <section className={cn('rounded-[14px] bg-card shadow-card', className)} {...rest}>
      {children}
    </section>
  )
}

interface CardHeaderProps {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  className?: string
  id?: string
}

export function CardHeader({ title, description, actions, className, id }: CardHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-x-4 gap-y-2', className)}>
      <div className="min-w-0">
        <h2 id={id} className="text-[15px] font-semibold tracking-[-0.01em] text-fg">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-[13px] text-fg-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Título de grupo dentro de una vista, como los de las listas de Ajustes de macOS. */
export function SectionTitle({ children, actions, className }: { children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3', className)}>
      <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-fg">{children}</h2>
      {actions}
    </div>
  )
}
