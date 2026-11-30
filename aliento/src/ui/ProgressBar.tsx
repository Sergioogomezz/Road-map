import { cn } from '../lib/cn'

/** Barra fina de progreso (verde por defecto). */
export function ProgressBar({ value, className, tone = 'good', label }: { value: number; className?: string; tone?: 'good' | 'bad' | 'accent'; label?: string }) {
  const v = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
  return (
    <div
      className={cn('h-2 overflow-hidden rounded-full bg-track', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700 ease-out',
          tone === 'good' ? 'bg-good' : tone === 'bad' ? 'bg-bad' : 'bg-accent',
        )}
        style={{ width: `${v * 100}%` }}
      />
    </div>
  )
}
