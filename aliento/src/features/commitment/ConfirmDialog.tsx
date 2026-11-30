import { useEffect, useState } from 'react'
import { Hourglass, Lock } from 'lucide-react'
import { useApp } from '../../store/app'
import { useUI, type ConfirmRequest } from '../../store/ui'
import { normalizeText } from '../../lib/duration'
import { Button } from '../../ui/Button'
import { Modal } from '../../ui/Modal'
import { ProgressRing } from '../../ui/ProgressRing'

/** Confirmaciones de la app. Con el modo compromiso, exige enfriamiento y frase. */
export function ConfirmDialog() {
  const req = useUI((s) => s.confirm)
  const close = useUI((s) => s.closeConfirm)
  return (
    <Modal open={Boolean(req)} onClose={close} label={req?.title ?? 'Confirmar'} width={440} placement="center" z={90}>
      {req && (req.variant === 'commitment' ? <CommitmentBody req={req} onClose={close} /> : <SimpleBody req={req} onClose={close} />)}
    </Modal>
  )
}

function SimpleBody({ req, onClose }: { req: ConfirmRequest; onClose: () => void }) {
  return (
    <div className="p-6">
      <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{req.title}</h2>
      <p className="mt-2 text-[14px] leading-relaxed text-fg-2">{req.body}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" size="lg" onClick={onClose} data-autofocus>
          {req.cancelLabel}
        </Button>
        <Button
          variant="danger"
          size="lg"
          onClick={() => {
            onClose()
            req.onConfirm()
          }}
        >
          {req.confirmLabel}
        </Button>
      </div>
    </div>
  )
}

function CommitmentBody({ req, onClose }: { req: ConfirmRequest; onClose: () => void }) {
  const cooldown = useApp((s) => s.prefs.cooldownSeconds)
  const phrase = useApp((s) => s.prefs.commitmentPhrase)
  const [left, setLeft] = useState(cooldown)
  const [typed, setTyped] = useState('')
  const [pasted, setPasted] = useState(false)

  useEffect(() => {
    const started = Date.now()
    const id = window.setInterval(() => {
      const remaining = Math.max(0, cooldown - Math.floor((Date.now() - started) / 1000))
      setLeft(remaining)
      if (remaining === 0) window.clearInterval(id)
    }, 250)
    return () => window.clearInterval(id)
  }, [cooldown])

  const ready = left === 0
  const matches = normalizeText(typed).replace(/\s+/g, ' ') === normalizeText(phrase).replace(/\s+/g, ' ')

  return (
    <div className="p-6">
      <div className="flex items-start gap-3.5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-danger-soft text-danger-text">
          <Lock size={18} />
        </span>
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{req.title}</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-fg-2">{req.body}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-4 rounded-[14px] bg-hover p-4">
        <ProgressRing value={1 - left / cooldown} size={56} stroke={4} instant barClassName="stroke-accent transition-[stroke-dashoffset] duration-300 ease-linear">
          {ready ? <Hourglass size={18} className="text-accent-text" /> : <span className="text-[17px] font-semibold tabular-nums">{left}</span>}
        </ProgressRing>
        <p className="text-[13.5px] leading-snug text-fg-2">
          {ready
            ? 'Ya ha pasado la pausa. Si sigues queriendo, escribe la frase.'
            : 'Respira. Si dentro de unos segundos sigues queriendo salir, podrás hacerlo.'}
        </p>
      </div>

      <div className={ready ? 'mt-5' : 'pointer-events-none mt-5 opacity-40'} aria-disabled={!ready}>
        <label htmlFor="commitment-phrase" className="text-[13px] font-medium text-fg">
          Escribe la frase para confirmar
        </label>
        <p className="mt-1 select-none text-[13.5px] italic text-fg-2">«{phrase}»</p>
        <input
          id="commitment-phrase"
          className="field mt-2"
          value={typed}
          disabled={!ready}
          autoComplete="off"
          spellCheck={false}
          placeholder="Escríbela, sin copiar y pegar"
          onChange={(e) => setTyped(e.target.value)}
          onPaste={(e) => {
            e.preventDefault()
            setPasted(true)
          }}
        />
        {pasted && <p className="mt-1.5 text-[12.5px] text-fg-3">Aquí no se puede pegar: escribirla es parte del compromiso.</p>}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="danger"
          size="lg"
          disabled={!ready || !matches}
          onClick={() => {
            onClose()
            req.onConfirm()
          }}
        >
          {req.confirmLabel}
        </Button>
        <Button variant="primary" size="lg" onClick={onClose} data-autofocus>
          {req.cancelLabel}
        </Button>
      </div>
    </div>
  )
}
