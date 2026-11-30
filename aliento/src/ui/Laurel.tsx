import { cn } from '../lib/cn'

/** Rama de laurel dibujada a mano: hojas a lo largo de una curva. */
export function Laurel({ side, size = 44, className }: { side: 'left' | 'right'; size?: number; className?: string }) {
  const leaves = [
    { x: 12.5, y: 39, r: -38 },
    { x: 9.2, y: 31.5, r: -18 },
    { x: 8.4, y: 23.5, r: 2 },
    { x: 9.8, y: 15.6, r: 22 },
    { x: 13.6, y: 8.4, r: 44 },
  ]
  const inner = [
    { x: 17.6, y: 36.2, r: -78 },
    { x: 14.6, y: 28.6, r: -60 },
    { x: 14.2, y: 20.6, r: -40 },
    { x: 16.4, y: 13.2, r: -16 },
  ]
  return (
    <svg
      width={size * 0.62}
      height={size}
      viewBox="0 0 28 46"
      aria-hidden
      className={cn('shrink-0', className)}
      style={{ transform: side === 'right' ? 'scaleX(-1)' : undefined }}
    >
      <path d="M20.5 44 C 9 38, 6.5 22, 15.5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      {leaves.map((l, i) => (
        <ellipse key={`o${i}`} cx={l.x} cy={l.y} rx="2.3" ry="4.6" transform={`rotate(${l.r} ${l.x} ${l.y})`} fill="currentColor" />
      ))}
      {inner.map((l, i) => (
        <ellipse key={`i${i}`} cx={l.x} cy={l.y} rx="1.9" ry="3.8" transform={`rotate(${l.r} ${l.x} ${l.y})`} fill="currentColor" opacity="0.85" />
      ))}
    </svg>
  )
}

/** Texto entre dos ramas de laurel, como en los retos y los récords. */
export function Laureled({ children, size = 44, className }: { children: React.ReactNode; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <Laurel side="left" size={size} />
      {children}
      <Laurel side="right" size={size} />
    </span>
  )
}
