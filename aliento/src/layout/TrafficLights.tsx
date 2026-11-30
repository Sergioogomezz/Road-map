/** Semáforo decorativo de la ventana en la versión web (en Electron se ven los nativos). */
export function TrafficLights() {
  return (
    <div className="flex items-center gap-2" aria-hidden>
      {['#FF5F57', '#FEBC2E', '#28C840'].map((c) => (
        <span key={c} className="h-3 w-3 rounded-full shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.22)]" style={{ background: c }} />
      ))}
    </div>
  )
}
