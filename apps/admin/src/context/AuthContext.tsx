import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { ENABLE_QUOTATIONS } from '../config/features'
import {
  authApi,
  type ApiAuthUser,
  type RbacAction,
  type RbacModule,
} from '../lib/api'

interface AuthContextValue {
  user: ApiAuthUser | null
  loading: boolean
  refreshAuth: () => Promise<ApiAuthUser | null>
  setAuthenticatedUser: (user: ApiAuthUser) => void
  clearAuth: () => void
  hasPermission: (module: RbacModule, action: RbacAction) => boolean
  hasAnyPermission: (checks: Array<[RbacModule, RbacAction]>) => boolean
  canAccessModule: (module: RbacModule) => boolean
  getFirstAllowedPath: () => string
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refreshAuth: async () => null,
  setAuthenticatedUser: () => {},
  clearAuth: () => {},
  hasPermission: () => false,
  hasAnyPermission: () => false,
  canAccessModule: () => false,
  getFirstAllowedPath: () => '/profile',
})

const ORDERED_MODULE_ROUTES: Array<{ module: RbacModule; path: string }> = [
  { module: 'dashboard', path: '/' },
  { module: 'destinations', path: '/destinations' },
  { module: 'packages', path: '/packages' },
  { module: 'media', path: '/media' },
  { module: 'enquiries', path: '/enquiries' },
  ...(ENABLE_QUOTATIONS
    ? [{ module: 'quotations' as RbacModule, path: '/quotations' }]
    : []),
  { module: 'customers', path: '/customers' },
  { module: 'follow_ups', path: '/follow-ups' },
  { module: 'website_content', path: '/content' },
  { module: 'journals', path: '/journals' },
  { module: 'travelogram', path: '/travelogram' },
  { module: 'website_settings', path: '/settings' },
  { module: 'users', path: '/users' },
  { module: 'roles', path: '/roles' },
  { module: 'activity_logs', path: '/activity-logs' },
]

function syncAuthStorage(user: ApiAuthUser | null) {
  if (typeof window === 'undefined') return
  if (!user) {
    localStorage.removeItem('escapde_admin_auth')
    return
  }
  localStorage.setItem(
    'escapde_admin_auth',
    JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      rbacRoleName: user.rbacRole?.name || user.role,
      timestamp: new Date().toISOString(),
    }),
  )
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<ApiAuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshAuth = useCallback(async (): Promise<ApiAuthUser | null> => {
    try {
      const res = await authApi.me()
      setUser(res.user)
      syncAuthStorage(res.user)
      return res.user
    } catch {
      setUser(null)
      syncAuthStorage(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  const setAuthenticatedUser = useCallback((nextUser: ApiAuthUser) => {
    setUser(nextUser)
    setLoading(false)
    syncAuthStorage(nextUser)
  }, [])

  const clearAuth = useCallback(() => {
    setUser(null)
    setLoading(false)
    syncAuthStorage(null)
  }, [])

  useEffect(() => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
    if (pathname === '/login' || pathname.startsWith('/accept-invitation')) {
      setLoading(false)
    } else {
      refreshAuth()
    }
  }, [refreshAuth])

  useEffect(() => {
    const onExpired = () => clearAuth()
    window.addEventListener('escapde-auth-expired', onExpired)
    return () => window.removeEventListener('escapde-auth-expired', onExpired)
  }, [clearAuth])

  const hasPermission = useCallback(
    (module: RbacModule, action: RbacAction): boolean => {
      if (!user) return false
      if (user.isSuperAdmin) return true
      const actions = user.permissions?.[module]
      return Array.isArray(actions) && actions.includes(action)
    },
    [user],
  )

  const hasAnyPermission = useCallback(
    (checks: Array<[RbacModule, RbacAction]>): boolean =>
      checks.some(([mod, act]) => hasPermission(mod, act)),
    [hasPermission],
  )

  const canAccessModule = useCallback(
    (module: RbacModule): boolean => hasPermission(module, 'view'),
    [hasPermission],
  )

  const getFirstAllowedPath = useCallback((): string => {
    if (!user) return '/login'
    if (user.isSuperAdmin) return '/'
    for (const entry of ORDERED_MODULE_ROUTES) {
      if (hasPermission(entry.module, 'view')) {
        return entry.path
      }
    }
    return '/profile'
  }, [user, hasPermission])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        refreshAuth,
        setAuthenticatedUser,
        clearAuth,
        hasPermission,
        hasAnyPermission,
        canAccessModule,
        getFirstAllowedPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}
