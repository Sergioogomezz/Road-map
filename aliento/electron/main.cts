/**
 * Proceso principal de Aliento para macOS.
 *
 * - Ventana principal con barra de título integrada (semáforo nativo) y
 *   vibrancia de barra lateral.
 * - Icono en la barra de menú con la cuenta atrás del bloqueo (cifras
 *   monoespaciadas) y un popover compacto (la misma interfaz en #menubar).
 * - Menú nativo en castellano con ⌘N, ⌘K, ⌘1…⌘6 y ⌘,.
 * - Punto de entrada local para la interceptación real (extensión del
 *   navegador o helper nativo): POST http://127.0.0.1:47615/intercept
 */
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, screen, shell, Tray, type MenuItemConstructorOptions } from 'electron'
import { writeFile } from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import type { InterceptRequest, MenuAction, TrayState } from '../shared/bridge'

const DEV_URL = process.env.VITE_DEV_SERVER_URL
const ROOT = path.join(__dirname, '..')
const PRELOAD = path.join(__dirname, 'preload.cjs')
const INTERCEPT_PORT = 47615

let mainWindow: BrowserWindow | null = null
let popover: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false

const webPreferences = { preload: PRELOAD, contextIsolation: true, nodeIntegration: false, sandbox: true }

function load(win: BrowserWindow, hash: string) {
  if (DEV_URL) void win.loadURL(`${DEV_URL}#${hash}`)
  else void win.loadFile(path.join(ROOT, 'dist', 'index.html'), { hash })
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 940,
    minHeight: 620,
    title: 'Aliento',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 19, y: 19 },
    vibrancy: 'sidebar',
    visualEffectState: 'followWindow',
    backgroundColor: '#00000000',
    show: false,
    webPreferences,
  })
  load(mainWindow, 'inicio')
  mainWindow.once('ready-to-show', () => mainWindow?.show())
  // Cerrar la ventana no cierra la app: sigue en la barra de menú y el motor de bloqueos sigue en marcha.
  mainWindow.on('close', (e) => {
    if (quitting) return
    e.preventDefault()
    mainWindow?.hide()
  })
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url)
    return { action: 'deny' }
  })
}

function createPopover() {
  popover = new BrowserWindow({
    width: 340,
    height: 568,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    transparent: true,
    vibrancy: 'popover',
    visualEffectState: 'active',
    hasShadow: true,
    roundedCorners: true,
    webPreferences,
  })
  load(popover, 'menubar')
  popover.on('blur', () => popover?.hide())
}

function showMain() {
  if (!mainWindow) createMainWindow()
  mainWindow?.show()
  mainWindow?.focus()
}

function send(action: MenuAction) {
  showMain()
  mainWindow?.webContents.send('menu:action', action)
}

function togglePopover() {
  if (!tray || !popover) return
  if (popover.isVisible()) {
    popover.hide()
    return
  }
  const trayBounds = tray.getBounds()
  const { width } = popover.getBounds()
  const { workArea } = screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y })
  const x = Math.round(Math.min(Math.max(trayBounds.x + trayBounds.width / 2 - width / 2, workArea.x + 8), workArea.x + workArea.width - width - 8))
  const y = Math.round(trayBounds.y + trayBounds.height + 6)
  popover.setPosition(x, y, false)
  popover.show()
  popover.focus()
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(ROOT, 'electron', 'assets', 'trayTemplate.png'))
  icon.setTemplateImage(true)
  tray = new Tray(icon)
  tray.setToolTip('Aliento')
  tray.on('click', togglePopover)
  tray.on('right-click', () =>
    tray?.popUpContextMenu(
      Menu.buildFromTemplate([
        { label: 'Abrir Aliento', click: showMain },
        { label: 'Nuevo bloqueo…', click: () => send({ type: 'new-block' }) },
        { type: 'separator' },
        { label: 'Salir de Aliento', click: () => app.quit() },
      ]),
    ),
  )
}

