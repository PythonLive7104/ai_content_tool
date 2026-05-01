import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { apiPublic } from '../services/api'

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const tokenFromUrl = params.get('token')
  const [token, setToken] = useState(tokenFromUrl ?? '')
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!tokenFromUrl) return
    void verify(tokenFromUrl)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-run once when URL token exists
  }, [tokenFromUrl])

  async function verify(value: string) {
    setStatus('working')
    setMessage(null)
    try {
      await apiPublic.post('/api/auth/verify-email/', { token: value })
      setStatus('done')
      setMessage('Email verified. You can sign in.')
    } catch {
      setStatus('error')
      setMessage('Verification failed or token expired.')
    }
  }

  async function resend(email: string) {
    setStatus('working')
    try {
      await apiPublic.post('/api/auth/resend-verification/', { email })
      setStatus('idle')
      setMessage('If an account exists, we sent another email.')
    } catch {
      setStatus('error')
      setMessage('Unable to resend right now.')
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-[#121212]">
      <ThemeToggle className="absolute right-4 top-4 sm:right-8 sm:top-8" />
      <Card className="w-full max-w-lg space-y-6 border-zinc-200/80 shadow-soft dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-white">Verify your email</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Email verification is mandatory before accessing ContentPilot. Click the link from your inbox or paste the token
            below.
          </p>
        </div>

        {status === 'done' ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-100">
            {message}{' '}
            <Link className="font-semibold underline" to="/login">
              Go to login
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Token</label>
              <Input value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste verification token" />
            </div>
            <div className="flex gap-3">
              <Button className="flex-1" type="button" disabled={status === 'working'} onClick={() => verify(token)}>
                {status === 'working' ? 'Verifying…' : 'Verify'}
              </Button>
              <Link
                to="/login"
                className="inline-flex flex-1 items-center justify-center rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-800 dark:bg-[#191919] dark:text-zinc-100 dark:hover:bg-zinc-900"
              >
                Login
              </Link>
            </div>
            <div className="border-t border-zinc-100 pt-4 text-sm dark:border-zinc-900">
              <p className="text-zinc-600 dark:text-zinc-400">Did not get the email?</p>
              <ResendForm onResend={resend} disabled={status === 'working'} />
            </div>
            {message ? (
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                {message}
              </div>
            ) : null}
            {status === 'error' && !message ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                Verification failed.
              </div>
            ) : null}
          </>
        )}
      </Card>
    </div>
  )
}

function ResendForm({ onResend, disabled }: { onResend: (email: string) => void; disabled: boolean }) {
  const [email, setEmail] = useState('')
  return (
    <form
      className="mt-3 flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        void onResend(email)
      }}
    >
      <Input type="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Button type="submit" variant="outline" disabled={disabled}>
        Resend
      </Button>
    </form>
  )
}
