import { Router, type IRouter } from 'express'
import { z } from 'zod'
import { recordActivityLog } from '../lib/activityLog.js'
import { prisma } from '../lib/prisma.js'
import {
  RBAC_ACTIONS,
  RBAC_MODULE_DEFINITIONS,
  ensureDefaultRbacBootstrap,
  hasPermissionInMap,
  normalizePermissionsInput,
  permissionsRowsToMap,
  slugifyRoleName,
  type RbacAction,
  type RbacModule,
} from '../lib/rbac.js'
import { requireAnyPermission, requirePermission } from '../middleware/auth.js'

const router: IRouter = Router()

const roleBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Role name must be at least 2 characters.')
    .max(80, 'Role name cannot exceed 80 characters.'),
  description: z
    .string()
    .trim()
    .max(400, 'Description cannot exceed 400 characters.')
    .optional()
    .default(''),
  permissions: z.record(z.string(), z.array(z.string())).optional().default({}),
})

const duplicateRoleSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
})

function serializeRole(role: {
  id: string
  name: string
  slug: string
  description: string | null
  isSystem: boolean
  isEditable: boolean
  createdAt: Date
  updatedAt: Date
  permissions: Array<{ module: string; action: string }>
  _count?: { users: number; invitations: number }
}) {
  const permissionMap = permissionsRowsToMap(role.permissions)
  return {
    id: role.id,
    name: role.name,
    slug: role.slug,
    description: role.description ?? '',
    isSystem: role.isSystem,
    isEditable: role.isEditable,
    permissions: permissionMap,
    permissionCount: role.permissions.length,
    userCount: role._count?.users ?? 0,
    invitationCount: role._count?.invitations ?? 0,
    createdAt: role.createdAt.toISOString(),
    updatedAt: role.updatedAt.toISOString(),
  }
}

async function resolveUniqueRoleSlug(baseName: string, excludeRoleId?: string): Promise<string> {
  const baseSlug = slugifyRoleName(baseName)
  let candidate = baseSlug
  let attempt = 1
  while (true) {
    const existing = await prisma.role.findFirst({
      where: {
        slug: candidate,
        ...(excludeRoleId ? { id: { not: excludeRoleId } } : {}),
      },
      select: { id: true },
    })
    if (!existing) return candidate
    attempt += 1
    candidate = `${baseSlug}-${attempt}`
  }
}

function findDisallowedPermissionsForActor(
  actorIsSuperAdmin: boolean,
  actorPermissions: Partial<Record<RbacModule, RbacAction[]>>,
  requestedPairs: Array<{ module: RbacModule; action: RbacAction }>,
): string[] {
  if (actorIsSuperAdmin) return []
  const disallowed: string[] = []
  for (const pair of requestedPairs) {
    if (!hasPermissionInMap(actorPermissions, pair.module, pair.action)) {
      disallowed.push(`${pair.module}:${pair.action}`)
    }
  }
  return disallowed
}

router.get(
  '/catalog',
  requireAnyPermission([
    ['roles', 'view'],
    ['users', 'view'],
    ['users', 'create'],
    ['users', 'edit'],
  ]),
  async (_req, res) => {
    await ensureDefaultRbacBootstrap()
    res.json({
      modules: RBAC_MODULE_DEFINITIONS,
      actions: RBAC_ACTIONS,
    })
  },
)

router.get(
  '/',
  requireAnyPermission([
    ['roles', 'view'],
    ['users', 'view'],
    ['users', 'create'],
    ['users', 'edit'],
  ]),
  async (_req, res) => {
    try {
      await ensureDefaultRbacBootstrap()
      const roles = await prisma.role.findMany({
        include: {
          permissions: {
            select: { module: true, action: true },
          },
          _count: {
            select: {
              users: true,
              invitations: true,
            },
          },
        },
        orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
      })

      res.json({
        roles: roles.map(serializeRole),
        catalog: {
          modules: RBAC_MODULE_DEFINITIONS,
          actions: RBAC_ACTIONS,
        },
      })
    } catch (err) {
      console.error('[Roles] List error:', err)
      res.status(500).json({ error: 'Failed to load roles.' })
    }
  },
)

