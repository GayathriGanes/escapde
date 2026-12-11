import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { ApiError, dashboardApi, type ApiDashboardSummary } from '../lib/api'

interface AdminStatsContextValue {
  summary: ApiDashboardSummary | null
  loading: boolean
  error: string | null
  refreshStats: () => Promise<void>
}

const AdminStatsContext = createContext<AdminStatsContextValue>({
  summary: null,
  loading: true,
  error: null,
  refreshStats: async () => {},
})

export const AdminStatsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [summary, setSummary] = useState<ApiDashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const inFlightRef = useRef<Promise<void> | null>(null)

  const refreshStats = useCallback(async () => {
    if (inFlightRef.current) {
      return inFlightRef.current
    }

    const request = (async () => {
      try {
        const res = await dashboardApi.summary()
        setSummary(res)
        setError(null)
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          return
        }
        setError(err instanceof ApiError ? err.message : 'Unable to refresh live statistics.')
      } finally {
        setLoading(false)
        inFlightRef.current = null
      }
    })()

    inFlightRef.current = request
    return request
  }, [])

  useEffect(() => {
    refreshStats()
  }, [refreshStats])

  return (
    <AdminStatsContext.Provider value={{ summary, loading, error, refreshStats }}>
      {children}
    </AdminStatsContext.Provider>
  )
}

export function useAdminStats(): AdminStatsContextValue {
  return useContext(AdminStatsContext)
}
