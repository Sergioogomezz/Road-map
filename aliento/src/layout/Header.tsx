import { ChevronLeft, CircleUserRound, Search, Settings } from 'lucide-react'
import { APP_NAME } from '../domain/catalog'
import { navigate, type Route } from '../hooks/useHashRoute'
import { bridge } from '../platform/bridge'
import { useUI } from '../store/ui'
import { cn } from '../lib/cn'
import { MOD } from '../lib/platform'
import { AppMark } from '../ui/AppMark'
import { LiveActivityPill } from '../features/blocks/LiveActivityPill'
import { SCREENS } from './nav'
import { TrafficLights } from './TrafficLights'

/** Cabecera: marca (o atrás + título), la isla de actividad y los accesos a ajustes y perfil. */
export function Header({ route, scrolled }: { route: Exclude<Route, 'menubar'>; scrolled: boolean }) {
  const screen = SCREENS[route]
  const setPalette = useUI((s) => s.setPalette)
  return (
    <header
      className={cn(
        'drag sticky top-0 z-30 transition-[background-color,box-shadow] duration-200',
        scrolled ? 'bg-bg/80 shadow-[0_0.5px_0_var(--line-strong)] backdrop-blur-xl' : 'bg-transparent',
      )}
    >
      {!bridge.isDesktop && (
        <span className="absolute left-5 top-1/2 hidden -translate-y-1/2 xl:block">
          <TrafficLights />
        </span>
      )}
      <div className={cn('relative mx-auto flex h-[76px] w-full max-w-[1080px] items-center gap-3 px-5 sm:px-8', bridge.isDesktop && 'pl-[92px] sm:pl-[96px]')}>
        <div className="flex min-w-0 flex-1 items-center gap-4">
          {screen.parent ? (
            <button
              type="button"
              onClick={() => navigate(screen.parent ?? 'inicio')}
              className="tap -ml-2 flex min-w-0 items-center gap-1 rounded-full py-1 pl-1 pr-3 text-fg transition hover:bg-hover"
            >
              <ChevronLeft size={30} strokeWidth={2.2} className="shrink-0" />
              <span className="truncate text-[24px] font-bold tracking-[-0.01em]">{screen.title}</span>
            </button>
          ) : (
            <a href="#inicio" className="flex items-center gap-2.5 text-fg no-underline" aria-label={`${APP_NAME}, inicio`}>
              <AppMark size={30} />
              <span className="text-[28px] font-bold leading-none tracking-[-0.02em]">aliento</span>
            </a>
          )}
        </div>
        <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <LiveActivityPill />
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <HeaderIcon label={`Lanzador rápido (${MOD}K)`} onClick={() => setPalette(true)} className="hidden sm:grid">
            <Search size={26} strokeWidth={2} />
          </HeaderIcon>
          <HeaderIcon label="Ajustes" onClick={() => navigate('ajustes')} active={route === 'ajustes'}>
            <Settings size={30} strokeWidth={1.9} />
          </HeaderIcon>
          <HeaderIcon label="Perfil" onClick={() => navigate('perfil')} active={route === 'perfil'}>
            <CircleUserRound size={32} strokeWidth={1.8} />
          </HeaderIcon>
        </div>
      </div>
    </header>
  )
}

function HeaderIcon({
  children,
  label,
  onClick,
  active,
  className,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
  active?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        'tap grid h-12 w-12 place-items-center rounded-full text-fg transition hover:bg-hover active:scale-95',
        active && 'bg-hover',
        className,
      )}
    >
      {children}
    </button>
  )
}
