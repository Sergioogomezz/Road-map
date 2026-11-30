import type { ComponentProps, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../lib/cn'

export type ButtonVariant = 'cta' | 'primary' | 'secondary' | 'ghost' | 'danger' | 'link'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

const VARIANT: Record<ButtonVariant, string> = {
  cta: 'cta font-semibold shadow-[0_10px_30px_-14px_rgb(0_0_0/0.6)] hover:brightness-[1.03] active:brightness-95',
  primary: 'cta font-semibold hover:brightness-[1.03] active:brightness-95',
  secondary: 'bg-field text-fg hover:bg-field-2 active:bg-field-2',
  ghost: 'text-fg-2 hover:bg-hover hover:text-fg active:bg-press',
  danger: 'bg-bad-soft text-bad-text hover:brightness-110 active:brightness-95',
  link: 'text-accent-text hover:underline underline-offset-4',
}

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-[14px] gap-1.5',
  lg: 'h-12 px-6 text-[16px] gap-2',
  xl: 'h-14 px-8 text-[17px] gap-2',
}

const LINK_SIZE: Record<ButtonSize, string> = {
  sm: 'text-[13px] gap-1',
  md: 'text-[14px] gap-1.5',
  lg: 'text-[16px] gap-1.5',
  xl: 'text-[17px] gap-2',
}

export const ICON_SIZE: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18, xl: 20 }

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: LucideIcon
  iconRight?: LucideIcon
  children?: ReactNode
}

const BASE =
  'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-full font-medium transition-[background-color,filter,transform,box-shadow,color] duration-150 active:scale-[0.98] disabled:pointer-events-none'

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isCta = variant === 'cta' || variant === 'primary'
  return (
    <button
      type={type}
      className={cn(
        BASE,
        variant === 'link' ? LINK_SIZE[size] : cn('tap', SIZE[size]),
        VARIANT[variant],
        !isCta && 'disabled:opacity-45',
        className,
      )}
      {...rest}
    >
      {Icon && <Icon size={ICON_SIZE[size]} strokeWidth={2.2} aria-hidden />}
      {children}
      {IconRight && <IconRight size={ICON_SIZE[size]} strokeWidth={2.2} aria-hidden />}
    </button>
  )
}

interface IconButtonProps extends Omit<ButtonProps, 'children' | 'iconRight' | 'icon'> {
  icon: LucideIcon
  label: string
}

const ICON_DIMS: Record<ButtonSize, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-14 w-14',
}

export function IconButton({ icon: Icon, label, size = 'md', variant = 'ghost', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(BASE, 'tap disabled:opacity-45', ICON_DIMS[size], VARIANT[variant], className)}
      {...rest}
    >
      <Icon size={ICON_SIZE[size] + 2} strokeWidth={2} aria-hidden />
    </button>
  )
}
