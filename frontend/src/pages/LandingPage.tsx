import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { useEnsureProfile } from '../hooks/useEnsureProfile'
import { useAuthStore } from '../store/authStore'

const features = [
  {
    title: 'Brand-aware drafts',
    desc: 'Generate posts tuned to tone, audience, and channel constraints.',
    icon: '✶',
  },
  {
    title: 'Unified workflows',
    desc: 'Draft, approve, schedule, and analyze without jumping tools.',
    icon: '◇',
  },
  {
    title: 'Collaboration-ready',
    desc: 'Managers approve; admins govern billing and organization settings.',
    icon: '◎',
  },
  {
    title: 'Performance clarity',
    desc: 'Dashboard KPIs surface engagement trends and publishing throughput.',
    icon: '◆',
  },
  {
    title: 'Operational rigor',
    desc: 'JWT sessions with rotation, audit-friendly notifications, Redis-ready backend.',
    icon: '▣',
  },
  {
    title: 'Platform polish',
    desc: 'Dark mode, keyboard-friendly layouts, WCAG-aware contrast defaults.',
    icon: '◐',
  },
]

export function LandingPage() {
  const location = useLocation()
  const access = useAuthStore((s) => s.access)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)

  const [persistReady, setPersistReady] = useState(() => useAuthStore.persist.hasHydrated())

  useEnsureProfile()

  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      setPersistReady(true)
      return
    }
    const unsub = useAuthStore.persist.onFinishHydration(() => setPersistReady(true))
    const deadline = window.setTimeout(() => setPersistReady(true), 3000)
    return () => {
      unsub()
      window.clearTimeout(deadline)
    }
  }, [])

  const signedIn = persistReady && Boolean(access)

  const displayLabel =
    [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
    user?.email ||
    'Signed in'

  const initials = signedIn
    ? (user?.first_name?.[0] ?? user?.email?.[0] ?? '?').toUpperCase()
    : ''

  useEffect(() => {
    if (location.hash !== '#pricing') return
    requestAnimationFrame(() => {
      document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [location.hash, location.key])

  return (
    <div className="bg-white dark:bg-[#121212]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-xl outline-none ring-indigo-500/0 transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label="ContentPilot AI — home"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-semibold text-white shadow-soft">
            CP
          </div>
          <span className="text-sm font-semibold text-zinc-900 dark:text-white">ContentPilot AI</span>
        </Link>
        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <ThemeToggle />
          {!persistReady ? (
            <div
              className="h-9 w-44 animate-pulse rounded-lg bg-zinc-200 dark:bg-zinc-800"
              aria-hidden
            />
          ) : signedIn ? (
            <>
              <span
                className="hidden max-w-[11rem] truncate text-right text-xs font-medium text-zinc-600 md:inline dark:text-zinc-400"
                title={displayLabel}
              >
                Signed in as <span className="text-zinc-900 dark:text-zinc-200">{displayLabel}</span>
              </span>
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-100"
                aria-hidden
              >
                {initials}
              </div>
              <Link to="/dashboard">
                <Button className="px-4 py-2">Open workspace</Button>
              </Link>
              <Button variant="outline" type="button" className="px-4 py-2" onClick={() => logout()}>
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost">Sign in</Button>
              </Link>
              <Link to="/signup">
                <Button>Start free trial</Button>
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 pb-16 pt-10 lg:grid-cols-2 lg:items-center">
        <div className="space-y-6">
          {signedIn ? (
            <p className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-800 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-200 dark:ring-emerald-500/30">
              You’re signed in
            </p>
          ) : (
            <p className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700 ring-1 ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-200 dark:ring-indigo-500/30">
              Built for B2B marketing teams
            </p>
          )}
          <h1 className="text-balance text-4xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-5xl">
            AI-powered social content for high-performing B2B teams
          </h1>
          <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
            {signedIn ? (
              <>
                Jump back into your dashboard to draft, schedule, and review — or browse pricing if you’re ready to grow
                your plan.
              </>
            ) : (
              <>
                Generate, schedule, and analyze content — all in one fast, minimal workspace tuned for operators who ship.
              </>
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            {signedIn ? (
              <>
                <Link to="/dashboard">
                  <Button className="px-6 py-3 text-base">Go to dashboard</Button>
                </Link>
                <Link to="/settings">
                  <Button variant="outline" className="px-6 py-3 text-base">
                    Account settings
                  </Button>
                </Link>
              </>
            ) : (
              <>
                <Link to="/signup">
                  <Button className="px-6 py-3 text-base">Start free trial</Button>
                </Link>
                <Button variant="outline" className="px-6 py-3 text-base">
                  Book demo
                </Button>
              </>
            )}
          </div>
          <div className="flex gap-6 text-sm text-zinc-500 dark:text-zinc-400">
            <div>
              <div className="text-2xl font-semibold text-zinc-900 dark:text-white">5,000+</div>
              teams trusting ContentPilot
            </div>
            <div>
              <div className="text-2xl font-semibold text-zinc-900 dark:text-white">Under 300ms</div>
              API latency target on core reads
            </div>
          </div>
        </div>

        <Card className="relative overflow-hidden bg-gradient-to-br from-white via-white to-indigo-50 dark:from-[#161616] dark:via-[#161616] dark:to-indigo-950/40">
          <div className="absolute inset-x-10 top-8 h-40 rounded-3xl bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.35),_transparent_55%)] blur-2xl" />
          <div className="relative space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-soft dark:border-zinc-800 dark:bg-[#151515]">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>AI Draft · LinkedIn</span>
                <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  Live preview
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-800 dark:text-zinc-100">
                Launch narrative: concise hook, measurable outcome, crisp CTA — optimized for scroll-stopping clarity.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-zinc-200 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-[#151515]">
                <div className="text-zinc-500">Engagement</div>
                <div className="mt-2 text-lg font-semibold text-indigo-600 dark:text-indigo-300">+18%</div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-3 text-xs dark:border-zinc-800 dark:bg-[#151515]">
                <div className="text-zinc-500">Draft velocity</div>
                <div className="mt-2 text-lg font-semibold text-emerald-600 dark:text-emerald-300">3× faster</div>
              </div>
            </div>
          </div>
        </Card>
      </section>

      <section className="border-y border-zinc-100 bg-zinc-50 py-14 dark:border-zinc-900 dark:bg-[#161616]">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-500">Trusted teams</span>
            <div className="flex flex-wrap gap-8 text-sm font-semibold text-zinc-400 dark:text-zinc-600">
              <span>Nimbus Labs</span>
              <span>Northwind</span>
              <span>Atlas SaaS</span>
              <span>Harbor Ops</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10 max-w-2xl space-y-3">
          <h2 className="text-3xl font-semibold text-zinc-900 dark:text-white">Everything teams need to ship</h2>
          <p className="text-zinc-600 dark:text-zinc-400">
            Opinionated workflows keep scope tight: fewer menus, clearer responsibilities, measurable outputs.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="hover:-translate-y-1 hover:shadow-lg transition-transform duration-150">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-lg text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200">
                {feature.icon}
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{feature.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-semibold text-zinc-900 dark:text-white">Pricing</h2>
            <p className="text-zinc-600 dark:text-zinc-400">Monthly billing shown — yearly saves ~18%.</p>
          </div>
          <div className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold dark:border-zinc-800 dark:bg-[#161616]">
            Toggle yearly / monthly (wireframe)
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {[
            { tier: 'Starter', price: '$49', bullets: ['5 seats', 'Core AI drafts', 'Email alerts'] },
            { tier: 'Growth', price: '$129', bullets: ['Unlimited drafts', 'Approval flows', 'Analytics pack'], featured: true },
            { tier: 'Enterprise', price: 'Talk to us', bullets: ['SSO roadmap', 'Multi-brand', 'Dedicated success'] },
          ].map((plan) => (
            <Card
              key={plan.tier}
              className={
                plan.featured
                  ? 'border-indigo-200 bg-gradient-to-b from-white to-indigo-50 ring-2 ring-indigo-500/50 dark:border-indigo-500/40 dark:from-[#161616] dark:to-indigo-950/40'
                  : ''
              }
            >
              <div className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">{plan.tier}</div>
              <div className="mt-4 text-4xl font-semibold text-zinc-900 dark:text-white">{plan.price}</div>
              <ul className="mt-6 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                {plan.bullets.map((b) => (
                  <li key={b}>• {b}</li>
                ))}
              </ul>
              <Button className="mt-8 w-full">Choose plan</Button>
            </Card>
          ))}
        </div>
      </section>

      <footer className="border-t border-zinc-100 bg-white py-10 dark:border-zinc-900 dark:bg-[#161616]">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-6 px-6 text-sm text-zinc-600 dark:text-zinc-400">
          <div className="space-y-2">
            <div className="font-semibold text-zinc-900 dark:text-white">Product</div>
            <div>Pricing · Docs · Status</div>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-zinc-900 dark:text-white">Legal</div>
            <div>Privacy · Terms</div>
          </div>
          <div className="space-y-2">
            <div className="font-semibold text-zinc-900 dark:text-white">Contact</div>
            <div>hello@contentpilot.ai</div>
          </div>
        </div>
      </footer>
    </div>
  )
}
