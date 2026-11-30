import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Info, Lock, X } from 'lucide-react'
import { useUI, type Toast } from '../store/ui'
import { cn } from '../lib/cn'
import { AppMark } from './AppMark'

/** Avisos con forma de notificación de macOS, arriba a la derecha. */
export function Toaster() {
  const toasts = useUI((s) => s.toasts)
  // Con el popover de la barra de menú abierto, los avisos se apartan a su izquierda.
  const menubarOpen = useUI((s) => s.menubar)
  return createPortal(
    <div
      aria-live="polite"
      className={cn(
        'pointer-events-none fixed z-[100] flex w-[min(360px,calc(100vw-24px))] flex-col gap-2 transition-[right] duration-200',
        menubarOpen ? 'right-3 sm:right-[348px]' : 'right-3',
      )}
      style={{ top: 'calc(var(--menubar-h, 0px) + 10px)' }}
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}

const TONE_ICON = {
  success: Check,
  focus: Lock,
  warning: Info,
} as const

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useUI((s) => s.dismissToast)
  useEffect(() => {
    const id = window.setTimeout(() => dismiss(toast.id), toast.action ? 7000 : 4600)
    return () => window.clearTimeout(id)
  }, [toast.id, toast.action, dismiss])

  const Icon = toast.tone === 'neutral' ? null : TONE_ICON[toast.tone]
  return (
    <motion.div
      layout
      role="status"
      initial={{ opacity: 0, x: 28, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 28, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      className="group glass-pop pointer-events-auto relative flex gap-3 rounded-[14px] p-3 pr-4 shadow-pop"
    >
      <span
        className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-[10px]',
          toast.tone === 'warning' ? 'bg-danger-soft text-danger-text' : 'bg-accent-soft text-accent-text',
        )}
      >
        {Icon ? <Icon size={17} strokeWidth={2.2} /> : <AppMark size={20} />}
      </span>
      <div className="min-w-0 flex-1 pt-px">
        <p className="text-[13px] font-semibold leading-snug text-fg">{toast.title}</p>
        {toast.body && <p className="mt-0.5 text-[12.5px] leading-snug text-fg-2">{toast.body}</p>}
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.run()
              dismiss(toast.id)
            }}
            className="mt-2 rounded-[6px] bg-hover px-2 py-1 text-[12px] font-medium text-fg transition hover:bg-press"
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Cerrar aviso"
        onClick={() => dismiss(toast.id)}
        className="absolute -left-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-elevated text-fg-2 opacity-0 shadow-pop transition group-hover:opacity-100 focus-visible:opacity-100"
      >
        <X size={11} strokeWidth={2.5} />
      </button>
    </motion.div>
  )
}