function buildMenu() {
  const go = (label: string, route: string, accelerator: string): MenuItemConstructorOptions => ({
    label,
    accelerator,
    click: () => send({ type: 'navigate', route }),
  })
  const template: MenuItemConstructorOptions[] = [
    {
      label: 'Aliento',
      submenu: [
        { role: 'about', label: 'Acerca de Aliento' },
        { type: 'separator' },
        { label: 'Preferencias…', accelerator: 'Cmd+,', click: () => send({ type: 'navigate', route: 'perfil' }) },
        { type: 'separator' },
        { role: 'hide', label: 'Ocultar Aliento' },
        { role: 'hideOthers', label: 'Ocultar otros' },
        { role: 'unhide', label: 'Mostrar todo' },
        { type: 'separator' },
        { role: 'quit', label: 'Salir de Aliento' },
      ],
    },
    {
      label: 'Archivo',
      submenu: [
        { label: 'Nuevo bloqueo…', accelerator: 'Cmd+N', click: () => send({ type: 'new-block' }) },
        { label: 'Lanzador rápido', accelerator: 'Cmd+K', click: () => send({ type: 'command-palette' }) },
        { type: 'separator' },
        { role: 'close', label: 'Cerrar ventana' },
      ],
    },
    {
      label: 'Edición',
      submenu: [
        { role: 'undo', label: 'Deshacer' },
        { role: 'redo', label: 'Rehacer' },
        { type: 'separator' },
        { role: 'cut', label: 'Cortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Pegar' },
        { role: 'selectAll', label: 'Seleccionar todo' },
      ],
    },
    {
      label: 'Ver',
      submenu: [
        go('Inicio', 'inicio', 'Cmd+1'),
        go('Respiros', 'respiros', 'Cmd+2'),
        go('Bloqueos', 'bloqueos', 'Cmd+3'),
        go('Rutinas', 'rutinas', 'Cmd+4'),
        go('Reto 21 días', 'reto', 'Cmd+5'),
        go('Perfil', 'perfil', 'Cmd+6'),
        { type: 'separator' },
        { role: 'togglefullscreen', label: 'Pantalla completa' },
        ...(DEV_URL ? [{ role: 'toggleDevTools' as const, label: 'Herramientas de desarrollo' }] : []),
      ],
    },
    { label: 'Ventana', role: 'windowMenu' },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

/**
 * Punto de entrada local para la interceptación real. Solo acepta POST desde
 * 127.0.0.1 con la cabecera `x-aliento-client`: una web cualquiera no puede
 * mandarla sin una petición CORS previa, que aquí no se responde.
 */
function startInterceptServer() {
  const server = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== '/intercept' || !req.headers['x-aliento-client']) {
      res.writeHead(404).end()
      return
    }
    let body = ''
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString('utf8')
      if (body.length > 2048) req.destroy()
    })
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body) as Partial<InterceptRequest>
        if ((parsed.kind === 'web' || parsed.kind === 'app') && typeof parsed.value === 'string' && parsed.value.length < 256) {
          showMain()
          mainWindow?.webContents.send('intercept', { kind: parsed.kind, value: parsed.value } satisfies InterceptRequest)
          res.writeHead(204).end()
          return
        }
      } catch {
        /* cuerpo no válido */
      }
      res.writeHead(400).end()
    })
  })
  server.on('error', (err) => console.warn('[aliento] No se pudo abrir el puerto de interceptación:', err.message))
  server.listen(INTERCEPT_PORT, '127.0.0.1')
}

ipcMain.on('tray:update', (_e, state: TrayState) => {
  if (!tray) return
  tray.setTitle(state.title ? ` ${state.title}` : '', { fontType: 'monospacedDigit' })
  tray.setToolTip(state.tooltip)
})

ipcMain.on('app:open-main', (_e, route?: string) => {
  popover?.hide()
  if (route === 'new-block') send({ type: 'new-block' })
  else if (route) send({ type: 'navigate', route })
  else showMain()
})

ipcMain.on('popover:hide', () => popover?.hide())

ipcMain.on('app:quit', () => app.quit())

ipcMain.handle('file:save', async (_e, fileName: string, dataUrl: string) => {
  const parent = BrowserWindow.getFocusedWindow() ?? mainWindow
  const options = { defaultPath: path.join(app.getPath('downloads'), path.basename(fileName)) }
  const { canceled, filePath } = parent ? await dialog.showSaveDialog(parent, options) : await dialog.showSaveDialog(options)
  if (canceled || !filePath) return false
  const comma = dataUrl.indexOf(',')
  const meta = dataUrl.slice(0, comma)
  const data = dataUrl.slice(comma + 1)
  const buffer = meta.includes(';base64') ? Buffer.from(data, 'base64') : Buffer.from(decodeURIComponent(data), 'utf8')
  await writeFile(filePath, buffer)
  return true
})

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', showMain)
  app.on('before-quit', () => {
    quitting = true
  })
  app.whenReady().then(() => {
    buildMenu()
    createMainWindow()
    createPopover()
    createTray()
    startInterceptServer()
    app.on('activate', showMain)
  })
  // En macOS la app sigue viva en la barra de menú aunque no haya ventanas.
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
