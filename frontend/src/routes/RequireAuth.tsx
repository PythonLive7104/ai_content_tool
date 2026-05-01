import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useEnsureProfile } from '../hooks/useEnsureProfile'
import { useAuthStore } from '../store/authStore'

export function RequireAuth() {
  const access = useAuthStore((s) => s.access)
  const location = useLocation()
  const [hydrated, setHydrated] = useState(() => useAuthStore.persist.hasHydrated())

  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      setHydrated(true)
      return
    }
    const unsub = useAuthStore.persist.onFinishHydration(() => setHydrated(true))
    // Zustand does not flip hasHydrated on some storage failures; never block the app forever.
    const deadline = window.setTimeout(() => setHydrated(true), 3000)
    return () => {
      unsub()
      window.clearTimeout(deadline)
    }
  }, [])

  useEnsureProfile()

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500 dark:bg-[#121212] dark:text-zinc-400">
        Loading…
      </div>
    )
  }

  if (!access) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
