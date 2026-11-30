import { motion } from 'motion/react'
import { CalendarDays, Plus } from 'lucide-react'
import { useCurrentBlock } from '../hooks/useDerived'
import { type Route } from '../hooks/useHashRoute'
import { useActiveRoutines } from '../hooks/useDerived'
import { useUI } from '../store/ui'
import { cn } from '../lib/cn'
import { activeTab, type TabRoute } from './nav'

/**
 * Barra de pestañas flotante («Rutina · Inicio») y el botón + del bloqueo
 * rápido. Si hay una rutina o un bloqueo en marcha, «Rutina» brilla en verde.
 */
export function TabBar({ route }: { route: Route }) {
  const tab = activeTab(route)
  const setQuick = useUI((s) => s.setNewBlock)
  const block = useCurrentBlock()
  const routines = useActiveRoutines()
  const live = Boolean(block) || routines.length > 0

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex items-end justify-between px-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:justify-center sm:gap-4"
      style={{ paddingLeft: 'max(16px, env(safe-area-inset-left))', paddingRight: 'max(16px, env(safe-area-inset-right))' }}
    >
      <div className="relative">
        {live && <span aria-hidden className="absolute -bottom-5 left-1 h-20 w-28 rounded-full bg-good opacity-45 blur-2xl" />}
      <nav aria-label="Secciones" className="glass-bar pointer-events-auto relative flex gap-1 rounded-full p-1.5">
        <TabButton route="rutina" label="Rutina" active={tab === 'rutina'}>
          <CalendarDays size={26} strokeWidth={1.9} />
        </TabButton>
        <TabButton route="inicio" label="Inicio" active={tab === 'inicio'}>
          <TargetIcon />
        </TabButton>
      </nav>
      </div>
      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        onClick={() => setQuick(true)}
        aria-label="Bloqueo rápido"
        title="Bloqueo rápido (N)"
        className="glass-bar pointer-events-auto grid h-[72px] w-[72px] place-items-center rounded-full text-fg"
      >
        <Plus size={34} strokeWidth={1.8} />
      </motion.button>
    </div>
  )
}

function TabButton({ route, label, active, children }: { route: TabRoute; label: string; active: boolean; children: React.ReactNode }) {
  return (
    <a
      href={`#${route}`}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative flex h-[60px] w-[104px] cursor-default flex-col items-center justify-center gap-1 rounded-full text-[13px] font-semibold text-fg no-underline transition-colors',
        !active && 'hover:bg-hover',
      )}
    >
      {active && (
        <motion.span
          layoutId="tab-pill"
          className="absolute inset-0 rounded-full bg-bg shadow-[inset_0_0_0_1px_var(--line)]"
          transition={{ type: 'spring', stiffness: 480, damping: 38 }}
        />
      )}
      <span className="relative">{children}</span>
      <span className="relative">{label}</span>
    </a>
  )
}

/** Diana concéntrica del icono de Inicio. */
function TargetIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
      <circle cx="12" cy="12" r="9.5" />
      <circle cx="12" cy="12" r="5.75" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  )
}
