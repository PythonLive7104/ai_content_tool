import clsx from 'clsx'
import type { InputHTMLAttributes } from 'react'

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={clsx(
        'w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 shadow-inner outline-none ring-indigo-500/40 transition placeholder:text-zinc-400 focus:border-indigo-400 focus:ring-2 dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100 dark:placeholder:text-zinc-600',
        className,
      )}
      {...props}
    />
  )
}
