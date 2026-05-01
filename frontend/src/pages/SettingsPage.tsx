import { useMutation } from '@tanstack/react-query'
import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { api } from '../services/api'
import { useAuthStore } from '../store/authStore'
import type { ThemeMode } from '../store/themeStore'
import { useThemeStore } from '../store/themeStore'

type PlanSlug = 'starter' | 'growth' | 'enterprise'

const PLAN_DETAILS: Record<
  PlanSlug,
  { name: string; price: string; blurb: string; bullets: string[]; upgradeLabel: string }
> = {
  starter: {
    name: 'Starter',
    price: '$49 / month',
    blurb: 'Core AI drafts, email alerts, and collaboration for compact teams.',
    bullets: ['5 seats', 'Core AI drafts', 'Email alerts'],
    upgradeLabel: 'Upgrade plan',
  },
  growth: {
    name: 'Growth',
    price: '$129 / month',
    blurb: 'Production-grade drafting, approvals, and analytics alignment.',
    bullets: ['Unlimited drafts', 'Approval flows', 'Analytics pack'],
    upgradeLabel: 'Upgrade to Enterprise',
  },
  enterprise: {
    name: 'Enterprise',
    price: 'Custom pricing',
    blurb: 'Security roadmap, multi-brand workspaces, dedicated success partnership.',
    bullets: ['SSO roadmap', 'Multi-brand', 'Dedicated success'],
    upgradeLabel: 'Review pricing',
  },
}

function normalizePlanSlug(prefs: Record<string, unknown> | undefined): PlanSlug {
  const raw = typeof prefs?.plan === 'string' ? prefs.plan.toLowerCase() : 'starter'
  if (raw === 'growth') return 'growth'
  if (raw === 'enterprise') return 'enterprise'
  return 'starter'
}

const pricingLocation = { pathname: '/', hash: '#pricing' } as const

const upgradeLinkClass = clsx(
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-soft transition-colors',
  'bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500',
  'dark:bg-indigo-500 dark:hover:bg-indigo-400',
)

export function SettingsPage() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const mode = useThemeStore((s) => s.mode)
  const setMode = useThemeStore((s) => s.setMode)

  const [emailNotifs, setEmailNotifs] = useState(true)

  useEffect(() => {
    const prefs = user?.preferences as { theme?: ThemeMode; email_notifications?: boolean } | undefined
    if (prefs?.theme) setMode(prefs.theme)
    if (typeof prefs?.email_notifications === 'boolean') setEmailNotifs(prefs.email_notifications)
  }, [user, setMode])

  const savePrefs = useMutation({
    mutationFn: async () => {
      const nextPrefs = {
        ...(user?.preferences ?? {}),
        theme: mode,
        email_notifications: emailNotifs,
      }
      await api.patch('/api/users/me/preferences/', { preferences: nextPrefs })
      if (user) setUser({ ...user, preferences: nextPrefs })
    },
  })

  const prefsRecord = user?.preferences as Record<string, unknown> | undefined
  const planSlug = normalizePlanSlug(prefsRecord)
  const plan = PLAN_DETAILS[planSlug]

  return (
    <div className="mx-auto max-w-3xl space-y-8 animate-fade-in">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Workspace</p>
        <h1 className="mt-2 text-3xl font-semibold text-zinc-900 dark:text-white">Settings</h1>
      </div>

      <Card className="space-y-5 border-indigo-200/60 bg-gradient-to-br from-white to-indigo-50/50 dark:border-indigo-500/25 dark:from-[#161616] dark:to-indigo-950/25">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Plan &amp; billing</h3>
            <p className="max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
              You’re on <span className="font-semibold text-zinc-900 dark:text-white">{plan.name}</span>. Compare tiers
              anytime — checkout wiring can plug in when you connect Stripe.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
            Current plan
          </span>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white/90 p-5 dark:border-zinc-800 dark:bg-[#141414]/90">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="text-2xl font-semibold tabular-nums text-zinc-900 dark:text-white">{plan.price}</div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{plan.blurb}</p>
          </div>
          <ul className="mt-4 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
            {plan.bullets.map((b) => (
              <li key={b}>• {b}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to={pricingLocation} className={upgradeLinkClass}>
            {plan.upgradeLabel}
          </Link>
          <span className="text-xs text-zinc-500 dark:text-zinc-500">
            Opens the public pricing section on the marketing site.
          </span>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Profile</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Name</label>
            <Input readOnly value={`${user?.first_name ?? ''}`.trim()} />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Email</label>
            <Input readOnly value={user?.email ?? ''} />
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Appearance</h3>
        <div className="flex flex-wrap gap-3">
          {(['light', 'dark'] as ThemeMode[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setMode(option)}
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ring-1 transition ${
                mode === option
                  ? 'bg-indigo-600 text-white ring-indigo-500'
                  : 'bg-white text-zinc-700 ring-zinc-200 hover:bg-zinc-50 dark:bg-[#181818] dark:text-zinc-200 dark:ring-zinc-800'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">Notifications</h3>
        <label className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
          <input type="checkbox" checked={emailNotifs} onChange={(e) => setEmailNotifs(e.target.checked)} />
          Email notifications for approvals & reminders
        </label>
        <Button type="button" disabled={savePrefs.isPending} onClick={() => savePrefs.mutate()}>
          {savePrefs.isPending ? 'Saving…' : 'Save preferences'}
        </Button>
      </Card>
    </div>
  )
}
