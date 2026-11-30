import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { BatteryMedium, Wifi } from 'lucide-react'
import { APP_NAME } from '../domain/catalog'
import { useActiveSession, useCurrentBlock } from '../hooks/useDerived'
import { navigate, type Route } from '../hooks/useHashRoute'
import { useMinute, useNow } from '../hooks/useNow'
import { useApp } from '../store/app'
import { useUI } from '../store/ui'
import { formatClock, formatCountdown, formatMenuBarDate } from '../lib/time'
import { cn } from '../lib/cn'
import { AppMark } from '../ui/AppMark'
import { useLayer } from '../ui/layers'
import { MenuBarPopover } from '../features/menubar/MenuBarPopover'

const MENUS = ['Archivo', 'Edición', 'Ver', 'Ventana', 'Ayuda']

/**
 * Barra de menú de macOS simulada (solo en la versión web). Su icono de estado
 * muestra la cuenta atrás del bloqueo y abre el mismo popover que tendrá la app
 * empaquetada con Electron.
 */
export function DesktopMenuBar() {
  const minute = useMinute()
  const open = useUI((s) => s.menubar)
  const setOpen = useUI((s) => s.setMenubar)
  const setNewBlock = useUI((s) => s.setNewBlock)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useLayer(open, () => setOpen(false))

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!panel.current?.contains(t) && !trigger.current?.contains(t)) setOpen(false)
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [open, setOpen])

  return (
    <div className="glass-menubar relative z-50 flex h-7 shrink-0 select-none items-center justify-between pl-3 pr-1.5 text-[13px] shadow-[0_0.5px_0_var(--line-strong)]">
      <div className="flex min-w-0 items-center gap-4">
        <span className="font-semibold">{APP_NAME}</span>
        <span className="hidden items-center gap-4 text-fg/85 md:flex" aria-hidden>
          {MENUS.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </span>
      </div>
      <div className="flex items-center gap-0.5">
        <TrayButton ref={trigger} open={open} onToggle={() => setOpen(!open)} />
        <span className="hidden px-1.5 text-fg/80 sm:inline-flex" aria-hidden>
          <Wifi size={15} strokeWidth={2.2} />
        </span>
        <span className="hidden px-1.5 text-fg/80 sm:inline-flex" aria-hidden>
          <BatteryMedium size={18} strokeWidth={1.8} />
        </span>
        <span className="px-1.5 tabular-nums">
          <span className="hidden sm:inline">{formatMenuBarDate(minute)} </span>
          {formatClock(minute)}
        </span>
      </div>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
            ref={panel}
            role="dialog"
            aria-label={`${APP_NAME} en la barra de menú`}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.14 } }}
            transition={{ type: 'spring', stiffness: 520, damping: 36 }}
              className="glass-pop fixed right-2 top-[31px] z-[60] w-[min(328px,calc(100vw-16px))] origin-top-right overflow-hidden rounded-[14px] shadow-pop"
            >
              <MenuBarPopover
                onOpenMain={(route) => {
                  setOpen(false)
                  if (route) navigate(route as Route)
                }}
                onNewBlock={() => {
                  setOpen(false)
                  setNewBlock(true)
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </div>
  )
}

interface TrayButtonProps {
  open: boolean
  onToggle: () => void
  ref?: React.Ref<HTMLButtonElement>
}

/** Icono de estado de la barra de menú, con la cuenta atrás del bloqueo en cifras tabulares. */
function TrayButton({ open, onToggle, ref }: TrayButtonProps) {
  const now = useNow()
  const session = useActiveSession()
  const block = useCurrentBlock()
  const showCountdown = useApp((s) => s.prefs.menuBarCountdown)
  const countdown = session && showCountdown ? formatCountdown(session.endsAt - now) : null
  return (
    <button
      ref={ref}
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={countdown ? `${APP_NAME}: quedan ${countdown}` : `Abrir ${APP_NAME} en la barra de menú`}
      className={cn('flex h-[22px] items-center gap-1.5 rounded-[5px] px-1.5 transition-colors', open ? 'bg-press' : 'hover:bg-hover')}
    >
      <span className={cn('relative', block ? 'text-fg' : 'text-fg/85')}>
        <AppMark size={16} mono />
        {block && !countdown && <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-accent-text" />}
      </span>
      {countdown && <span className="text-[12.5px] font-medium tabular-nums">{countdown}</span>}
    </button>
  )
}
