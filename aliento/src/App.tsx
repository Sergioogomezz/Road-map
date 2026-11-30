import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEngine } from './hooks/useEngine'
import { useRoute, type Route } from './hooks/useHashRoute'
import { useHotkeys } from './hooks/useHotkeys'
import { useThemeSync } from './hooks/useTheme'
import { Backdrop } from './layout/Backdrop'
import { DesktopMenuBar } from './layout/DesktopMenuBar'
import { Header } from './layout/Header'
import { TabBar } from './layout/TabBar'
import { bridge } from './platform/bridge'
import { Toaster } from './ui/Toaster'
import { QuickBlockSheet } from './features/blocks/QuickBlockSheet'
import { ShieldOverlayHost } from './features/blocks/ShieldOverlay'
import { TemplateSheet } from './features/blocks/TemplateSheet'
import { BreathOverlayHost } from './features/breath/BreathOverlay'
import { BreathsView } from './features/breath/BreathsView'
import { ChallengeSheet } from './features/challenge/ChallengeSheet'
import { ChallengeView } from './features/challenge/ChallengeView'
import { ShareDialog } from './features/challenge/ShareDialog'
import { CommandPalette } from './features/command/CommandPalette'
import { ConfirmDialog } from './features/commitment/ConfirmDialog'
import { HomeView } from './features/home/HomeView'
import { MenuBarPopover } from './features/menubar/MenuBarPopover'
import { ProfileView } from './features/profile/ProfileView'
import { RoutineSheet } from './features/routines/RoutineSheet'
import { RoutineView } from './features/routines/RoutineView'
import { ScheduledView } from './features/routines/ScheduledView'
import { SettingsView } from './features/settings/SettingsView'

export function App() {
  const route = useRoute()
  useThemeSync()
  return <MotionConfig reducedMotion="user">{route === 'menubar' ? <MenuBarWindow /> : <MainWindow route={route} />}</MotionConfig>
}

function View({ route }: { route: Exclude<Route, 'menubar'> }) {
  switch (route) {
    case 'rutina':
      return <RoutineView />
    case 'programadas':
      return <ScheduledView />
    case 'reto':
      return <ChallengeView />
    case 'perfil':
      return <ProfileView />
    case 'ajustes':
      return <SettingsView />
    case 'respiros':
      return <BreathsView />
    default:
      return <HomeView />
  }
}

/** Ventana principal: fondo negro con esferas, cabecera, contenido y barra de pestañas flotante. */
function MainWindow({ route }: { route: Exclude<Route, 'menubar'> }) {
  useEngine()
  useHotkeys()
  const [scrolled, setScrolled] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.documentElement.style.setProperty('--menubar-h', bridge.isDesktop ? '0px' : '28px')
  }, [])

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
    setScrolled(false)
  }, [route])

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-bg">
      {!bridge.isDesktop && <DesktopMenuBar />}
      <main className="relative min-h-0 flex-1">
        <Backdrop />
        <div
          ref={scroller}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 12)}
          className="scroll-area absolute inset-0 overflow-y-auto overflow-x-hidden"
        >
          <Header route={route} scrolled={scrolled} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <View route={route} />
            </motion.div>
          </AnimatePresence>
        </div>
        <TabBar route={route} />
      </main>

      <QuickBlockSheet />
      <TemplateSheet />
      <RoutineSheet />
      <ChallengeSheet />
      <CommandPalette />
      <ShareDialog />
      <BreathOverlayHost />
      <ShieldOverlayHost />
      <ConfirmDialog />
      <Toaster />
    </div>
  )
}

/** Ventana del popover de la barra de menú en Electron (ruta #menubar). */
function MenuBarWindow() {
  return (
    <div className="glass-pop h-full overflow-y-auto">
      <MenuBarPopover
        onOpenMain={(route) => bridge.openMainWindow(route)}
        onNewBlock={() => bridge.openMainWindow('new-block')}
        onQuit={() => bridge.quit()}
      />
      <ConfirmDialog />
    </div>
  )
}
