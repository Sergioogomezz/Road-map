import { cn } from '../lib/cn'

const pad = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, h) => pad(h))

interface TimeFieldProps {
  value: string
  onChange: (value: string) => void
  label: string
  className?: string
}

/** Hora en formato de 24 h, siempre igual en cualquier idioma del sistema. */
export function TimeField({ value, onChange, label, className }: TimeFieldProps) {
  const [h = '00', m = '00'] = value.split(':')
  const minutes = Array.from({ length: 12 }, (_, i) => pad(i * 5))
  if (!minutes.includes(m)) minutes.push(m)
  minutes.sort()
  return (
    <div role="group" aria-label={label} className={cn('field flex h-16 items-center justify-center gap-0.5 px-2 text-[26px] font-semibold tabular-nums', className)}>
      <select
        aria-label={`${label}: hora`}
        value={h}
        onChange={(e) => onChange(`${e.target.value}:${m}`)}
        className="cursor-default appearance-none rounded-[10px] bg-transparent px-1 text-center outline-none hover:bg-hover focus-visible:bg-hover"
      >
        {HOURS.map((x) => (
          <option key={x} value={x} className="bg-elevated text-[16px]">
            {x}
          </option>
        ))}
      </select>
      <span aria-hidden className="text-fg-2">
        :
      </span>
      <select
        aria-label={`${label}: minutos`}
        value={m}
        onChange={(e) => onChange(`${h}:${e.target.value}`)}
        className="cursor-default appearance-none rounded-[10px] bg-transparent px-1 text-center outline-none hover:bg-hover focus-visible:bg-hover"
      >
        {minutes.map((x) => (
          <option key={x} value={x} className="bg-elevated text-[16px]">
            {x}
          </option>
        ))}
      </select>
    </div>
  )
}
