import {
  Bars3Icon,
  BellIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline'
import clsx from 'clsx'
import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'

import { Button } from '../ui/Button'
import { ThemeToggle } from '../ui/ThemeToggle'
import { useAuthStore } from '../../store/authStore'

const nav = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/content', label: 'Content' },
  { to: '/campaigns', label: 'Campaigns' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/settings', label: 'Settings' },
]

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const logout = useAuthStore((s) => s.logout)
  const user = useAuthStore((s) => s.user)

  const sidebarWidth = collapsed ? 'lg:w-[76px]' : 'lg:w-60'

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#121212]">
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-zinc-200 bg-white/95 backdrop-blur transition-all duration-200 dark:border-zinc-900 dark:bg-[#161616]/98',
          sidebarWidth,
          mobileOpen ? 'w-60 translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex items-center justify-between px-4 py-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              to="/"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none ring-indigo-500/0 transition hover:bg-zinc-100/80 focus-visible:ring-2 dark:hover:bg-zinc-900/80"
              aria-label="ContentPilot — back to landing"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-semibold text-white shadow-soft">
                CP
              </span>
              {!collapsed ? (
                <div className="min-w-0 animate-fade-in">
                  <div className="text-sm font-semibold text-zinc-900 dark:text-white">ContentPilot</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">AI workspace</div>
                </div>
              ) : null}
            </Link>
          </div>
          <button
            type="button"
            className="hidden rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 lg:inline-flex"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRightIcon className="h-5 w-5" /> : <ChevronLeftIcon className="h-5 w-5" />}
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 pb-6">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white',
                  collapsed && 'flex justify-center px-2 text-[11px]',
                )
              }
            >
              {!collapsed ? item.label : item.label.slice(0, 2)}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div
        className={clsx(
          'flex min-h-screen min-w-0 flex-1 flex-col transition-[margin] duration-200 lg:ml-60',
          collapsed && 'lg:ml-[76px]',
        )}
      >
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-zinc-200 bg-white/85 px-4 py-3 backdrop-blur dark:border-zinc-900 dark:bg-[#161616]/90">
          <button
            type="button"
            className="rounded-lg border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Bars3Icon className="h-5 w-5" />
          </button>

          <div className="relative hidden max-w-xl flex-1 md:block">
            <input
              placeholder="Search content, campaigns, people…"
              className="w-full rounded-full border border-zinc-200 bg-zinc-50 px-4 py-2 text-sm text-zinc-900 outline-none ring-indigo-500/30 transition focus:border-indigo-400 focus:ring-2 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              className="rounded-full border border-zinc-200 p-2 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              aria-label="Notifications"
            >
              <BellIcon className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 rounded-full border border-zinc-200 px-2 py-1 text-sm dark:border-zinc-800">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-100">
                {(user?.first_name?.[0] ?? user?.email?.[0] ?? '?').toUpperCase()}
              </div>
              <div className="hidden text-left leading-tight sm:block">
                <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                  {user?.first_name || user?.email}
                </div>
                <div className="text-[11px] text-zinc-500 capitalize">{user?.role}</div>
              </div>
            </div>
            <Button variant="outline" className="text-xs" type="button" onClick={() => logout()}>
              Log out
            </Button>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-8 lg:px-10">
          <Outlet />
        </main>
      </div>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}
    </div>
  )
}
