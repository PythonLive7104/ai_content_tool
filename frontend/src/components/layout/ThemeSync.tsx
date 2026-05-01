import { useLayoutEffect } from 'react'

import { useThemeStore } from '../../store/themeStore'

export function ThemeSync() {
  const mode = useThemeStore((s) => s.mode)

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', mode === 'dark')
  }, [mode])

  return null
}
