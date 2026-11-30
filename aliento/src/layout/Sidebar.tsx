import { Command, Moon, Plus, Sun } from 'lucide-react'
import { APP_NAME } from '../domain/catalog'
import { useActiveSession, useChallenge } from '../hooks/useDerived'
import { useRoute } from '../hooks/useHashRoute'
import { useNow } from '../hooks/useNow'
import { bridge } from '../platform/bridge'
import { useApp } from '../store/app'
import { useUI } from '../store/ui'
import { formatCountdown } from '../lib/time'
import { cn } from '../lib/cn'
import { MOD } from '../lib/platform'
import { AppMark } from '../ui/AppMark'
import { Button } from '../ui/Button'
import { Kbd } from '../ui/Kbd'
import { NAV, type NavItem } from './nav'
import { TrafficLights } from './TrafficLights'

/** Barra lateral translúcida: completa desde 1024 px, carril de iconos en tableta, oculta en móvil. */
export function Sidebar() {
  const route = useRoute()
  const setNewBlock = useUI((s) => s.setNewBlock)
  const setPalette = useUI((s) => s.setPalette)
  return (
    <aside className="glass relative z-10 hidden w-[68px] shrink-0 select-none flex-col border-r border-line md:flex lg:w-[244px]">
      <div className="drag flex h-[52px] shrink-0 items-center px-[19px]">{!bridge.isDesktop && <TrafficLights />}</div>

      <div className="px-3 lg:px-4">
        <div className="mb-4 flex items-center gap-2.5 px-1 max-lg:justify-center">
          <AppMark size={26} />
          <div className="hidden min-w-0 lg:block">
            <p className="text-[15px] font-semibold leading-tight tracking-[-0.01em]">{APP_NAME}</p>
            <p className="truncate text-[12px] leading-tight text-fg-3">Usa tu Mac con intención</p>
          </div>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={() => setNewBlock(true)}
          className="w-full max-lg:px-0"
          aria-label="Nuevo bloqueo"
          title="Nuevo bloqueo (N)"
        >
          <Plus size={17} strokeWidth={2.2} aria-hidden />
          <span className="hidden lg:inline">Nuevo bloqueo</span>
          <Kbd className="ml-auto hidden bg-white/15 text-white/85 shadow-none lg:inline-flex">N</Kbd>
        </Button>
      </div>

      <nav aria-label="Secciones" className="mt-5 flex flex-col gap-0.5 px-2.5 lg:px-3">
        {NAV.map((item, i) => (
          <SidebarLink key={item.route} item={item} active={route === item.route} index={i + 1} />
        ))}
      </nav>

      <div className="mt-auto space-y-1 p-2.5 lg:p-3">
        <button
          type="button"
          onClick={() => setPalette(true)}
          className="tap flex h-8 w-full items-center gap-2.5 rounded-[7px] px-2.5 text-[13px] text-fg-2 transition hover:bg-hover hover:text-fg max-lg:justify-center max-lg:px-0"
          title={`Lanzador rápido (${MOD}K)`}
        >
          <Command size={16} aria-hidden />
          <span className="hidden flex-1 text-left lg:inline">Lanzador rápido</span>
          <Kbd className="hidden lg:inline-flex">{MOD}K</Kbd>
        </button>
        <ThemeToggle />
      </div>
    </aside>
  )
}

function SidebarLink({ item, active, index }: { item: NavItem; active: boolean; index: number }) {
  const Icon = item.icon
  return (
    <a
      href={`#${item.route}`}
      aria-current={active ? 'page' : undefined}
      title={`${item.label} (${index})`}
      className={cn(
        'tap group flex h-8 cursor-default items-center gap-2.5 rounded-[7px] px-2.5 text-[13.5px] font-medium no-underline transition-colors max-lg:justify-center max-lg:px-0',
        active ? 'bg-press text-fg' : 'text-fg-2 hover:bg-hover hover:text-fg',
      )}
    >
      <Icon size={17} strokeWidth={active ? 2.2 : 1.9} className={active ? 'text-accent-text' : 'text-fg-3 group-hover:text-fg-2'} aria-hidden />
      <span className="hidden flex-1 truncate lg:inline">{item.label}</span>
      <span className="hidden lg:inline">
        {item.route === 'bloqueos' && <BlockBadge />}
        {item.route === 'reto' && <ChallengeBadge />}
      </span>
    </a>
  )
}

function BlockBadge() {
  const session = useActiveSession()
  const now = useNow()
  if (!session) return null
  return (
    <span className="flex items-center gap-1.5 text-[12px] font-medium tabular-nums text-accent-text">
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-accent-text" />
      {formatCountdown(session.endsAt - now)}
    </span>
  )
}

function ChallengeBadge() {
  const c = useChallenge()
  if (!c.today.inChallenge) return null
  return <span className="text-[12px] tabular-nums text-fg-3">{c.completed}/21</span>
}

function ThemeToggle() {
  const theme = useApp((s) => s.prefs.theme)
  const setPrefs = useApp((s) => s.setPrefs)
  const dark = theme === 'dark' || (theme === 'system' && document.documentElement.getAttribute('data-theme') === 'dark')
  return (
    <button
      type="button"
      onClick={() => setPrefs({ theme: dark ? 'light' : 'dark' })}
      className="tap flex h-8 w-full items-center gap-2.5 rounded-[7px] px-2.5 text-[13px] text-fg-2 transition hover:bg-hover hover:text-fg max-lg:justify-center max-lg:px-0"
      title={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      {dark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
      <span className="hidden lg:inline">{dark ? 'Modo claro' : 'Modo oscuro'}</span>
    </button>
  )
}
