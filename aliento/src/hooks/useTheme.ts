import { useEffect } from 'react'
import { useApp } from '../store/app'
import type { ThemePref } from '../domain/types'

function resolve(theme: ThemePref): 'dark' | 'light' {
  if (theme !== 'system') return theme
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Lleva el tema y el acento de las preferencias al elemento raíz. */
export function useThemeSync() {
  const theme = useApp((s) => s.prefs.theme)
  const accent = useApp((s) => s.prefs.accent)

  useEffect(() => {
    const root = document.documentElement
    const apply = () => {
      const resolved = resolve(theme)
      root.setAttribute('data-theme', resolved)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#0B0B0C' : '#F2F2F7')
    }
    apply()
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-accent', accent)
  }, [accent])
}
