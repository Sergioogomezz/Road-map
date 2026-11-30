import { create } from 'zustand'
import type { ID, ResolvedBreath } from '../domain/types'
import { uid } from '../lib/id'

export type BreathContext = 'attempt' | 'reminder' | 'timeup' | 'preview'

export type Overlay =
  | { kind: 'breath'; key: string; targetId: ID; context: BreathContext; breath: ResolvedBreath; attempt: number }
  | { kind: 'shield'; key: string; targetId: ID }

export interface ConfirmRequest {
  /** simple: confirmación normal. commitment: enfriamiento + frase (modo compromiso). */
  variant: 'simple' | 'commitment'
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
}

export type ToastTone = 'neutral' | 'success' | 'focus' | 'warning'

export interface Toast {
  id: string
  title: string
  body?: string
  tone: ToastTone
  action?: { label: string; run: () => void }
}

interface UIState {
  overlay: Overlay | null
  palette: boolean
  newBlock: boolean
  menubar: boolean
  share: boolean
  /** null = cerrado; { id: null } = nueva rutina. */
  routineEditor: { id: ID | null } | null
  /** Plantilla de bloqueo rápido en edición ({ id: null } = nueva). */
  templateEditor: { id: ID | null } | null
  /** Reto a punto de empezar (hoja de confirmación). */
  challengeSheet: string | null
  confirm: ConfirmRequest | null
  toasts: Toast[]
  showOverlay(o: Overlay extends infer T ? (T extends { key: string } ? Omit<T, 'key'> : never) : never): void
  closeOverlay(): void
  setPalette(open: boolean): void
  setNewBlock(open: boolean): void
  setMenubar(open: boolean): void
  setShare(open: boolean): void
  setRoutineEditor(v: { id: ID | null } | null): void
  setTemplateEditor(v: { id: ID | null } | null): void
  setChallengeSheet(id: string | null): void
  askConfirm(req: ConfirmRequest): void
  closeConfirm(): void
  toast(t: Omit<Toast, 'id' | 'tone'> & { tone?: ToastTone }): void
  dismissToast(id: string): void
}

export const useUI = create<UIState>()((set) => ({
  overlay: null,
  palette: false,
  newBlock: false,
  menubar: false,
  share: false,
  routineEditor: null,
  templateEditor: null,
  challengeSheet: null,
  confirm: null,
  toasts: [],
  showOverlay: (o) => set({ overlay: { ...o, key: uid() } as Overlay, palette: false, menubar: false, newBlock: false }),
  closeOverlay: () => set({ overlay: null }),
  setPalette: (palette) => set({ palette, menubar: false }),
  setNewBlock: (newBlock) => set({ newBlock, palette: false, menubar: false }),
  setMenubar: (menubar) => set({ menubar }),
  setShare: (share) => set({ share }),
  setRoutineEditor: (routineEditor) => set({ routineEditor }),
  setTemplateEditor: (templateEditor) => set({ templateEditor }),
  setChallengeSheet: (challengeSheet) => set({ challengeSheet }),
  askConfirm: (confirm) => set({ confirm, palette: false, menubar: false }),
  closeConfirm: () => set({ confirm: null }),
  toast: (t) => set((s) => ({ toasts: [...s.toasts.slice(-3), { tone: 'neutral', ...t, id: uid() }] })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

export const getUI = () => useUI.getState()
