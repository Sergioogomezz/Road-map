import { CHALLENGES } from '../../domain/catalog'
import { distractingTargets } from '../../domain/logic'
import type { DetoxChallengeId } from '../../domain/types'
import { useActiveSession, useChallenge } from '../../hooks/useDerived'
import { navigate } from '../../hooks/useHashRoute'
import { useApp } from '../../store/app'
import { useUI } from '../../store/ui'
import { Button } from '../../ui/Button'
import { Laurel } from '../../ui/Laurel'
import { Modal } from '../../ui/Modal'
import { startDetoxChallenge } from '../actions'

/** Hoja para empezar un reto: desconexión de 24/48 h o hábito de 7, 21 o 30 días. */
export function ChallengeSheet() {
  const id = useUI((s) => s.challengeSheet)
  const close = () => useUI.getState().setChallengeSheet(null)
  return (
    <Modal open={Boolean(id)} onClose={close} label="Empezar reto" width={520}>
      {id && <Body id={id} onClose={close} />}
    </Modal>
  )
}

function Body({ id, onClose }: { id: string; onClose: () => void }) {
  const def = CHALLENGES.find((c) => c.id === id)
  const targets = useApp((s) => s.targets)
  const challenge = useApp((s) => s.challenge)
  const restart = useApp((s) => s.restartChallenge)
  const commitment = useApp((s) => s.prefs.commitmentMode)
  const cooldown = useApp((s) => s.prefs.cooldownSeconds)
  const toast = useUI((s) => s.toast)
  const session = useActiveSession()
  const summary = useChallenge()
  if (!def) return null
  const apps = distractingTargets(targets).length

  return (
    <div className="px-5 pb-6 pt-6 text-center sm:px-7">
      <div className="flex items-center justify-center gap-2 text-gold">
        <Laurel side="left" size={60} />
        <span className="text-[30px] font-bold text-fg">{def.label}</span>
        <Laurel side="right" size={60} />
      </div>
      <p className="mx-auto mt-3 max-w-[38ch] text-[17px] text-fg-2">{def.description}</p>

      {def.kind === 'detox' ? (
        <>
          <ul className="surface mx-auto mt-6 space-y-2 rounded-[24px] p-5 text-left text-[15px] text-fg-2">
            <li>
              Bloquearemos <span className="font-semibold text-fg">{apps} apps improductivas</span> durante {def.hours} horas.
            </li>
            <li>Sin respiros ni descansos: es un bloqueo estricto.</li>
            <li>Si quieres salir antes, tendrás que esperar {cooldown} s y escribir una frase{commitment ? '' : ' (aunque no tengas el modo compromiso)'}.</li>
          </ul>
          <Button
            variant="cta"
            size="xl"
            className="mt-6 w-full"
            disabled={Boolean(session)}
            onClick={() => {
              if (startDetoxChallenge(def.id as DetoxChallengeId)) {
                onClose()
                navigate('rutina')
              }
            }}
          >
            {session ? 'Termina antes tu bloqueo actual' : `Empezar reto de ${def.label.toLowerCase()}`}
          </Button>
        </>
      ) : (
        <>
          <div className="surface mx-auto mt-6 rounded-[24px] p-5 text-left text-[15px] text-fg-2">
            <p>
              Cada día cuenta si superas <span className="font-semibold text-fg">{challenge.goal.breaths} respiros</span> o completas{' '}
              <span className="font-semibold text-fg">{challenge.goal.focusMinutes} min de foco</span>.
            </p>
            {!summary.finished && summary.dayNumber >= 1 && (
              <p className="mt-2">
                Tu reto actual de {challenge.lengthDays} días (día {summary.dayNumber}, {summary.completed} completados) se cerrará. Tu historial se queda.
              </p>
            )}
          </div>
          <Button
            variant="cta"
            size="xl"
            className="mt-6 w-full"
            onClick={() => {
              restart(def.days)
              toast({ tone: 'success', title: `Reto de ${def.label.toLowerCase()} en marcha`, body: 'Hoy es el día 1. Un respiro cada vez.' })
              onClose()
              navigate('reto')
            }}
          >
            Empezar reto de {def.label.toLowerCase()}
          </Button>
        </>
      )}
      <button type="button" onClick={onClose} className="tap mt-2 w-full rounded-full py-3 text-[17px] font-semibold hover:bg-hover">
        Cancelar
      </button>
    </div>
  )
}
