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
  /** 'sheet' baja desde arriba como las hojas de macOS; 'center' aparece en el centro. */
  placement?: 'sheet' | 'center' | 'top'
  dismissible?: boolean
  className?: string
  z?: number
}

export function Modal({ open, onClose, label, children, width = 520, placement = 'sheet', dismissible = true, className, z = 70 }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null)
  useLayer(open, dismissible ? onClose : undefined)
  useFocusTrap(open, panel)

  const align = placement === 'center' ? 'items-center' : 'items-start'
  const offset = placement === 'sheet' ? 'pt-[max(44px,6vh)]' : placement === 'top' ? 'pt-[max(60px,14vh)]' : ''

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cn('fixed inset-0 flex justify-center px-4 pb-4', align, offset)} style={{ zIndex: z }}>
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-[rgb(8_10_14/0.45)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={dismissible ? onClose : undefined}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={cn(
              'scroll-area relative max-h-[calc(100dvh-56px)] w-full overflow-y-auto rounded-[16px] bg-elevated shadow-pop',
              className,
            )}
            style={{ maxWidth: width }}
            initial={{ opacity: 0, y: placement === 'center' ? 10 : -16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: placement === 'center' ? 8 : -12, scale: 0.985, transition: { duration: 0.16 } }}
            transition={{ type: 'spring', stiffness: 440, damping: 36 }}
          >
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
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-fg-2">{description}</p>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="tap -mr-2 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-fg-3 transition hover:bg-hover hover:text-fg"
        >
          <X size={16} />
        </button>
      )}
    </div>
  )
}
