/**
 * Puente seguro entre la interfaz y el proceso principal: expone
 * `window.aliento` con el contrato de shared/bridge.d.ts y nada más.
 */
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import type { DesktopBridge, InterceptRequest, MenuAction, TrayState } from '../shared/bridge'

function listen<T>(channel: string, cb: (payload: T) => void): () => void {
  const handler = (_e: IpcRendererEvent, payload: T) => cb(payload)
  ipcRenderer.on(channel, handler)
  return () => {
    ipcRenderer.removeListener(channel, handler)
  }
}

const api: DesktopBridge = {
  isDesktop: true,
  platform: process.platform,
  updateTray: (state: TrayState) => ipcRenderer.send('tray:update', state),
  openMainWindow: (route?: string) => ipcRenderer.send('app:open-main', route),
  hidePopover: () => ipcRenderer.send('popover:hide'),
  quit: () => ipcRenderer.send('app:quit'),
  saveFile: (fileName: string, dataUrl: string) => ipcRenderer.invoke('file:save', fileName, dataUrl) as Promise<boolean>,
  onMenuAction: (cb: (action: MenuAction) => void) => listen('menu:action', cb),
  onIntercept: (cb: (req: InterceptRequest) => void) => listen('intercept', cb),
}

contextBridge.exposeInMainWorld('aliento', api)
