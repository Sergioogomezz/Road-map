import { cn } from '../lib/cn'

/** Marca de Aliento: un halo con su núcleo, el mismo dibujo que respira en los respiros. */
export function AppMark({ size = 22, className, mono }: { size?: number; className?: string; mono?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={cn('shrink-0', className)}>
      <circle cx="12" cy="12" r="9.25" fill="none" strokeWidth="1.75" className={mono ? 'stroke-current opacity-50' : 'stroke-accent opacity-60'} />
      <circle cx="12" cy="12" r="5.25" className={mono ? 'fill-current' : 'fill-accent-text'} />
    </svg>
  )
}