router.get('/:id', requirePermission('roles', 'view'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const role = await prisma.role.findUnique({
      where: { id: req.params.id },
      include: {
        permissions: { select: { module: true, action: true } },
        _count: { select: { users: true, invitations: true } },
      },
    })
    if (!role) {
      res.status(404).json({ error: 'Role not found.' })
      return
    }
    res.json({ role: serializeRole(role) })
  } catch (err) {
    console.error('[Roles] Detail error:', err)
    res.status(500).json({ error: 'Failed to load role details.' })
  }
})

router.post('/', requirePermission('roles', 'create'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const parsed = roleBodySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid role payload.' })
      return
    }

    const { name, description, permissions } = parsed.data
    const pairs = normalizePermissionsInput(permissions)
    const actor = req.adminUser!

    const disallowed = findDisallowedPermissionsForActor(
      actor.isSuperAdmin,
      actor.permissions,
      pairs,
    )
    if (disallowed.length > 0) {
      res.status(403).json({
        error: `Privilege escalation blocked: you cannot grant permissions you do not hold (${disallowed.slice(0, 3).join(', ')}).`,
      })
      return
    }

    const existingName = await prisma.role.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    })
    if (existingName) {
      res.status(409).json({ error: `A role named "${name}" already exists.` })
      return
    }

    const slug = await resolveUniqueRoleSlug(name)
    const created = await prisma.role.create({
      data: {
        name,
        slug,
        description: description || null,
        isSystem: false,
        isEditable: true,
        permissions: {
          create: pairs,
        },
      },
      include: {
        permissions: { select: { module: true, action: true } },
        _count: { select: { users: true, invitations: true } },
      },
    })

    await recordActivityLog({
      action: 'ROLE_CREATED',
      entityType: 'Role',
      entityId: created.id,
      description: `Created role "${created.name}" with ${pairs.length} permission(s).`,
      metadata: { slug: created.slug, permissionCount: pairs.length },
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.status(201).json({ role: serializeRole(created) })
  } catch (err) {
    console.error('[Roles] Create error:', err)
    res.status(500).json({ error: 'Failed to create role.' })
  }
})

router.patch('/:id', requirePermission('roles', 'edit'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const parsed = roleBodySchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid role payload.' })
      return
    }

    const existing = await prisma.role.findUnique({
      where: { id: req.params.id },
      include: { permissions: true },
    })
    if (!existing) {
      res.status(404).json({ error: 'Role not found.' })
      return
    }

    if (existing.isSystem || !existing.isEditable) {
      res.status(403).json({
        error: 'The built-in Super Admin role is system-protected and cannot be modified.',
      })
      return
    }

    const actor = req.adminUser!
    if (!actor.isSuperAdmin && actor.rbacRole?.id === existing.id) {
      res.status(403).json({
        error: 'You cannot modify permissions on your own currently assigned role.',
      })
      return
    }

    const { name, description, permissions } = parsed.data
    const pairs = normalizePermissionsInput(permissions)
    const disallowed = findDisallowedPermissionsForActor(
      actor.isSuperAdmin,
      actor.permissions,
      pairs,
    )
    if (disallowed.length > 0) {
      res.status(403).json({
        error: `Privilege escalation blocked: you cannot grant permissions you do not hold (${disallowed.slice(0, 3).join(', ')}).`,
      })
      return
    }

    const nameConflict = await prisma.role.findFirst({
      where: {
        id: { not: existing.id },
        name: { equals: name, mode: 'insensitive' },
      },
      select: { id: true },
    })
    if (nameConflict) {
      res.status(409).json({ error: `Another role named "${name}" already exists.` })
      return
    }

    const nextSlug =
      name.toLowerCase() === existing.name.toLowerCase()
        ? existing.slug
        : await resolveUniqueRoleSlug(name, existing.id)

    const updated = await prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { roleId: existing.id } })
      return tx.role.update({
        where: { id: existing.id },
        data: {
          name,
          slug: nextSlug,
          description: description || null,
          permissions: {
            create: pairs,
          },
        },
        include: {
          permissions: { select: { module: true, action: true } },
          _count: { select: { users: true, invitations: true } },
        },
      })
    })

    await recordActivityLog({
      action: 'ROLE_UPDATED',
      entityType: 'Role',
      entityId: updated.id,
      description: `Updated role "${updated.name}" (${pairs.length} permissions assigned).`,
      metadata: {
        previousName: existing.name,
        newName: updated.name,
        permissionCount: pairs.length,
      },
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.json({ role: serializeRole(updated) })
  } catch (err) {
    console.error('[Roles] Update error:', err)
    res.status(500).json({ error: 'Failed to update role.' })
  }
})

