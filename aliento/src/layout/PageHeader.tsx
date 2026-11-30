import type { ReactNode } from 'react'

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-1 md:mb-8">
      <div className="min-w-0">
        <h1 className="font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.022em] text-fg md:text-[32px]">{title}</h1>
        {subtitle && <p className="mt-2 max-w-[62ch] text-[15px] leading-snug text-fg-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Contenedor de cada vista: ancho cómodo, márgenes de 16 px en móvil y aire en escritorio. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1120px] pb-28 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pt-3 sm:px-6 md:pb-14 lg:px-10">
      {children}
    </div>
  )
}
