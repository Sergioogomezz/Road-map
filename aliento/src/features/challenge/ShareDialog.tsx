import { useEffect, useState } from 'react'
import { Copy, Download } from 'lucide-react'
import { useChallenge } from '../../hooks/useDerived'
import { bridge } from '../../platform/bridge'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { Button } from '../../ui/Button'
import { Modal, ModalHeader } from '../../ui/Modal'
import { Segmented } from '../../ui/Segmented'
import { CARD_H, CARD_W, drawShareCard } from './shareCard'

/** «Compartir mi progreso»: genera la tarjeta y deja descargarla en PNG o copiarla. */
export function ShareDialog() {
  const open = useUI((s) => s.share)
  const setOpen = useUI((s) => s.setShare)
  return (
    <Modal open={open} onClose={() => setOpen(false)} label="Compartir mi progreso" width={760}>
      {open && <ShareBody onClose={() => setOpen(false)} />}
    </Modal>
  )
}

function ShareBody({ onClose }: { onClose: () => void }) {
  const summary = useChallenge()
  const appTheme = useApp((s) => s.prefs.theme)
  const toast = useUI((s) => s.toast)
  const [theme, setTheme] = useState<'dark' | 'light'>(
    appTheme === 'light' || (appTheme === 'system' && document.documentElement.getAttribute('data-theme') === 'light') ? 'light' : 'dark',
  )
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)

  useEffect(() => {
    let cancelled = false
    const render = async () => {
      try {
        await document.fonts?.ready
      } catch {
        /* sin API de fuentes: seguimos */
      }
      const canvas = document.createElement('canvas')
      drawShareCard(canvas, {
        lengthDays: summary.days.length,
        dayNumber: summary.dayNumber,
        completed: summary.completed,
        streak: summary.streak,
        statuses: summary.days.map((d) => d.status),
        recoveredMin: summary.totals.recoveredMin,
        returned: summary.totals.returned,
        focusMin: summary.totals.focusMin,
        theme,
        date: new Date(),
      })
      if (cancelled) return
      setDataUrl(canvas.toDataURL('image/png'))
      canvas.toBlob((b) => !cancelled && setBlob(b), 'image/png')
    }
    void render()
    return () => {
      cancelled = true
    }
  }, [summary, theme])

  const download = async () => {
    if (!dataUrl) return
    const result = await bridge.saveFile('aliento-reto-21-dias.png', dataUrl)
    if (result === 'saved') toast({ tone: 'success', title: 'Imagen guardada' })
    else if (result === 'downloaded') toast({ tone: 'success', title: 'Imagen descargada', body: 'aliento-reto-21-dias.png' })
    else if (result === 'failed') toast({ tone: 'warning', title: 'No se pudo descargar', body: 'Haz clic derecho (o mantén pulsada) la imagen para guardarla.' })
  }

  const copy = async () => {
    try {
      if (!blob || typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) throw new Error('sin portapapeles')
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      toast({ tone: 'success', title: 'Imagen copiada', body: 'Pégala donde quieras compartirla.' })
    } catch {
      toast({ tone: 'warning', title: 'No se pudo copiar', body: 'Este navegador no deja copiar imágenes aquí. Descárgala o guárdala con clic derecho.' })
    }
  }

  return (
    <>
      <ModalHeader title="Compartir mi progreso" description="Una tarjeta sobria con tu reto, lista para redes o para mandarla por chat." onClose={onClose} />
      <div className="grid gap-6 px-6 pb-6 pt-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="overflow-hidden rounded-[22px] bg-bg-sunken shadow-[inset_0_0_0_1px_var(--line)]" style={{ aspectRatio: `${CARD_W} / ${CARD_H}` }}>
          {dataUrl ? (
            <img src={dataUrl} alt={`Tarjeta del reto: día ${summary.dayNumber} de ${summary.days.length}, ${summary.completed} días completados`} className="h-full w-full object-contain" />
          ) : (
            <div className="grid h-full place-items-center text-[13px] text-fg-3">Generando…</div>
          )}
        </div>
        <div className="flex flex-col">
          <p className="text-[13px] font-medium text-fg">Fondo</p>
          <Segmented
            ariaLabel="Fondo de la tarjeta"
            full
            className="mt-2"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'dark', label: 'Oscuro' },
              { value: 'light', label: 'Claro' },
            ]}
          />
          <dl className="mt-5 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-fg-2">Días completados</dt>
              <dd className="font-semibold">{summary.completed}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fg-2">Respiros superados</dt>
              <dd className="font-semibold">{summary.totals.returned}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-fg-2">Racha actual</dt>
              <dd className="font-semibold">{summary.streak} días</dd>
            </div>
          </dl>
          <p className="mt-4 text-[12.5px] leading-snug text-fg-3">PNG de 1080 × 1350 px. No incluye tu nombre ni qué webs evitas.</p>
          <div className="mt-auto flex flex-col gap-2 pt-5">
            <Button variant="cta" size="lg" icon={Download} onClick={download} disabled={!dataUrl}>
              Descargar PNG
            </Button>
            <Button size="lg" icon={Copy} onClick={copy} disabled={!blob}>
              Copiar imagen
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
