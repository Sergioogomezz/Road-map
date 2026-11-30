import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useEngine } from './hooks/useEngine'
import { useRoute, type Route } from './hooks/useHashRoute'
import { useHotkeys } from './hooks/useHotkeys'
import { useThemeSync } from './hooks/useTheme'
import { DesktopMenuBar } from './layout/DesktopMenuBar'
import { MobileTabBar } from './layout/MobileTabBar'
import { NAV } from './layout/nav'
import { Sidebar } from './layout/Sidebar'
import { Toolbar } from './layout/Toolbar'
import { bridge } from './platform/bridge'
import { Toaster } from './ui/Toaster'
import { BlocksView } from './features/blocks/BlocksView'
import { NewBlockSheet } from './features/blocks/NewBlockSheet'
import { ShieldOverlayHost } from './features/blocks/ShieldOverlay'
import { BreathOverlayHost } from './features/breath/BreathOverlay'
import { BreathsView } from './features/breath/BreathsView'
import { ChallengeView } from './features/challenge/ChallengeView'
import { ShareDialog } from './features/challenge/ShareDialog'
import { CommandPalette } from './features/command/CommandPalette'
import { ConfirmDialog } from './features/commitment/ConfirmDialog'
import { HomeView } from './features/home/HomeView'
import { MenuBarPopover } from './features/menubar/MenuBarPopover'
import { ProfileView } from './features/profile/ProfileView'
import { RoutineEditor } from './features/routines/RoutineEditor'
import { RoutinesView } from './features/routines/RoutinesView'

export function App() {
  const route = useRoute()
  useThemeSync()
  return <MotionConfig reducedMotion="user">{route === 'menubar' ? <MenuBarWindow /> : <MainWindow route={route} />}</MotionConfig>
}

function View({ route }: { route: Route }) {
  switch (route) {
    case 'respiros':
      return <BreathsView />
    case 'bloqueos':
      return <BlocksView />
    case 'rutinas':
      return <RoutinesView />
    case 'reto':
      return <ChallengeView />
    case 'perfil':
      return <ProfileView />
    default:
      return <HomeView />
  }
}

/** Ventana principal: barra lateral translúcida + área de contenido amplia. */
function MainWindow({ route }: { route: Route }) {
  useEngine()
  useHotkeys()
  const [scrolled, setScrolled] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const nav = NAV.find((n) => n.route === route) ?? NAV[0]

  useEffect(() => {
    document.documentElement.style.setProperty('--menubar-h', bridge.isDesktop ? '0px' : '28px')
  }, [])

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
    setScrolled(false)
  }, [route])

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      {!bridge.isDesktop && <div className="wallpaper absolute inset-0" aria-hidden />}
      {!bridge.isDesktop && <DesktopMenuBar />}
      <div className="relative flex min-h-0 flex-1">
        <Sidebar />
        <main className="relative flex min-w-0 flex-1 flex-col bg-bg">
          <Toolbar title={nav.label} scrolled={scrolled} />
          <div
            ref={scroller}
            onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 24)}
            className="scroll-area min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={route}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
              >
                <View route={route} />
              </motion.div>
            </AnimatePresence>
          </div>
          <MobileTabBar />
        </main>
      </div>

      <NewBlockSheet />
      <CommandPalette />
      <RoutineEditor />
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
