import { useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'
import { useFocusTrap, useLayer } from './layers'

interface ModalProps {
  open: boolean
  onClose: () => void
  label: string
  children: ReactNode
  width?: number
  /**
   * 'sheet': hoja que sube desde abajo en pantallas estrechas y aparece
   * centrada en el Mac. 'center': diálogo. 'top': lanzador ⌘K.
   */
  placement?: 'sheet' | 'center' | 'top'
  dismissible?: boolean
  className?: string
  z?: number
}

export function Modal({ open, onClose, label, children, width = 560, placement = 'sheet', dismissible = true, className, z = 70 }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null)
  useLayer(open, dismissible ? onClose : undefined)
  useFocusTrap(open, panel)

  const sheet = placement === 'sheet'
  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={cn(
            'fixed inset-0 flex justify-center',
            sheet ? 'items-end sm:items-center sm:p-6' : placement === 'top' ? 'items-start px-4 pt-[max(60px,14vh)]' : 'items-center p-4',
          )}
          style={{ zIndex: z }}
        >
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-[rgb(0_0_0/0.55)] backdrop-blur-[10px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={dismissible ? onClose : undefined}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={cn(
              'sheet scroll-area relative w-full overflow-y-auto shadow-pop',
              sheet
                ? 'max-h-[calc(100dvh-24px)] rounded-t-[34px] pb-[env(safe-area-inset-bottom,0px)] sm:max-h-[calc(100dvh-48px)] sm:rounded-[34px]'
                : 'max-h-[calc(100dvh-48px)] rounded-[28px]',
              className,
            )}
            style={{ maxWidth: width }}
            initial={sheet ? { opacity: 0, y: 60 } : { opacity: 0, y: placement === 'top' ? -12 : 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={sheet ? { opacity: 0, y: 50, transition: { duration: 0.18 } } : { opacity: 0, y: 8, scale: 0.985, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
          >
            {sheet && <div className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-line-strong sm:hidden" aria-hidden />}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

interface ModalHeaderProps {
  title: ReactNode
  description?: ReactNode
  onClose?: () => void
}

export function ModalHeader({ title, description, onClose }: ModalHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
      <div className="min-w-0">
        <h2 className="text-[22px] font-bold leading-tight tracking-[-0.01em]">{title}</h2>
        {description && <p className="mt-1 text-[14px] text-fg-2">{description}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="tap -mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-field text-fg-2 transition hover:text-fg"
        >
          <X size={17} strokeWidth={2.4} />
        </button>
      )}
    </div>
  )
}
