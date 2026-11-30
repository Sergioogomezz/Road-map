/** Esferas concéntricas del fondo, detrás del contenido. */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-1/2 top-[300px] -translate-x-1/2 -translate-y-1/2 sm:top-[340px]">
        <div className="sphere" style={{ width: 'min(1180px, 170vw)', height: 'min(1180px, 170vw)', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }} />
        <div className="sphere" style={{ width: 'min(860px, 124vw)', height: 'min(860px, 124vw)', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }} />
        <div className="sphere" style={{ width: 'min(560px, 82vw)', height: 'min(560px, 82vw)', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }} />
      </div>
    </div>
  )
}
