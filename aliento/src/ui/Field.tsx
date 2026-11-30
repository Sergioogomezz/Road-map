import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../lib/cn'

export function TextInput({ className, ...rest }: ComponentProps<'input'>) {
  return <input className={cn('field', className)} {...rest} />
}

export function TextArea({ className, ...rest }: ComponentProps<'textarea'>) {
  return <textarea className={cn('field', className)} {...rest} />
}

export function Select({ className, children, ...rest }: ComponentProps<'select'>) {
  return (
    <select className={cn('field', className)} {...rest}>
      {children}
    </select>
  )
}

export function FieldLabel({ children, htmlFor, hint, className }: { children: ReactNode; htmlFor?: string; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-1.5 flex items-baseline justify-between gap-3', className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-fg">
        {children}
      </label>
      {hint && <span className="text-[12px] text-fg-3">{hint}</span>}
    </div>
  )
}
