import React, { useCallback, useEffect, useState } from 'react'
import {
  Ban,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Eye,
  Info,
  Mail,
  RefreshCw,
  Search,
  Send,
  Shield,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react'
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import {
  ApiError,
  rolesApi,
  usersApi,
  type ApiInvitationEmailResult,
  type ApiRole,
  type ApiUserDirectoryEntry,
  type PermissionMap,
} from '../lib/api'

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const Users: React.FC = () => {
  const { user: currentUser, hasPermission, hasAnyPermission } = useAuth()
  const canInvite = hasPermission('users', 'create')
  const canEdit = hasPermission('users', 'edit')
  const canManage = hasPermission('users', 'manage')
  const canResend = hasAnyPermission([
    ['users', 'create'],
    ['users', 'manage'],
  ])
  const canRevoke = hasAnyPermission([
    ['users', 'delete'],
    ['users', 'manage'],
  ])

  const [entries, setEntries] = useState<ApiUserDirectoryEntry[]>([])
  const [roles, setRoles] = useState<ApiRole[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    pendingInvitations: 0,
    totalEntries: 0,
  })
  const [emailConfigured, setEmailConfigured] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [accountStatusFilter, setAccountStatusFilter] = useState('ALL')
  const [invitationStatusFilter, setInvitationStatusFilter] = useState('ALL')

  // Invite Modal state
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRoleId, setInviteRoleId] = useState('')
  const [inviteSubmitting, setInviteSubmitting] = useState(false)
  const [inviteFormError, setInviteFormError] = useState<string | null>(null)
  const [generatedInviteResult, setGeneratedInviteResult] = useState<{
    email: string
    name: string
    acceptUrl: string
    emailResult: ApiInvitationEmailResult
  } | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  // View Modal
  const [viewTarget, setViewTarget] = useState<ApiUserDirectoryEntry | null>(null)
  const [viewPermissions, setViewPermissions] = useState<PermissionMap>({})
  const [viewLoading, setViewLoading] = useState(false)

  // Edit / Change Role Modal
  const [editTarget, setEditTarget] = useState<ApiUserDirectoryEntry | null>(null)
  const [editName, setEditName] = useState('')
  const [editRoleId, setEditRoleId] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  // Confirm Deactivate / Revoke
  const [deactivateTarget, setDeactivateTarget] = useState<ApiUserDirectoryEntry | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<ApiUserDirectoryEntry | null>(null)
  const [actionBusy, setActionBusy] = useState(false)

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setFeedback({ type, message })
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 5000)
    return () => clearTimeout(timer)
  }, [feedback])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [usersRes, rolesRes] = await Promise.all([
        usersApi.list({
          search: searchTerm.trim() || undefined,
          roleId: roleFilter,
          accountStatus: accountStatusFilter,
          invitationStatus: invitationStatusFilter,
          page,
          limit: 15,
        }),
        rolesApi.list(),
      ])
      setEntries(usersRes.entries)
      setTotal(usersRes.total)
      setTotalPages(usersRes.totalPages)
      setStats(usersRes.stats)
      setEmailConfigured(usersRes.emailConfigured)
      setRoles(rolesRes.roles)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load user directory.')
    } finally {
      setLoading(false)
    }
  }, [searchTerm, roleFilter, accountStatusFilter, invitationStatusFilter, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 150)
    return () => clearTimeout(timer)
  }, [loadData])

  const assignableRoles = roles.filter((r) => {
    if (currentUser?.isSuperAdmin) return true
    if (r.isSystem || r.slug === 'super-admin') return false
    return true
  })

  const openInviteModal = () => {
    setInviteName('')
    setInviteEmail('')
    setInviteRoleId(assignableRoles.find((r) => !r.isSystem)?.id || assignableRoles[0]?.id || '')
    setInviteFormError(null)
    setGeneratedInviteResult(null)
    setCopiedLink(false)
    setInviteOpen(true)
  }

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setInviteFormError(null)
    if (!inviteRoleId) {
      setInviteFormError('Please select a role.')
      return
    }

    setInviteSubmitting(true)
    try {
      const res = await usersApi.invite({
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        roleId: inviteRoleId,
      })
      setGeneratedInviteResult({
        email: res.entry.email,
        name: res.entry.name,
        acceptUrl: res.acceptUrl,
        emailResult: res.emailResult,
      })
      await loadData()
    } catch (err) {
      setInviteFormError(err instanceof ApiError ? err.message : 'Failed to send invitation.')
    } finally {
      setInviteSubmitting(false)
    }
  }

  const openViewModal = async (entry: ApiUserDirectoryEntry) => {
    setViewTarget(entry)
    setViewPermissions({})
    setViewLoading(true)
    try {
      const res = await usersApi.get(entry.id)
      setViewTarget(res.entry)
      setViewPermissions(res.rolePermissions)
    } catch {
      // keep initial summary if detail call fails
    } finally {
      setViewLoading(false)
    }
  }

  const openEditModal = (entry: ApiUserDirectoryEntry) => {
    setEditTarget(entry)
    setEditName(entry.name)
    setEditRoleId(entry.roleId || '')
    setEditError(null)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTarget) return
    setEditError(null)
    setEditSaving(true)
    try {
      const payload: { name?: string; roleId?: string } = {}
      if (editName.trim() !== editTarget.name) payload.name = editName.trim()
      if (editRoleId && editRoleId !== editTarget.roleId) payload.roleId = editRoleId
      const res = await usersApi.update(editTarget.id, payload)
      notify('success', `Updated ${res.entry.name} (${res.entry.roleName}).`)
      setEditTarget(null)
      await loadData()
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Failed to update user.')
    } finally {
      setEditSaving(false)
    }
  }

  const handleActivate = async (entry: ApiUserDirectoryEntry) => {
    try {
      const res = await usersApi.activate(entry.id)
      notify('success', `Activated account for ${res.entry.email}.`)
      await loadData()
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to activate user.')
    }
  }

  const handleDeactivateConfirm = async () => {
    if (!deactivateTarget) return
    setActionBusy(true)
    try {
      const res = await usersApi.deactivate(deactivateTarget.id)
      notify(
        'success',
        `Deactivated ${res.entry.email} and revoked active sessions immediately.`,
      )
      setDeactivateTarget(null)
      await loadData()
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to deactivate user.')
      setDeactivateTarget(null)
    } finally {
      setActionBusy(false)
    }
  }

  const handleResendInvitation = async (entry: ApiUserDirectoryEntry) => {
    try {
      const res = await usersApi.resendInvitation(entry.id)
      setGeneratedInviteResult({
        email: res.entry.email,
        name: res.entry.name,
        acceptUrl: res.acceptUrl,
        emailResult: res.emailResult,
      })
      setCopiedLink(false)
      setInviteOpen(true)
      await loadData()
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to resend invitation.')
    }
  }

  const handleRevokeConfirm = async () => {
    if (!revokeTarget) return
    setActionBusy(true)
    try {
      const res = await usersApi.revokeInvitation(revokeTarget.id)
      notify('success', `Revoked invitation for ${res.entry.email}.`)
      setRevokeTarget(null)
      await loadData()
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to revoke invitation.')
      setRevokeTarget(null)
    } finally {
      setActionBusy(false)
    }
  }

  const copyInviteLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2500)
    } catch {
      // clipboard fallback
    }
  }

  const renderAccountStatusBadge = (entry: ApiUserDirectoryEntry) => {
    switch (entry.accountStatus) {
      case 'ACTIVE':
        return <Badge variant="success">Active</Badge>
      case 'INACTIVE':
        return <Badge variant="danger">Inactive</Badge>
      case 'PENDING_INVITE':
        return <Badge variant="warning">Pending Invite</Badge>
      case 'REVOKED':
        return <Badge variant="danger">Revoked</Badge>
      case 'EXPIRED':
        return <Badge variant="neutral">Expired</Badge>
    }
  }

  const renderInvitationStatusBadge = (entry: ApiUserDirectoryEntry) => {
    switch (entry.invitationStatus) {
      case 'ACCEPTED':
        return <Badge variant="info">Accepted</Badge>
      case 'PENDING':
        return <Badge variant="warning">Pending</Badge>
      case 'REVOKED':
        return <Badge variant="danger">Revoked</Badge>
      case 'EXPIRED':
        return <Badge variant="neutral">Expired</Badge>
      case 'DIRECT':
        return <Badge variant="neutral">Direct Setup</Badge>
    }
  }

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">User Management</h2>
            <span className="rounded bg-[#EAF0D8] px-2 py-0.5 text-xs font-semibold text-[#3C451F] border border-[#D4DFB1]">
              {stats.activeUsers} Active · {stats.pendingInvitations} Pending
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Invite team members, assign granular roles, manage active sessions and audit invitations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#FAF8F4]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {canInvite && (
            <button
              type="button"
              onClick={openInviteModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
            >
              <UserPlus className="h-4 w-4 stroke-[2.2]" />
              <span>Invite User</span>
            </button>
          )}
        </div>
      </div>

      {/* Email configuration notice when transactional email env is absent */}
      {!emailConfigured && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[#E8CDA9] bg-[#FAF3E4]/75 px-4 py-3 text-xs text-[#6B4610]">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#915C27]" />
          <div>
            <span className="font-semibold">Manual Invitation Link Mode:</span> Automated email delivery is not configured yet on the API server (configure{' '}
            <code className="font-mono text-[#29271F]">RESEND_API_KEY</code> and{' '}
            <code className="font-mono text-[#29271F]">EMAIL_FROM</code> in Render environment variables). Invitations still generate a cryptographically secure, single-use acceptance link you can copy and send directly.
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
            feedback.type === 'success'
              ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#3C451F]'
              : 'border-[#E6C5BF] bg-[#FBF2F0] text-[#8F3526]'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#E6C5BF] bg-[#FBF2F0] px-4 py-3 text-xs font-semibold text-[#8F3526]">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 shadow-2xs">
        <div className="relative md:col-span-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8E8476]" />
          <input
            type="text"
            placeholder="Search name, email or role..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] py-2 pl-9 pr-3 text-xs text-[#29271F]"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value)
            setPage(1)
          }}
          className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-2 text-xs text-[#29271F]"
        >
          <option value="ALL">All Roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>

        <select
          value={accountStatusFilter}
          onChange={(e) => {
            setAccountStatusFilter(e.target.value)
            setPage(1)
          }}
          className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-2 text-xs text-[#29271F]"
        >
          <option value="ALL">All Account Statuses</option>
          <option value="ACTIVE">Active Accounts</option>
          <option value="INACTIVE">Inactive Accounts</option>
          <option value="PENDING_INVITE">Pending Invite</option>
          <option value="REVOKED">Revoked</option>
          <option value="EXPIRED">Expired</option>
        </select>

        <select
          value={invitationStatusFilter}
          onChange={(e) => {
            setInvitationStatusFilter(e.target.value)
            setPage(1)
          }}
          className="rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-2 text-xs text-[#29271F]"
        >
          <option value="ALL">All Invitation Statuses</option>
          <option value="ACCEPTED">Accepted</option>
          <option value="PENDING">Pending</option>
          <option value="REVOKED">Revoked</option>
          <option value="EXPIRED">Expired</option>
          <option value="DIRECT">Direct Setup</option>
        </select>
      </div>

      {/* Directory Table */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DDD6CB] bg-[#FAF8F4] text-[11px] font-bold uppercase tracking-wider text-[#746B60]">
              <tr>
                <th className="py-3.5 px-4">User</th>
                <th className="py-3.5 px-4">Assigned Role</th>
                <th className="py-3.5 px-4">Account Status</th>
                <th className="py-3.5 px-4">Invitation Status</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-4">Created</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E2D8]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#746B60]">
                    Loading users and invitations...
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#746B60]">
                    No users match the selected filters.
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const isSelf = entry.entryType === 'user' && entry.id === currentUser?.id
                  const isProtectedForActor = !currentUser?.isSuperAdmin && entry.isSystemRole

                  return (
                    <tr key={`${entry.entryType}-${entry.id}`} className="hover:bg-[#FAF8F4]/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#915C27]/12 border border-[#E8CDA9] text-xs font-bold text-[#915C27]">
                            {getInitials(entry.name)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-[#29271F]">{entry.name}</span>
                              {isSelf && (
                                <span className="rounded bg-[#EAF0D8] px-1.5 py-0.2 text-[10px] font-bold text-[#3C451F] border border-[#D4DFB1]">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#746B60] font-mono">{entry.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant={entry.isSystemRole ? 'bronze' : 'olive'}>
                          <Shield className="h-3 w-3" />
                          <span>{entry.roleName}</span>
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderAccountStatusBadge(entry)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderInvitationStatusBadge(entry)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-[11px] text-[#746B60]">
                        {entry.lastLoginAt
                          ? new Date(entry.lastLoginAt).toLocaleString()
                          : 'Never'}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-[11px] text-[#746B60]">
                        {new Date(entry.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openViewModal(entry)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>

                          {canEdit && !isProtectedForActor && (
                            <button
                              type="button"
                              onClick={() => openEditModal(entry)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E8CDA9] bg-[#FBF6EF] px-2.5 py-1.5 text-[11px] font-semibold text-[#915C27] hover:bg-[#F5EBD9]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit / Role</span>
                            </button>
                          )}

                          {entry.entryType === 'user' && canManage && !isProtectedForActor && !isSelf && (
                            entry.isActive ? (
                              <button
                                type="button"
                                onClick={() => setDeactivateTarget(entry)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E6C5BF] bg-[#FBF2F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#A33E32] hover:bg-[#F7E3DF]"
                              >
                                <UserX className="h-3.5 w-3.5" />
                                <span>Deactivate</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleActivate(entry)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFB1] bg-[#F6F8EF] px-2.5 py-1.5 text-[11px] font-semibold text-[#3C451F] hover:bg-[#EAF0D8]"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>Activate</span>
                              </button>
                            )
                          )}

                          {entry.entryType === 'invitation' && !isProtectedForActor && (
                            <>
                              {canResend && (
                                <button
                                  type="button"
                                  onClick={() => handleResendInvitation(entry)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D4DFB1] bg-[#F6F8EF] px-2.5 py-1.5 text-[11px] font-semibold text-[#3C451F] hover:bg-[#EAF0D8]"
                                >
                                  <Send className="h-3.5 w-3.5" />
                                  <span>Resend</span>
                                </button>
                              )}
                              {canRevoke && entry.invitationStatus === 'PENDING' && (
                                <button
                                  type="button"
                                  onClick={() => setRevokeTarget(entry)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E6C5BF] bg-[#FBF2F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#A33E32] hover:bg-[#F7E3DF]"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  <span>Revoke</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E8E2D8] bg-[#FAF8F4] px-4 py-3 text-xs text-[#746B60]">
            <span>
              Showing {entries.length} of {total} records (Page {page} of {totalPages})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] p-1.5 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invite User Modal */}
      <Modal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={generatedInviteResult ? 'Invitation Link Generated' : 'Invite Team Member'}
        subtitle={
          generatedInviteResult
            ? `Single-use onboarding invitation for ${generatedInviteResult.email}`
            : 'Send an encrypted single-use invitation link with role assignment.'
        }
        maxWidth="lg"
      >
        {generatedInviteResult ? (
          <div className="space-y-4 text-xs">
            <div
              className={`rounded-xl border p-3.5 flex items-start gap-2.5 ${
                generatedInviteResult.emailResult.sent
                  ? 'border-[#D4DFB1] bg-[#F6F8EF] text-[#3C451F]'
                  : 'border-[#E8CDA9] bg-[#FAF3E4] text-[#6B4610]'
              }`}
            >
              {generatedInviteResult.emailResult.sent ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#505C28]" />
              ) : (
                <Mail className="h-4 w-4 shrink-0 mt-0.5 text-[#915C27]" />
              )}
              <div>
                <p className="font-bold">
                  {generatedInviteResult.emailResult.sent
                    ? 'Invitation Email Delivered'
                    : 'Manual Invitation Link Required'}
                </p>
                <p className="mt-0.5 leading-relaxed">
                  {generatedInviteResult.emailResult.notice}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#514A41] mb-1.5">
                Single-Use Acceptance Link (Expires in 72 hours)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedInviteResult.acceptUrl}
                  className="flex-1 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-2 font-mono text-[11px] text-[#29271F]"
                />
                <button
                  type="button"
                  onClick={() => copyInviteLink(generatedInviteResult.acceptUrl)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-3.5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E]"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#29271F] hover:bg-[#F2EEE7]"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleInviteSubmit} className="space-y-4">
            {inviteFormError && (
              <div className="rounded-xl border border-[#E6C5BF] bg-[#FBF2F0] p-3 text-xs font-semibold text-[#8F3526]">
                {inviteFormError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="e.g., Ananya Sharma"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@escapdetravels.com"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Assign Role *
              </label>
              <select
                required
                value={inviteRoleId}
                onChange={(e) => setInviteRoleId(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F]"
              >
                {assignableRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.permissionCount} permissions)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E8E2D8] pt-4">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={inviteSubmitting}
                className="rounded-xl bg-[#915C27] px-5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-50"
              >
                {inviteSubmitting ? 'Creating Invitation...' : 'Create & Send Invitation'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit / Change Role Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit User & Role Assignment"
        subtitle={editTarget ? `Update profile or role for ${editTarget.email}` : undefined}
        maxWidth="md"
      >
        {editTarget && (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            {editError && (
              <div className="rounded-xl border border-[#E6C5BF] bg-[#FBF2F0] p-3 text-xs font-semibold text-[#8F3526]">
                {editError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Assigned Role *
              </label>
              <select
                value={editRoleId}
                disabled={editTarget.entryType === 'user' && editTarget.id === currentUser?.id}
                onChange={(e) => setEditRoleId(e.target.value)}
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F] disabled:bg-[#FAF8F4] disabled:text-[#746B60]"
              >
                {assignableRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              {editTarget.entryType === 'user' && editTarget.id === currentUser?.id && (
                <p className="mt-1 text-[11px] text-[#746B60]">
                  You cannot change your own assigned role.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-[#E8E2D8] pt-4">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="rounded-xl bg-[#915C27] px-5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-50"
              >
                {editSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Details Modal */}
      <Modal
        isOpen={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget?.name || 'User Details'}
        subtitle={viewTarget?.email}
        maxWidth="lg"
      >
        {viewTarget && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E8E2D8] bg-[#FAF8F4] p-4">
              <div>
                <p className="text-[11px] text-[#746B60]">Assigned Role</p>
                <p className="font-bold text-[#29271F] mt-0.5">{viewTarget.roleName}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#746B60]">Account Status</p>
                <div className="mt-1">{renderAccountStatusBadge(viewTarget)}</div>
              </div>
              <div>
                <p className="text-[11px] text-[#746B60]">Invitation Status</p>
                <div className="mt-1">{renderInvitationStatusBadge(viewTarget)}</div>
              </div>
              <div>
                <p className="text-[11px] text-[#746B60]">Active Sessions</p>
                <p className="font-semibold text-[#29271F] mt-0.5">
                  {viewTarget.activeSessionCount} active session(s)
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#746B60]">Last Login</p>
                <p className="font-medium text-[#29271F] mt-0.5">
                  {viewTarget.lastLoginAt ? new Date(viewTarget.lastLoginAt).toLocaleString() : 'Never'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#746B60]">Invited By</p>
                <p className="font-medium text-[#29271F] mt-0.5">
                  {viewTarget.invitedBy?.name || viewTarget.invitedBy?.email || 'Direct Setup'}
                </p>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#29271F] mb-2">Effective Role Permissions</h4>
              {viewLoading ? (
                <p className="text-[#746B60]">Loading permissions...</p>
              ) : Object.keys(viewPermissions).length === 0 ? (
                <p className="text-[#746B60]">No permissions assigned to this role.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                  {Object.entries(viewPermissions).map(([modKey, acts]) => (
                    <div
                      key={modKey}
                      className="rounded-xl border border-[#E8E2D8] bg-[#FFFDFC] p-2.5"
                    >
                      <p className="font-semibold text-[#29271F] capitalize">
                        {modKey.replace('_', ' ')}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#505C28] capitalize">
                        {(acts || []).join(', ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivateConfirm}
        title="Deactivate User Account"
        message={
          deactivateTarget
            ? `Deactivate "${deactivateTarget.name}" (${deactivateTarget.email})? Any active sessions will be terminated immediately and they will no longer be able to log in.`
            : ''
        }
        confirmLabel="Deactivate & Revoke Sessions"
        variant="danger"
        isSubmitting={actionBusy}
      />

      <ConfirmationDialog
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        onConfirm={handleRevokeConfirm}
        title="Revoke Pending Invitation"
        message={
          revokeTarget
            ? `Revoke the pending invitation for ${revokeTarget.email}? Their invitation link will immediately stop working.`
            : ''
        }
        confirmLabel="Revoke Invitation"
        variant="danger"
        isSubmitting={actionBusy}
      />
    </div>
  )
}
