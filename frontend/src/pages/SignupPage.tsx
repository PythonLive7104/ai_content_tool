import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { apiPublic } from '../services/api'

export function SignupPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState<'manager' | 'user'>('user')
  const [accepted, setAccepted] = useState(false)

  const strength = useMemo(() => {
    let score = 0
    if (password.length >= 8) score += 1
    if (/[A-Z]/.test(password)) score += 1
    if (/[0-9]/.test(password)) score += 1
    if (/[^A-Za-z0-9]/.test(password)) score += 1
    return score
  }, [password])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (step < 3) {
      setStep((s) => s + 1)
      return
    }
    if (!accepted) {
      setError('Please accept the terms to continue.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await apiPublic.post('/api/auth/signup/', {
        email,
        password,
        name,
        company_name: company,
        role,
      })
      navigate('/verify-email')
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, unknown> } }).response?.data
      const detail =
        typeof data?.detail === 'string'
          ? data.detail
          : data?.email && Array.isArray(data.email)
            ? String(data.email[0])
            : 'Signup failed. Try another email.'
      setError(String(detail))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-[#121212]">
      <Card className="w-full max-w-lg animate-fade-in border-zinc-200/80 shadow-soft dark:border-zinc-800">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-zinc-500">Step {step} / 3</p>
            <h1 className="mt-2 text-2xl font-semibold text-zinc-900 dark:text-white">Create your workspace</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <Link className="text-sm font-semibold text-indigo-600 dark:text-indigo-300" to="/login">
              Sign in
            </Link>
          </div>
        </div>

        <form className="space-y-6" onSubmit={onSubmit}>
          {step === 1 ? (
            <div className="space-y-4">
              <Field label="Full name">
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Work email">
                <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label="Password">
                <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-900">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-emerald-400 to-emerald-600 transition-all"
                    style={{ width: `${(strength / 4) * 100}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-zinc-500">Use at least 8 characters with mixed character classes.</p>
              </Field>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <Field label="Company">
                <Input required value={company} onChange={(e) => setCompany(e.target.value)} />
              </Field>
              <Field label="Role">
                <select
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-[#151515] dark:text-zinc-100"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'manager' | 'user')}
                >
                  <option value="user">Contributor</option>
                  <option value="manager">Manager</option>
                </select>
              </Field>
            </div>
          ) : null}

          {step === 3 ? (
            <label className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-1 rounded border-zinc-300 dark:border-zinc-700"
              />
              <span>I agree to the Terms & Conditions and confirm marketing emails may be configured later.</span>
            </label>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
              {error}
            </div>
          ) : null}

          <div className="flex gap-3">
            {step > 1 ? (
              <Button type="button" variant="outline" className="flex-1" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            ) : (
              <span className="flex-1" />
            )}
            <Button type="submit" className="flex-[2]" disabled={loading}>
              {step === 3 ? (loading ? 'Creating…' : 'Create account') : 'Continue'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</label>
      {children}
    </div>
  )
}