router.post('/:id/duplicate', requirePermission('roles', 'create'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const parsed = duplicateRoleSchema.safeParse(req.body ?? {})
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid duplicate payload.' })
      return
    }

    const source = await prisma.role.findUnique({
      where: { id: req.params.id },
      include: { permissions: true },
    })
    if (!source) {
      res.status(404).json({ error: 'Source role not found.' })
      return
    }

    const actor = req.adminUser!
    const sourcePairs = normalizePermissionsInput(permissionsRowsToMap(source.permissions))
    const disallowed = findDisallowedPermissionsForActor(
      actor.isSuperAdmin,
      actor.permissions,
      sourcePairs,
    )
    if (disallowed.length > 0) {
      res.status(403).json({
        error: 'You cannot duplicate a role that includes permissions higher than your own.',
      })
      return
    }

    let copyName = parsed.data.name?.trim() || `${source.name} (Copy)`
    let suffix = 2
    while (
      await prisma.role.findFirst({
        where: { name: { equals: copyName, mode: 'insensitive' } },
        select: { id: true },
      })
    ) {
      copyName = `${source.name} (Copy ${suffix})`
      suffix += 1
    }

    const slug = await resolveUniqueRoleSlug(copyName)
    const created = await prisma.role.create({
      data: {
        name: copyName,
        slug,
        description: source.description,
        isSystem: false,
        isEditable: true,
        permissions: {
          create: sourcePairs,
        },
      },
      include: {
        permissions: { select: { module: true, action: true } },
        _count: { select: { users: true, invitations: true } },
      },
    })

    await recordActivityLog({
      action: 'ROLE_DUPLICATED',
      entityType: 'Role',
      entityId: created.id,
      description: `Duplicated role "${source.name}" into "${created.name}".`,
      metadata: { sourceRoleId: source.id, newRoleId: created.id },
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.status(201).json({ role: serializeRole(created) })
  } catch (err) {
    console.error('[Roles] Duplicate error:', err)
    res.status(500).json({ error: 'Failed to duplicate role.' })
  }
})

router.delete('/:id', requirePermission('roles', 'delete'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const role = await prisma.role.findUnique({
      where: { id: req.params.id },
      include: {
        _count: {
          select: {
            users: true,
          },
        },
      },
    })
    if (!role) {
      res.status(404).json({ error: 'Role not found.' })
      return
    }

    if (role.isSystem) {
      res.status(403).json({ error: 'The built-in Super Admin role cannot be deleted.' })
      return
    }

    const pendingInvites = await prisma.userInvitation.count({
      where: { roleId: role.id, status: 'PENDING' },
    })

    if (role._count.users > 0 || pendingInvites > 0) {
      res.status(409).json({
        error: `Cannot delete role "${role.name}" while it is assigned to ${role._count.users} user(s) and ${pendingInvites} pending invitation(s). Reassign or revoke them first.`,
      })
      return
    }

    await prisma.$transaction(async (tx) => {
      // Remove historical non-pending invitation references so FK Restrict stays clean
      await tx.userInvitation.deleteMany({
        where: { roleId: role.id, status: { not: 'PENDING' } },
      })
      await tx.role.delete({ where: { id: role.id } })
    })

    await recordActivityLog({
      action: 'ROLE_DELETED',
      entityType: 'Role',
      entityId: role.id,
      description: `Deleted custom role "${role.name}".`,
      metadata: { slug: role.slug },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({ deleted: true, id: role.id })
  } catch (err) {
    console.error('[Roles] Delete error:', err)
    res.status(500).json({ error: 'Failed to delete role.' })
  }
})

export default router
