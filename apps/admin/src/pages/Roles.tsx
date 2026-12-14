import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckSquare,
  Copy,
  Edit3,
  Eye,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Square,
  Trash2,
  Users,
} from 'lucide-react'
import { ConfirmationDialog } from '../components/destinations/ConfirmationDialog'
import { Badge } from '../components/ui/Badge'
import { Drawer } from '../components/ui/Drawer'
import { useAuth } from '../context/AuthContext'
import {
  ApiError,
  rolesApi,
  type ApiRole,
  type PermissionMap,
  type RbacAction,
  type RbacModule,
  type RbacModuleDefinition,
} from '../lib/api'

const ACTION_LABELS: Record<RbacAction, string> = {
  view: 'View',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete',
  publish: 'Publish',
  export: 'Export',
  manage: 'Manage',
}

function clonePermissions(map: PermissionMap): PermissionMap {
  const next: PermissionMap = {}
  for (const [k, v] of Object.entries(map)) {
    if (Array.isArray(v) && v.length > 0) {
      next[k as RbacModule] = [...v]
    }
  }
  return next
}

export const Roles: React.FC = () => {
  const { user: currentUser, hasPermission } = useAuth()
  const canCreate = hasPermission('roles', 'create')
  const canEdit = hasPermission('roles', 'edit')
  const canDelete = hasPermission('roles', 'delete')

  const [roles, setRoles] = useState<ApiRole[]>([])
  const [modules, setModules] = useState<RbacModuleDefinition[]>([])
  const [actions, setActions] = useState<RbacAction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  )

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | 'view'>('create')
  const [activeRole, setActiveRole] = useState<ApiRole | null>(null)
  const [roleName, setRoleName] = useState('')
  const [roleDescription, setRoleDescription] = useState('')
  const [permissionMap, setPermissionMap] = useState<PermissionMap>({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [deleteTarget, setDeleteTarget] = useState<ApiRole | null>(null)
  const [deleting, setDeleting] = useState(false)

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setFeedback({ type, message })
  }, [])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 4500)
    return () => clearTimeout(timer)
  }, [feedback])

  const loadRoles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await rolesApi.list()
      setRoles(res.roles)
      setModules(res.catalog.modules)
      setActions(res.catalog.actions)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load roles and permissions.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRoles()
  }, [loadRoles])

  const actorCanGrant = useCallback(
    (modKey: RbacModule, action: RbacAction): boolean => {
      if (currentUser?.isSuperAdmin) return true
      return hasPermission(modKey, action)
    },
    [currentUser?.isSuperAdmin, hasPermission],
  )

  const isReadOnlyDrawer =
    drawerMode === 'view' || Boolean(activeRole?.isSystem || activeRole?.isEditable === false)

  const openCreateDrawer = () => {
    setDrawerMode('create')
    setActiveRole(null)
    setRoleName('')
    setRoleDescription('')
    setPermissionMap({ dashboard: ['view'] })
    setFormError(null)
    setDrawerOpen(true)
  }

  const openRoleDrawer = (role: ApiRole, mode: 'edit' | 'view') => {
    const resolvedMode =
      mode === 'edit' && (role.isSystem || !role.isEditable || !canEdit) ? 'view' : mode
    setDrawerMode(resolvedMode)
    setActiveRole(role)
    setRoleName(role.name)
    setRoleDescription(role.description)
    setPermissionMap(clonePermissions(role.permissions))
    setFormError(null)
    setDrawerOpen(true)
  }

  const togglePermissionCell = (modKey: RbacModule, action: RbacAction) => {
    if (isReadOnlyDrawer || !actorCanGrant(modKey, action)) return
    setPermissionMap((prev) => {
      const current = new Set(prev[modKey] ?? [])
      const modDef = modules.find((m) => m.key === modKey)
      const supportsView = modDef?.actions.includes('view') ?? false

      if (current.has(action)) {
        if (action === 'view') {
          current.clear()
        } else {
          current.delete(action)
        }
      } else {
        current.add(action)
        if (action !== 'view' && supportsView && actorCanGrant(modKey, 'view')) {
          current.add('view')
        }
      }

      const next = { ...prev }
      if (current.size === 0) {
        delete next[modKey]
      } else {
        next[modKey] = Array.from(current)
      }
      return next
    })
  }

  const toggleModuleRow = (mod: RbacModuleDefinition) => {
    if (isReadOnlyDrawer) return
    const grantableActions = mod.actions.filter((a) => actorCanGrant(mod.key, a))
    if (grantableActions.length === 0) return

    setPermissionMap((prev) => {
      const current = new Set(prev[mod.key] ?? [])
      const allSelected = grantableActions.every((a) => current.has(a))
      const next = { ...prev }
      if (allSelected) {
        delete next[mod.key]
      } else {
        next[mod.key] = [...grantableActions]
      }
      return next
    })
  }

  const toggleActionColumn = (action: RbacAction) => {
    if (isReadOnlyDrawer) return
    const eligibleModules = modules.filter(
      (m) => m.actions.includes(action) && actorCanGrant(m.key, action),
    )
    if (eligibleModules.length === 0) return

    setPermissionMap((prev) => {
      const allChecked = eligibleModules.every((m) => prev[m.key]?.includes(action))
      const next = clonePermissions(prev)

      for (const mod of eligibleModules) {
        const current = new Set(next[mod.key] ?? [])
        if (allChecked) {
          if (action === 'view') {
            current.clear()
          } else {
            current.delete(action)
          }
        } else {
          current.add(action)
          if (action !== 'view' && mod.actions.includes('view') && actorCanGrant(mod.key, 'view')) {
            current.add('view')
          }
        }
        if (current.size === 0) {
          delete next[mod.key]
        } else {
          next[mod.key] = Array.from(current)
        }
      }
      return next
    })
  }

  const handleSelectAll = () => {
    if (isReadOnlyDrawer) return
    const next: PermissionMap = {}
    for (const mod of modules) {
      const grantable = mod.actions.filter((a) => actorCanGrant(mod.key, a))
      if (grantable.length > 0) {
        next[mod.key] = grantable
      }
    }
    setPermissionMap(next)
  }

  const handleClearAll = () => {
    if (isReadOnlyDrawer) return
    setPermissionMap({})
  }

  const totalSelectedCount = useMemo(
    () =>
      Object.values(permissionMap).reduce(
        (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
        0,
      ),
    [permissionMap],
  )

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isReadOnlyDrawer) return
    setFormError(null)

    if (roleName.trim().length < 2) {
      setFormError('Role name must be at least 2 characters.')
      return
    }

    setSaving(true)
    try {
      if (drawerMode === 'create') {
        const res = await rolesApi.create({
          name: roleName.trim(),
          description: roleDescription.trim(),
          permissions: permissionMap,
        })
        notify('success', `Created role "${res.role.name}".`)
      } else if (activeRole) {
        const res = await rolesApi.update(activeRole.id, {
          name: roleName.trim(),
          description: roleDescription.trim(),
          permissions: permissionMap,
        })
        notify('success', `Updated role "${res.role.name}".`)
      }
      setDrawerOpen(false)
      await loadRoles()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Failed to save role.')
    } finally {
      setSaving(false)
    }
  }

  const handleDuplicate = async (role: ApiRole) => {
    try {
      const res = await rolesApi.duplicate(role.id)
      notify('success', `Duplicated "${role.name}" into "${res.role.name}".`)
      await loadRoles()
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to duplicate role.')
    }
  }

  const handleDeleteRole = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await rolesApi.remove(deleteTarget.id)
      notify('success', `Deleted role "${deleteTarget.name}".`)
      setDeleteTarget(null)
      await loadRoles()
    } catch (err) {
      notify('error', err instanceof ApiError ? err.message : 'Failed to delete role.')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const groupedModules = useMemo(() => {
    const groups: Array<{ category: string; items: RbacModuleDefinition[] }> = []
    for (const mod of modules) {
      let group = groups.find((g) => g.category === mod.category)
      if (!group) {
        group = { category: mod.category, items: [] }
        groups.push(group)
      }
      group.items.push(mod)
    }
    return groups
  }, [modules])

  return (
    <div className="space-y-6 text-[#29271F]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DDD6CB] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#29271F] font-display">
              Roles &amp; Permissions
            </h2>
            <span className="rounded bg-[#EAF0D8] px-2 py-0.5 text-xs font-semibold text-[#3C451F] border border-[#D4DFB1]">
              {roles.length} Roles Configured
            </span>
          </div>
          <p className="text-xs text-[#746B60] mt-0.5">
            Define custom Admin Portal roles and granular module/action permission matrices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRoles}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#FAF8F4] transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          {canCreate && (
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] px-4 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Create Role</span>
            </button>
          )}
        </div>
      </div>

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

      {/* Roles Table */}
      <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#DDD6CB] bg-[#FAF8F4] text-[11px] font-bold text-[#746B60] uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Permissions Summary</th>
                <th className="py-3.5 px-4">Assigned Users</th>
                <th className="py-3.5 px-4">Created / Updated</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E2D8]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#746B60]">
                    Loading roles and permission matrices...
                  </td>
                </tr>
              ) : roles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#746B60]">
                    No roles found.
                  </td>
                </tr>
              ) : (
                roles.map((role) => {
                  const grantedModuleKeys = Object.keys(role.permissions)
                  const inUse = role.userCount > 0 || role.invitationCount > 0
                  const isOwnRole =
                    !currentUser?.isSuperAdmin && currentUser?.rbacRole?.id === role.id
                  const roleBlockedFromEdit = role.isSystem || !role.isEditable || isOwnRole

                  return (
                    <tr key={role.id} className="hover:bg-[#FAF8F4]/70 transition-colors">
                      <td className="py-4 px-4 align-top max-w-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-[#29271F] font-display">
                            {role.name}
                          </span>
                          {role.isSystem ? (
                            <Badge variant="bronze" size="sm">
                              <Lock className="h-2.5 w-2.5" />
                              System Protected
                            </Badge>
                          ) : (
                            <Badge variant="olive" size="sm">
                              Custom / Editable
                            </Badge>
                          )}
                        </div>
                        {role.description && (
                          <p className="mt-1 text-xs text-[#746B60] leading-relaxed">
                            {role.description}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 align-top">
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#505C28]" />
                          <span className="font-semibold text-[#29271F]">
                            {role.permissionCount} permissions across {grantedModuleKeys.length} modules
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1 max-w-md">
                          {grantedModuleKeys.slice(0, 6).map((modKey) => {
                            const modDef = modules.find((m) => m.key === modKey)
                            return (
                              <span
                                key={modKey}
                                className="rounded bg-[#FAF8F4] border border-[#E8E2D8] px-1.5 py-0.5 text-[10px] font-medium text-[#514A41]"
                              >
                                {modDef?.label || modKey}
                              </span>
                            )
                          })}
                          {grantedModuleKeys.length > 6 && (
                            <span className="rounded bg-[#FAF3E4] border border-[#E8CDA9] px-1.5 py-0.5 text-[10px] font-semibold text-[#82520F]">
                              +{grantedModuleKeys.length - 6} more
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E2D8] bg-[#FAF8F4] px-2.5 py-1 text-xs font-semibold text-[#29271F]">
                          <Users className="h-3.5 w-3.5 text-[#746B60]" />
                          <span>{role.userCount} Active/Inactive</span>
                        </div>
                        {role.invitationCount > 0 && (
                          <p className="mt-1 text-[11px] text-[#82520F]">
                            +{role.invitationCount} invitation record(s)
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 align-top whitespace-nowrap text-[11px] text-[#746B60]">
                        <div>Created: {new Date(role.createdAt).toLocaleDateString()}</div>
                        <div className="mt-0.5">
                          Updated: {new Date(role.updatedAt).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openRoleDrawer(role, 'view')}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>

                          {canEdit && !roleBlockedFromEdit && (
                            <button
                              type="button"
                              onClick={() => openRoleDrawer(role, 'edit')}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E8CDA9] bg-[#FBF6EF] px-2.5 py-1.5 text-[11px] font-semibold text-[#915C27] hover:bg-[#F5EBD9] transition-colors"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                          )}

                          {canCreate && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(role)}
                              title="Duplicate role"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2.5 py-1.5 text-[11px] font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Duplicate</span>
                            </button>
                          )}

                          {canDelete && !role.isSystem && (
                            <button
                              type="button"
                              disabled={inUse}
                              onClick={() => setDeleteTarget(role)}
                              title={
                                inUse
                                  ? 'Reassign or remove all assigned users/invitations before deleting'
                                  : 'Delete custom role'
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E6C5BF] bg-[#FBF2F0] px-2.5 py-1.5 text-[11px] font-semibold text-[#A33E32] hover:bg-[#F7E3DF] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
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
      </div>

      {/* Role Create / Edit / View Matrix Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          drawerMode === 'create'
            ? 'Create Custom Role'
            : isReadOnlyDrawer
              ? `Role Details: ${activeRole?.name || ''}`
              : `Edit Role: ${activeRole?.name || ''}`
        }
        subtitle={
          activeRole?.isSystem
            ? 'Built-in Super Admin permissions are locked and always grant full access.'
            : 'Configure exact module visibility and action permissions enforced by the backend API.'
        }
        maxWidth="5xl"
      >
        <form onSubmit={handleSaveRole} className="space-y-6">
          {formError && (
            <div className="rounded-xl border border-[#E6C5BF] bg-[#FBF2F0] px-4 py-3 text-xs font-semibold text-[#8F3526]">
              {formError}
            </div>
          )}

          {activeRole?.isSystem && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#E8CDA9] bg-[#FAF3E4] p-4 text-xs text-[#6B4610]">
              <Shield className="h-4 w-4 shrink-0 mt-0.5 text-[#915C27]" />
              <div>
                <p className="font-bold">Protected Built-In Super Admin Role</p>
                <p className="mt-0.5">
                  This system role is protected against modification or deletion so administrative access cannot be accidentally locked out.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Role Name *
              </label>
              <input
                type="text"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                disabled={isReadOnlyDrawer}
                required
                placeholder="e.g., Content Editor, Regional Sales Lead"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F] disabled:bg-[#FAF8F4] disabled:text-[#746B60]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#514A41] mb-1">
                Role Description
              </label>
              <input
                type="text"
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
                disabled={isReadOnlyDrawer}
                placeholder="Concise summary of this role's operational scope"
                className="w-full rounded-xl border border-[#8E8476] bg-[#FFFDFC] px-3 py-2 text-sm text-[#29271F] disabled:bg-[#FAF8F4] disabled:text-[#746B60]"
              />
            </div>
          </div>

          {/* Permission Matrix Header & Bulk Actions */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DDD6CB] bg-[#FAF8F4] px-4 py-3">
              <div>
                <h4 className="text-sm font-bold text-[#29271F] font-display">
                  Permissions Matrix
                </h4>
                <p className="text-[11px] text-[#746B60]">
                  {totalSelectedCount} permission(s) enabled · Click any column header to toggle an action across all modules, or click a module row toggle.
                </p>
              </div>

              {!isReadOnlyDrawer && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DFB1] bg-[#EAF0D8] px-3 py-1.5 text-xs font-semibold text-[#3C451F] hover:bg-[#DDE7C1] transition-colors"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-3 py-1.5 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7] transition-colors"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DDD6CB] bg-[#FAF8F4]">
                    <tr>
                      <th className="py-3 px-4 font-bold text-[#514A41] min-w-[260px]">
                        Module
                      </th>
                      {actions.map((action) => (
                        <th key={action} className="py-3 px-2.5 text-center font-bold text-[#514A41]">
                          <button
                            type="button"
                            disabled={isReadOnlyDrawer}
                            onClick={() => toggleActionColumn(action)}
                            title={
                              isReadOnlyDrawer
                                ? ACTION_LABELS[action]
                                : `Toggle ${ACTION_LABELS[action]} across all applicable modules`
                            }
                            className="inline-flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 hover:bg-[#EFE9DE] disabled:hover:bg-transparent transition-colors"
                          >
                            <span className="text-[11px] uppercase tracking-wider">
                              {ACTION_LABELS[action]}
                            </span>
                          </button>
                        </th>
                      ))}
                      <th className="py-3 px-3 text-right font-bold text-[#514A41] text-[11px] uppercase">
                        Row
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E2D8]">
                    {groupedModules.map((group) => (
                      <React.Fragment key={group.category}>
                        <tr className="bg-[#FAF8F4]/60">
                          <td
                            colSpan={actions.length + 2}
                            className="py-2 px-4 text-[10px] font-bold uppercase tracking-wider text-[#746B60]"
                          >
                            {group.category}
                          </td>
                        </tr>
                        {group.items.map((mod) => {
                          const rowSelected = permissionMap[mod.key] ?? []
                          const grantable = mod.actions.filter((a) => actorCanGrant(mod.key, a))
                          const allRowSelected =
                            grantable.length > 0 && grantable.every((a) => rowSelected.includes(a))

                          return (
                            <tr key={mod.key} className="hover:bg-[#FAF8F4]/70">
                              <td className="py-3 px-4 align-top">
                                <div className="font-semibold text-[#29271F]">{mod.label}</div>
                                <p className="text-[11px] text-[#746B60] mt-0.5 leading-snug">
                                  {mod.description}
                                </p>
                              </td>

                              {actions.map((action) => {
                                const supported = mod.actions.includes(action)
                                if (!supported) {
                                  return (
                                    <td
                                      key={action}
                                      className="py-3 px-2.5 text-center text-[#C4BCB0]"
                                    >
                                      —
                                    </td>
                                  )
                                }

                                const checked = rowSelected.includes(action)
                                const permittedToGrant = actorCanGrant(mod.key, action)

                                return (
                                  <td key={action} className="py-3 px-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      aria-label={`${mod.label} - ${ACTION_LABELS[action]}`}
                                      checked={checked}
                                      disabled={isReadOnlyDrawer || !permittedToGrant}
                                      onChange={() => togglePermissionCell(mod.key, action)}
                                      className="h-4 w-4 rounded border-[#8E8476] accent-[#647332] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                                    />
                                  </td>
                                )
                              })}

                              <td className="py-3 px-3 text-right whitespace-nowrap">
                                {!isReadOnlyDrawer && grantable.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => toggleModuleRow(mod)}
                                    className="rounded-lg border border-[#DDD6CB] bg-[#FFFDFC] px-2 py-1 text-[10px] font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
                                  >
                                    {allRowSelected ? 'Clear' : 'All'}
                                  </button>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E8E2D8] pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded-xl border border-[#DDD6CB] bg-[#FFFDFC] px-4 py-2 text-xs font-semibold text-[#514A41] hover:bg-[#F2EEE7]"
            >
              {isReadOnlyDrawer ? 'Close' : 'Cancel'}
            </button>
            {!isReadOnlyDrawer && (
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#915C27] px-5 py-2 text-xs font-semibold text-[#FFFDFC] hover:bg-[#74481E] disabled:opacity-60 shadow-xs"
              >
                {saving
                  ? 'Saving Role...'
                  : drawerMode === 'create'
                    ? 'Create Role'
                    : 'Save Role Changes'}
              </button>
            )}
          </div>
        </form>
      </Drawer>

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRole}
        title="Delete Custom Role"
        message={
          deleteTarget
            ? `Permanently delete custom role "${deleteTarget.name}"? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Role"
        variant="danger"
        isSubmitting={deleting}
      />
    </div>
  )
}
