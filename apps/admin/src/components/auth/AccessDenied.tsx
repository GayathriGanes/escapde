import React from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import type { RbacAction, RbacModule } from '../../lib/api'

interface AccessDeniedProps {
  moduleLabel?: string
  requiredModule?: RbacModule
  requiredAction?: RbacAction
  message?: string
}

export const AccessDenied: React.FC<AccessDeniedProps> = ({
  moduleLabel,
  requiredModule,
  requiredAction = 'view',
  message,
}) => {
  const navigate = useNavigate()
  const { user, getFirstAllowedPath } = useAuth()
  const fallbackPath = getFirstAllowedPath()

  return (
    <div className="flex min-h-[65vh] items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-3xl border border-[#E6C5BF] bg-[#FFFDFC] p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E6C5BF] bg-[#FBF2F0] text-[#A33E32]">
          <ShieldAlert className="h-7 w-7" />
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6C5BF] bg-[#FBF2F0] px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#8F3526]">
          Access Restricted (403)
        </span>

        <h2 className="mt-3 text-xl font-bold text-[#29271F] font-display">
          {moduleLabel
            ? `You do not have access to ${moduleLabel}`
            : 'Insufficient Permissions'}
        </h2>

        <p className="mt-2 text-xs leading-relaxed text-[#746B60]">
          {message ||
            'Your assigned Admin Portal role does not include permission to open this workspace. Contact your Super Admin if you require elevated access.'}
        </p>

        <div className="mt-5 rounded-2xl border border-[#E8E2D8] bg-[#FAF8F4] p-3.5 text-left text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#746B60]">Signed in as</span>
            <span className="font-semibold text-[#29271F]">{user?.email || 'Unknown'}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#746B60]">Assigned role</span>
            <span className="rounded bg-[#FAF3E4] border border-[#E8CDA9] px-2 py-0.5 text-[11px] font-semibold text-[#82520F]">
              {user?.rbacRole?.name || user?.role || 'Unassigned'}
            </span>
          </div>
          {requiredModule && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#746B60]">Required permission</span>
              <code className="rounded bg-[#FFFDFC] border border-[#DDD6CB] px-2 py-0.5 font-mono text-[11px] text-[#8F3526]">
                {requiredModule}:{requiredAction}
              </code>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Go Back
          </button>
          <button
            type="button"
            onClick={() => navigate(fallbackPath, { replace: true })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
          >
            <Home className="h-3.5 w-3.5" />
            Go to Permitted Workspace
          </button>
        </div>
      </div>
    </div>
  )
}
