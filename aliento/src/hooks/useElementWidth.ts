import { useEffect, useRef, useState } from 'react'

/** Ancho real de un elemento, para dibujar gráficos a su tamaño en píxeles. */
export function useElementWidth<T extends HTMLElement>(fallback = 300) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(1, Math.round(entry.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}
