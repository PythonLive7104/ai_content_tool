import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { bindApiAuth, syncAccessToken } from '../services/api'
import type { UserMe } from '../types/domain'

type AuthState = {
  access: string | null
  refresh: string | null
  user: UserMe | null
  setSession: (tokens: { access: string; refresh: string }) => void
  setUser: (user: UserMe | null) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
    persist(
    (set) => ({
      access: null,
      refresh: null,
      user: null,
      setSession: ({ access, refresh }) => {
        syncAccessToken(access)
        set({ access, refresh })
      },
      setUser: (user) => set({ user }),
      logout: () => {
        syncAccessToken(null)
        set({ access: null, refresh: null, user: null })
      },
    }),
    {
      name: 'cp-auth',
      partialize: (state) => ({
        access: state.access,
        refresh: state.refresh,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return
        syncAccessToken(state.access ?? null)
        bindApiAuth({
          getAccess: () => useAuthStore.getState().access,
          getRefresh: () => useAuthStore.getState().refresh,
          onLogout: () => useAuthStore.getState().logout(),
        })
      },
    },
  ),
)

bindApiAuth({
  getAccess: () => useAuthStore.getState().access,
  getRefresh: () => useAuthStore.getState().refresh,
  onLogout: () => useAuthStore.getState().logout(),
})

if (typeof window !== 'undefined') {
  window.addEventListener(
    'cp-token-refreshed',
    ((e: CustomEvent<{ access: string; refresh: string }>) => {
      useAuthStore.getState().setSession({
        access: e.detail.access,
        refresh: e.detail.refresh,
      })
    }) as EventListener,
  )
}
