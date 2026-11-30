/**
 * Contrato entre la interfaz (renderer) y el proceso principal de Electron.
 *
 * El preload (electron/preload.cts) lo expone como `window.aliento`. En el
 * navegador no existe y la app usa una implementación web equivalente
 * (src/platform/bridge.ts), así que la interfaz nunca depende de Electron.
 */

/** Lo que muestra el icono de la barra de menú de macOS. */
export interface TrayState {
  /** Texto junto al icono (p. ej. «24:13»). Vacío = solo el icono. */
  title: string
  tooltip: string
  /** Hay un bloqueo en curso: el icono pasa a su variante «activa». */
  active: boolean
}

/** Acciones que llegan desde el menú nativo de la app (⌘N, ⌘K, ⌘1…⌘6, ⌘,). */
export type MenuAction =
  | { type: 'navigate'; route: string }
  | { type: 'new-block' }
  | { type: 'command-palette' }

/**
 * Petición de interceptación. En producción la enviarían la extensión del
 * navegador (webs) o el helper nativo que observa NSWorkspace (apps).
 */
export interface InterceptRequest {
  kind: 'web' | 'app'
  /** Dominio (youtube.com) o bundle id (com.valvesoftware.steam). */
  value: string
}

export interface DesktopBridge {
  readonly isDesktop: true
  readonly platform: string
  updateTray(state: TrayState): void
  openMainWindow(route?: string): void
  hidePopover(): void
  quit(): void
  /** Guarda un archivo (data URL) con el diálogo nativo de macOS. Devuelve false si se cancela. */
  saveFile(fileName: string, dataUrl: string): Promise<boolean>
  onMenuAction(cb: (action: MenuAction) => void): () => void
  onIntercept(cb: (req: InterceptRequest) => void): () => void
}
