import clsx from 'clsx'
import type { HTMLAttributes } from 'react'

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        'rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-soft transition-colors dark:border-zinc-800 dark:bg-[#161616]',
        className,
      )}
      {...props}
    />
  )
}
