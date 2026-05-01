import { useEffect } from 'react'

import { api } from '../services/api'
import { useAuthStore } from '../store/authStore'
import type { UserMe } from '../types/domain'

export function useEnsureProfile() {
  const access = useAuthStore((s) => s.access)
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const logout = useAuthStore((s) => s.logout)

  useEffect(() => {
    if (!access || user) return
    let cancelled = false
    api
      .get<UserMe>('/api/users/me/')
      .then((res) => {
        if (!cancelled) setUser(res.data)
      })
      .catch(() => {
        if (!cancelled) logout()
      })
    return () => {
      cancelled = true
    }
  }, [access, logout, setUser, user])
}
