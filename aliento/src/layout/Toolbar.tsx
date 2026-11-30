import { motion } from 'motion/react'
import { Plus, Search } from 'lucide-react'
import { APP_NAME } from '../domain/catalog'
import { useUI } from '../store/ui'
import { cn } from '../lib/cn'
import { MOD } from '../lib/platform'
import { AppMark } from '../ui/AppMark'
import { IconButton } from '../ui/Button'
import { Kbd } from '../ui/Kbd'
import { LiveActivityPill } from '../features/blocks/LiveActivityPill'

/**
 * Barra de herramientas unificada: título compacto al hacer scroll, la isla de
 * actividad en el centro y el lanzador rápido a la derecha.
 */
export function Toolbar({ title, scrolled }: { title: string; scrolled: boolean }) {
  const setPalette = useUI((s) => s.setPalette)
  const setNewBlock = useUI((s) => s.setNewBlock)
  return (
    <header
      className={cn(
        'drag relative z-20 flex h-[52px] shrink-0 items-center gap-3 px-3 transition-[background-color,box-shadow] duration-200 sm:px-5',
        scrolled ? 'bg-bg/85 shadow-[0_0.5px_0_var(--line-strong)] backdrop-blur-xl' : 'bg-bg',
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="flex items-center gap-2 md:hidden">
          <AppMark size={22} />
          <span className="text-[15px] font-semibold tracking-[-0.01em]">{APP_NAME}</span>
        </div>
        <motion.span
          aria-hidden={!scrolled}
          initial={false}
          animate={{ opacity: scrolled ? 1 : 0, y: scrolled ? 0 : 4 }}
          transition={{ duration: 0.18 }}
          className="hidden truncate text-[14px] font-semibold md:block"
        >
          {title}
        </motion.span>
      </div>

      <div className="absolute left-1/2 top-[10px] z-30 -translate-x-1/2">
        <LiveActivityPill />
      </div>

      <div className="flex flex-1 items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setPalette(true)}
          className="tap hidden h-8 items-center gap-2 rounded-[8px] bg-hover pl-2.5 pr-1.5 text-[13px] text-fg-3 transition hover:bg-press hover:text-fg-2 lg:flex"
        >
          <Search size={14} aria-hidden />
          <span className="pr-6">Lanza un bloqueo o busca…</span>
          <Kbd>{MOD}K</Kbd>
        </button>
        <IconButton icon={Search} label={`Lanzador rápido (${MOD}K)`} onClick={() => setPalette(true)} className="lg:hidden" />
        <IconButton icon={Plus} label="Nuevo bloqueo" variant="primary" onClick={() => setNewBlock(true)} className="md:hidden" />
      </div>
    </header>
  )
}
