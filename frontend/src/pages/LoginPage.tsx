import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { api, apiPublic } from '../services/api'
import type { UserMe } from '../types/domain'
import { useAuthStore } from '../store/authStore'

function formatLoginError(err: unknown): string {
  const data = (err as { response?: { data?: Record<string, unknown> } }).response?.data
  if (!data) return 'Unable to sign in. Try again.'
  const detail = data.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map(String).join(' ')
  const nfe = data.non_field_errors
  if (Array.isArray(nfe) && nfe.length) return String(nfe[0])
  for (const key of Object.keys(data)) {
    if (key === 'detail') continue
    const val = data[key]
    if (Array.isArray(val) && val.length) return `${key}: ${String(val[0])}`
    if (typeof val === 'string') return val
  }
  return 'Unable to sign in. Check credentials or verify your email.'
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setSession = useAuthStore((s) => s.setSession)
  const setUser = useAuthStore((s) => s.setUser)
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const { data } = await apiPublic.post<{ access: string; refresh: string }>('/api/auth/login/', {
        username: email.trim().toLowerCase(),
        password,
      })
      setSession(data)
      const me = await api.get<UserMe>('/api/users/me/')
      setUser(me.data)
      navigate(from, { replace: true })
    } catch (err: unknown) {
      setError(formatLoginError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-[#121212]">
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.35),_transparent_55%)]" />
        <div className="relative z-10 m-auto max-w-md space-y-4 px-10 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-100">ContentPilot AI</p>
          <h1 className="text-4xl font-semibold leading-tight">Operate social like a product team.</h1>
          <p className="text-indigo-100">
            JWT sessions with rotation, organization isolation, and AI-first drafting built into one calm surface.
          </p>
        </div>
      </div>

      <div className="relative flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
        <ThemeToggle className="absolute right-6 top-6 z-10" />
        <Card className="w-full max-w-md animate-fade-in border-zinc-200/80 shadow-soft dark:border-zinc-800">
          <div className="mb-8 space-y-2">
            <h2 className="text-2xl font-semibold text-zinc-900 dark:text-white">Welcome back</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Sign in with the email you used at registration — we treat your username as your email.
            </p>
          </div>

          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Email</label>
              <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Password</label>
              <div className="relative">
                <Input
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-2 my-auto rounded px-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300"
                  onClick={() => setShowPw((s) => !s)}
                >
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                <input type="checkbox" defaultChecked className="rounded border-zinc-300 dark:border-zinc-700" />
                Remember me
              </label>
              <button type="button" className="font-semibold text-indigo-600 dark:text-indigo-300">
                Forgot password
              </button>
            </div>

            {error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                {error}
              </div>
            ) : null}

            <Button type="submit" className="w-full py-3 text-base" disabled={loading}>
              {loading ? 'Signing in…' : 'Continue'}
            </Button>
          </form>

          <div className="mt-8 flex gap-3">
            <Button variant="outline" className="flex-1 text-xs" type="button">
              Continue with Google
            </Button>
            <Button variant="outline" className="flex-1 text-xs" type="button">
              Continue with Microsoft
            </Button>
          </div>

          <p className="mt-8 text-center text-sm text-zinc-600 dark:text-zinc-400">
            Need an account?{' '}
            <Link className="font-semibold text-indigo-600 dark:text-indigo-300" to="/signup">
              Start trial
            </Link>
          </p>
        </Card>
      </div>
    </div>
  )
}
