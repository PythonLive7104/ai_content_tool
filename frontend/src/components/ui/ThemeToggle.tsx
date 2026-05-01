import { MoonIcon, SunIcon } from '@heroicons/react/24/outline'
import clsx from 'clsx'

import { useThemeStore } from '../../store/themeStore'

export function ThemeToggle({ className }: { className?: string }) {
  const mode = useThemeStore((s) => s.mode)
  const toggle = useThemeStore((s) => s.toggle)
  const isDark = mode === 'dark'

  return (
    <button
      type="button"
      onClick={() => toggle()}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className={clsx(
        'rounded-full border border-zinc-200 p-2 text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900',
        className,
      )}
    >
      {isDark ? <SunIcon className="h-5 w-5 shrink-0" aria-hidden /> : <MoonIcon className="h-5 w-5 shrink-0" aria-hidden />}
    </button>
  )
}
