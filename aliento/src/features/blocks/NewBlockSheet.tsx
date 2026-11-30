import { useActiveSession } from '../../hooks/useDerived'
import { useUI } from '../../store/ui'
import { Modal, ModalHeader } from '../../ui/Modal'
import { ActiveBlockCard } from './ActiveBlockCard'
import { BlockComposer } from './BlockComposer'

/** Hoja «Nuevo bloqueo», accesible desde la barra lateral, ⌘K, N o el menú. */
export function NewBlockSheet() {
  const open = useUI((s) => s.newBlock)
  const setOpen = useUI((s) => s.setNewBlock)
  const session = useActiveSession()
  return (
    <Modal open={open} onClose={() => setOpen(false)} label="Nuevo bloqueo" width={600}>
      <ModalHeader
        title={session ? 'Ya estás en foco' : 'Nuevo bloqueo'}
        description={session ? 'Solo puede haber un bloqueo a la vez. Puedes ampliarlo o terminarlo.' : 'Quita las distracciones de en medio durante un rato.'}
        onClose={() => setOpen(false)}
      />
      <div className="px-6 pb-6 pt-3">
        {session ? <ActiveBlockCard session={session} compact /> : <BlockComposer variant="sheet" onStarted={() => setOpen(false)} />}
      </div>
    </Modal>
  )
}
