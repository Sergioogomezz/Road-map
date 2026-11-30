import { useRoute } from '../hooks/useHashRoute'
import { cn } from '../lib/cn'
import { NAV } from './nav'

/** Barra de pestañas inferior para pantallas estrechas. */
export function MobileTabBar() {
  const route = useRoute()
  return (
    <nav
      aria-label="Secciones"
      className="glass-menubar fixed inset-x-0 bottom-0 z-30 border-t border-line md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-6 px-1">
        {NAV.map((item) => {
          const Icon = item.icon
          const active = route === item.route
          return (
            <a
              key={item.route}
              href={`#${item.route}`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-[54px] cursor-default flex-col items-center justify-center gap-1 text-[11px] font-medium no-underline transition-colors',
                active ? 'text-accent-text' : 'text-fg-3',
              )}
            >
              <Icon size={20} strokeWidth={active ? 2.2 : 1.8} aria-hidden />
              <span className="max-w-full truncate px-0.5">{item.short}</span>
            </a>
          )
        })}
      </div>
    </nav>
  )
}
