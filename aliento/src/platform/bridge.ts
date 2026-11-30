import type { DesktopBridge, InterceptRequest, MenuAction, TrayState } from '../../shared/bridge'

declare global {
  interface Window {
    /** Lo expone electron/preload.cts. No existe en el navegador. */
    aliento?: DesktopBridge
  }
}

const desktop: DesktopBridge | undefined = typeof window !== 'undefined' ? window.aliento : undefined

export type SaveResult = 'saved' | 'downloaded' | 'cancelled' | 'failed'

/**
 * Puente con el sistema. En Electron delega en el proceso principal; en el
 * navegador hace lo equivalente (o nada, si no aplica) para que la interfaz
 * sea exactamente la misma en los dos sitios.
 */
export const bridge = {
  isDesktop: Boolean(desktop?.isDesktop),

  updateTray(state: TrayState) {
    desktop?.updateTray(state)
  },

  openMainWindow(route?: string) {
    if (desktop) desktop.openMainWindow(route)
    else if (route) window.location.hash = route
  },

  hidePopover() {
    desktop?.hidePopover()
  },

  quit() {
    desktop?.quit()
  },

  async saveFile(fileName: string, dataUrl: string): Promise<SaveResult> {
    if (desktop) {
      try {
        return (await desktop.saveFile(fileName, dataUrl)) ? 'saved' : 'cancelled'
      } catch {
        return 'failed'
      }
    }
    try {
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      return 'downloaded'
    } catch {
      return 'failed'
    }
  },

  onMenuAction(cb: (action: MenuAction) => void): () => void {
    return desktop?.onMenuAction(cb) ?? (() => undefined)
  },

  onIntercept(cb: (req: InterceptRequest) => void): () => void {
    return desktop?.onIntercept(cb) ?? (() => undefined)
  },
}
