import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Info, Lock, X } from 'lucide-react'
import { useUI, type Toast } from '../store/ui'
import { cn } from '../lib/cn'
import { AppMark } from './AppMark'

/** Avisos con forma de notificación, arriba a la derecha. */
export function Toaster() {
  const toasts = useUI((s) => s.toasts)
  const menubarOpen = useUI((s) => s.menubar)
  return createPortal(
    <div
      aria-live="polite"
      className={cn(
        'pointer-events-none fixed z-[100] flex w-[min(370px,calc(100vw-24px))] flex-col gap-2 transition-[right] duration-200',
        menubarOpen ? 'right-3 sm:right-[352px]' : 'right-3',
      )}
      style={{ top: 'calc(var(--menubar-h, 0px) + 12px)' }}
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

const TONE_ICON = { success: Check, focus: Lock, warning: Info } as const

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
      initial={{ opacity: 0, y: -12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      className="group glass-pop pointer-events-auto relative flex gap-3 rounded-[22px] p-3.5 pr-4 shadow-pop"
    >
      <span
        className={cn(
          'grid h-10 w-10 shrink-0 place-items-center rounded-full',
          toast.tone === 'warning' ? 'bg-bad-soft text-bad-text' : 'bg-good-soft text-good',
        )}
      >
        {Icon ? <Icon size={18} strokeWidth={2.4} /> : <AppMark size={22} />}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-[14px] font-semibold leading-snug text-fg">{toast.title}</p>
        {toast.body && <p className="mt-0.5 text-[13px] leading-snug text-fg-2">{toast.body}</p>}
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.run()
              dismiss(toast.id)
            }}
            className="mt-2 rounded-full bg-field px-3 py-1 text-[12.5px] font-semibold text-fg transition hover:bg-field-2"
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Cerrar aviso"
        onClick={() => dismiss(toast.id)}
        className="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-elevated text-fg-2 opacity-0 shadow-pop transition group-hover:opacity-100 focus-visible:opacity-100"
      >
        <X size={12} strokeWidth={2.6} />
      </button>
    </motion.div>
  )
}
