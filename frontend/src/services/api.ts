import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL ?? ''

export const apiPublic = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

let accessToken: string | null = null
let refreshGetter: () => string | null = () => null
let logoutHandler: () => void = () => {}

export function bindApiAuth(opts: {
  getAccess: () => string | null
  getRefresh: () => string | null
  onLogout: () => void
}) {
  accessToken = opts.getAccess()
  refreshGetter = opts.getRefresh
  logoutHandler = opts.onLogout
}

export function syncAccessToken(token: string | null) {
  accessToken = token
}

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean }
    if (!original || original._retry) return Promise.reject(error)
    if (error.response?.status !== 401) return Promise.reject(error)

    original._retry = true
    const refresh = refreshGetter()
    if (!refresh) {
      logoutHandler()
      return Promise.reject(error)
    }

    try {
      const { data } = await apiPublic.post<{ access: string; refresh?: string }>(
        '/api/auth/refresh/',
        { refresh },
      )
      accessToken = data.access
      window.dispatchEvent(
        new CustomEvent('cp-token-refreshed', {
          detail: { access: data.access, refresh: data.refresh ?? refresh },
        }),
      )
      original.headers = original.headers ?? {}
      ;(original.headers as Record<string, string>).Authorization = `Bearer ${data.access}`
      return api(original)
    } catch {
      logoutHandler()
      return Promise.reject(error)
    }
  },
)
