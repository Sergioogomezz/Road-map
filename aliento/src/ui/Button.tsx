import type { ComponentProps, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-accent-fg shadow-[0_1px_2px_rgb(0_0_0/0.18),inset_0_1px_0_rgb(255_255_255/0.16)] hover:brightness-110 active:brightness-95',
  secondary: 'bg-card text-fg shadow-button hover:bg-card-2 active:bg-press',
  ghost: 'text-fg-2 hover:bg-hover hover:text-fg active:bg-press',
  danger: 'bg-danger-soft text-danger-text hover:brightness-110 active:brightness-95',
  link: 'text-accent-text hover:underline underline-offset-4',
}

const SIZE: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-[12.5px] rounded-[7px] gap-1',
  md: 'h-8 px-3 text-[13px] rounded-[8px] gap-1.5',
  lg: 'h-10 px-4 text-[14px] rounded-[10px] gap-2',
  xl: 'h-12 px-6 text-[15px] rounded-[12px] gap-2',
}

const LINK_SIZE: Record<ButtonSize, string> = {
  sm: 'text-[12.5px] gap-1',
  md: 'text-[13px] gap-1.5',
  lg: 'text-[14px] gap-1.5',
  xl: 'text-[15px] gap-2',
}

export const ICON_SIZE: Record<ButtonSize, number> = { sm: 14, md: 15, lg: 16, xl: 18 }

export interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: LucideIcon
  iconRight?: LucideIcon
  children?: ReactNode
}

const BASE =
  'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium transition-[background-color,filter,transform,box-shadow,color] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45'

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
  return (
    <button
      type={type}
      className={cn(BASE, variant === 'link' ? LINK_SIZE[size] : cn('tap', SIZE[size]), VARIANT[variant], className)}
      {...rest}
    >
      {Icon && <Icon size={ICON_SIZE[size]} strokeWidth={2} aria-hidden />}
      {children}
      {IconRight && <IconRight size={ICON_SIZE[size]} strokeWidth={2} aria-hidden />}
    </button>
  )
}

interface IconButtonProps extends Omit<ButtonProps, 'children' | 'iconRight' | 'icon'> {
  icon: LucideIcon
  label: string
}

const ICON_DIMS: Record<ButtonSize, string> = {
  sm: 'h-7 w-7 rounded-[7px]',
  md: 'h-8 w-8 rounded-[8px]',
  lg: 'h-10 w-10 rounded-[10px]',
  xl: 'h-12 w-12 rounded-[12px]',
}

export function IconButton({ icon: Icon, label, size = 'md', variant = 'ghost', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(BASE, 'tap', ICON_DIMS[size], VARIANT[variant], className)}
      {...rest}
    >
      <Icon size={ICON_SIZE[size]} strokeWidth={2} aria-hidden />
    </button>
  )
}
