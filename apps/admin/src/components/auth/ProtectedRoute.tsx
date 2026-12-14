import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import type { RbacAction, RbacModule } from '../../lib/api'
import { AccessDenied } from './AccessDenied'

interface ProtectedRouteProps {
  module: RbacModule
  action?: RbacAction
  moduleLabel?: string
  redirectIfHomeDenied?: boolean
  children: React.ReactNode
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  module,
  action = 'view',
  moduleLabel,
  redirectIfHomeDenied = false,
  children,
}) => {
  const { user, loading, hasPermission, getFirstAllowedPath } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#DDD6CB] border-t-[#915C27]" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!hasPermission(module, action)) {
    if (redirectIfHomeDenied) {
      const nextPath = getFirstAllowedPath()
      if (nextPath !== '/') {
        return <Navigate to={nextPath} replace />
      }
    }
    return (
      <AccessDenied
        moduleLabel={moduleLabel}
        requiredModule={module}
        requiredAction={action}
      />
    )
  }

  return <>{children}</>
}
