import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../lib/cn'

export function Card({ className, children, ...rest }: ComponentProps<'section'>) {
  return (
    <section className={cn('surface rounded-[26px]', className)} {...rest}>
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
        <h2 id={id} className="text-[17px] font-semibold text-fg">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-[14px] text-fg-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Título de sección grande, como «Rutinas activas» o «Retos». */
export function SectionTitle({ children, actions, className }: { children: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-3', className)}>
      <h2 className="text-[26px] font-bold leading-tight tracking-[-0.01em] text-fg">{children}</h2>
      {actions}
    </div>
  )
}

/** Etiqueta gris de una tarjeta de cifra («Tiempo total»). */
export function StatLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-[17px] leading-tight text-fg-2', className)}>{children}</p>
}
