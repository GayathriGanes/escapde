import React, { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { AdminStatsProvider } from '../../context/AdminStatsContext'
import { useAuth } from '../../context/AuthContext'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

export const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, loading, refreshAuth } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user && !loading) {
      refreshAuth().then((resolved) => {
        if (!resolved) {
          navigate('/login', { replace: true })
        }
      })
    }
  }, [user, loading, refreshAuth, navigate])

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4] text-[#29271F]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#DDD6CB] border-t-[#915C27]" />
          <p className="text-xs font-medium text-[#746B60]">Verifying Admin Portal session...</p>
        </div>
      </div>
    )
  }

  return (
    <AdminStatsProvider>
      <div className="flex h-screen overflow-hidden bg-[#FAF8F4] text-[#29271F]">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex flex-1 flex-col overflow-hidden bg-[#FAF8F4]">
          <Header onMenuClick={() => setSidebarOpen(true)} />

          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#FAF8F4]">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminStatsProvider>
  )
}
