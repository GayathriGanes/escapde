import React, { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Key,
  Lock,
  Shield,
  UserCheck,
} from 'lucide-react'
import { Badge } from '../components/ui/Badge'
import { useAuth } from '../context/AuthContext'
import { ApiError, authApi } from '../lib/api'

function getInitials(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const AdminProfile: React.FC = () => {
  const { user } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  )

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)

    if (newPassword.length < 12) {
      setFeedback({ type: 'error', message: 'New password must be at least 12 characters long.' })
      return
    }
    if (
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~]/.test(newPassword)
    ) {
      setFeedback({
        type: 'error',
        message:
          'Password must include uppercase, lowercase, numeric, and special characters.',
      })
      return
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'Password confirmation does not match.' })
      return
    }

    setSaving(true)
    try {
      await authApi.changePassword(currentPassword, newPassword)
      setFeedback({
        type: 'success',
        message: 'Your Admin Portal password has been updated.',
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to update password.',
      })
    } finally {
      setSaving(false)
    }
  }

  const roleName =
    user?.rbacRole?.name || (user?.isSuperAdmin ? 'Super Admin' : user?.role || 'Team Member')
  const permissionEntries = Object.entries(user?.permissions || {})

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-[#DDD6CB] pb-5">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold text-[#29271F] font-display">
            Profile &amp; Account Security
          </h2>
          <span className="rounded bg-[#FAF3E4] px-2 py-0.5 text-xs font-semibold text-[#82520F] border border-[#82520F]/20">
            {roleName}
          </span>
        </div>
        <p className="text-xs text-[#746B60] mt-0.5">
          Account identity, assigned RBAC permissions and password credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-4 shadow-sm">
          <div className="flex flex-col items-center text-center p-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#915C27] text-[#FFFDFC] font-bold text-xl shadow-md mb-3">
              {getInitials(user?.name)}
            </div>
            <h3 className="font-bold text-[#29271F] text-base">{user?.name || 'Admin User'}</h3>
            <p className="text-xs text-[#746B60] mt-0.5 font-mono break-all">
              {user?.email || ''}
            </p>
            <div className="mt-2.5">
              <Badge variant="bronze" size="md">
                <Shield className="h-3 w-3" />
                <span>{roleName}</span>
              </Badge>
            </div>
          </div>

          <div className="border-t border-[#DDD6CB] pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-[#746B60]">
              <span>Account Status:</span>
              <span className="text-[#505C28] font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Active
              </span>
            </div>
            <div className="flex justify-between text-[#746B60]">
              <span>Access Scope:</span>
              <span className="text-[#29271F] font-semibold">
                {user?.isSuperAdmin
                  ? 'Full System Access'
                  : `${permissionEntries.length} Module(s)`}
              </span>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-6">
          <form
            onSubmit={handlePasswordChange}
            className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-4 shadow-sm"
          >
            <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-3">
              <Key className="h-4 w-4 text-[#915C27]" />
              <h3 className="font-bold text-sm text-[#29271F] font-display">
                Change Password
              </h3>
            </div>

            {feedback && (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                  feedback.type === 'success'
                    ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#3C451F]'
                    : 'border-[#E6C5BF] bg-[#FBF2F0] text-[#8F3526]'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8E8476]" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="12+ chars, upper, lower, digit, symbol"
                    className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] py-2 pl-9 pr-3 text-sm text-[#29271F]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#915C27] px-5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-50"
              >
                {saving ? 'Updating Password...' : 'Update Password'}
              </button>
            </div>
          </form>

          {/* Assigned Module Permissions Overview */}
          <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-5 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 border-b border-[#E8E2D8] pb-3">
              <UserCheck className="h-4 w-4 text-[#505C28]" />
              <h3 className="font-bold text-sm text-[#29271F] font-display">
                Assigned Permissions Summary
              </h3>
            </div>
            {permissionEntries.length === 0 ? (
              <p className="text-xs text-[#746B60]">No module permissions granted.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {permissionEntries.map(([modKey, acts]) => (
                  <div
                    key={modKey}
                    className="rounded-xl border border-[#E8E2D8] bg-[#FAF8F4] px-3 py-2"
                  >
                    <p className="font-semibold text-[#29271F] capitalize">
                      {modKey.replace('_', ' ')}
                    </p>
                    <p className="text-[11px] text-[#505C28] capitalize mt-0.5">
                      {(acts || []).join(', ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
