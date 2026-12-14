import crypto from 'crypto'
import { Router, type IRouter, type Request } from 'express'
import { InvitationStatus, UserRole } from '@prisma/client'
import { z } from 'zod'
import { recordActivityLog } from '../lib/activityLog.js'
import { isEmailDeliveryConfigured, sendInvitationEmail } from '../lib/email.js'
import { prisma } from '../lib/prisma.js'
import {
  ensureDefaultRbacBootstrap,
  hasPermissionInMap,
  permissionsRowsToMap,
  type RbacAction,
  type RbacModule,
} from '../lib/rbac.js'
import { hashSessionToken, requireAnyPermission, requirePermission } from '../middleware/auth.js'

const router: IRouter = Router()
const INVITATION_TTL_HOURS = 72

const inviteUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name cannot exceed 120 characters.'),
  email: z.string().trim().email('Enter a valid email address.').max(180),
  roleId: z.string().uuid('Please select a valid role.'),
})

const updateUserSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120).optional(),
  roleId: z.string().uuid('Please select a valid role.').optional(),
})

function resolveAdminPortalOrigin(req: Request): string {
  const configured = process.env.ADMIN_PORTAL_ORIGIN?.trim()
  if (configured) return configured.replace(/\/$/, '')
  const originHeader = req.headers.origin
  if (typeof originHeader === 'string' && /^https?:\/\//i.test(originHeader)) {
    return originHeader.replace(/\/$/, '')
  }
  return 'http://localhost:5173'
}

function buildAcceptUrl(req: Request, rawToken: string): string {
  const base = resolveAdminPortalOrigin(req)
  return `${base}/accept-invitation?token=${encodeURIComponent(rawToken)}`
}

function actorCanAssignRole(
  actorIsSuperAdmin: boolean,
  actorPermissions: Partial<Record<RbacModule, RbacAction[]>>,
  targetRole: {
    isSystem: boolean
    slug: string
    permissions: Array<{ module: string; action: string }>
  },
): boolean {
  if (actorIsSuperAdmin) return true
  if (targetRole.isSystem || targetRole.slug === 'super-admin') return false
  for (const perm of targetRole.permissions) {
    if (!hasPermissionInMap(actorPermissions, perm.module as RbacModule, perm.action as RbacAction)) {
      return false
    }
  }
  return true
}

function targetIsSuperAdminRole(target: {
  role?: UserRole
  rbacRole?: { isSystem: boolean; slug: string } | null
}): boolean {
  return (
    target.role === UserRole.SUPER_ADMIN ||
    target.rbacRole?.isSystem === true ||
    target.rbacRole?.slug === 'super-admin'
  )
}

async function countActiveSuperAdmins(): Promise<number> {
  return prisma.user.count({
    where: {
      isActive: true,
      OR: [
        { role: UserRole.SUPER_ADMIN },
        { rbacRole: { isSystem: true } },
        { rbacRole: { slug: 'super-admin' } },
      ],
    },
  })
}

export interface UnifiedDirectoryEntry {
  id: string
  entryType: 'user' | 'invitation'
  name: string
  email: string
  roleId: string | null
  roleName: string
  roleSlug: string | null
  isSystemRole: boolean
  accountStatus: 'ACTIVE' | 'INACTIVE' | 'PENDING_INVITE' | 'REVOKED' | 'EXPIRED'
  invitationStatus: 'DIRECT' | 'ACCEPTED' | 'PENDING' | 'REVOKED' | 'EXPIRED'
  isActive: boolean
  lastLoginAt: string | null
  invitedAt: string | null
  expiresAt: string | null
  acceptedAt: string | null
  createdAt: string
  updatedAt: string
  invitedBy: { id: string; name: string; email: string } | null
  activeSessionCount: number
}

function serializeUserEntry(user: {
  id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  lastLoginAt: Date | null
  createdAt: Date
  updatedAt: Date
  rbacRole: { id: string; name: string; slug: string; isSystem: boolean } | null
  acceptedInvitation: {
    createdAt: Date
    acceptedAt: Date | null
    expiresAt: Date
    invitedBy: { id: string; name: string; email: string } | null
  } | null
  _count: { sessions: number }
}): UnifiedDirectoryEntry {
  const isSuper = user.role === UserRole.SUPER_ADMIN || user.rbacRole?.isSystem === true
  return {
    id: user.id,
    entryType: 'user',
    name: user.name,
    email: user.email,
    roleId: user.rbacRole?.id ?? null,
    roleName: user.rbacRole?.name || (isSuper ? 'Super Admin' : 'Unassigned'),
    roleSlug: user.rbacRole?.slug ?? (isSuper ? 'super-admin' : null),
    isSystemRole: Boolean(user.rbacRole?.isSystem || isSuper),
    accountStatus: user.isActive ? 'ACTIVE' : 'INACTIVE',
    invitationStatus: user.acceptedInvitation ? 'ACCEPTED' : 'DIRECT',
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    invitedAt: user.acceptedInvitation?.createdAt.toISOString() ?? null,
    expiresAt: user.acceptedInvitation?.expiresAt.toISOString() ?? null,
    acceptedAt: user.acceptedInvitation?.acceptedAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    invitedBy: user.acceptedInvitation?.invitedBy ?? null,
    activeSessionCount: user._count.sessions,
  }
}

function serializeInvitationEntry(inv: {
  id: string
  name: string
  email: string
  status: InvitationStatus
  expiresAt: Date
  acceptedAt: Date | null
  revokedAt: Date | null
  createdAt: Date
  updatedAt: Date
  role: { id: string; name: string; slug: string; isSystem: boolean }
  invitedBy: { id: string; name: string; email: string } | null
}): UnifiedDirectoryEntry {
  const effectiveInvStatus =
    inv.status === InvitationStatus.PENDING && inv.expiresAt <= new Date()
      ? 'EXPIRED'
      : (inv.status as 'PENDING' | 'REVOKED' | 'EXPIRED' | 'ACCEPTED')

  const accountStatus: UnifiedDirectoryEntry['accountStatus'] =
    effectiveInvStatus === 'PENDING'
      ? 'PENDING_INVITE'
      : effectiveInvStatus === 'REVOKED'
        ? 'REVOKED'
        : 'EXPIRED'

  return {
    id: inv.id,
    entryType: 'invitation',
    name: inv.name,
    email: inv.email,
    roleId: inv.role.id,
    roleName: inv.role.name,
    roleSlug: inv.role.slug,
    isSystemRole: inv.role.isSystem,
    accountStatus,
    invitationStatus: effectiveInvStatus === 'ACCEPTED' ? 'ACCEPTED' : effectiveInvStatus,
    isActive: false,
    lastLoginAt: null,
    invitedAt: inv.createdAt.toISOString(),
    expiresAt: inv.expiresAt.toISOString(),
    acceptedAt: inv.acceptedAt?.toISOString() ?? null,
    createdAt: inv.createdAt.toISOString(),
    updatedAt: inv.updatedAt.toISOString(),
    invitedBy: inv.invitedBy ?? null,
    activeSessionCount: 0,
  }
}

// Lightweight list of active team members for enquiry/follow-up assignment dropdowns
router.get(
  '/assignable',
  requireAnyPermission([
    ['enquiries', 'manage'],
    ['follow_ups', 'manage'],
    ['users', 'view'],
  ]),
  async (_req, res) => {
    try {
      await ensureDefaultRbacBootstrap()
      const users = await prisma.user.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          rbacRole: { select: { id: true, name: true, slug: true } },
        },
        orderBy: [{ name: 'asc' }],
      })

      res.json({
        users: users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          roleName: u.rbacRole?.name || (u.role === UserRole.SUPER_ADMIN ? 'Super Admin' : 'Team Member'),
        })),
      })
    } catch (err) {
      console.error('[Users] Assignable list error:', err)
      res.status(500).json({ error: 'Failed to load assignable team members.' })
    }
  },
)

router.get('/', requirePermission('users', 'view'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()

    // Auto-mark expired pending invitations cleanly
    await prisma.userInvitation.updateMany({
      where: {
        status: InvitationStatus.PENDING,
        expiresAt: { lte: new Date() },
      },
      data: { status: InvitationStatus.EXPIRED },
    })

    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : ''
    const roleIdFilter = typeof req.query.roleId === 'string' ? req.query.roleId.trim() : ''
    const accountStatusFilter =
      typeof req.query.accountStatus === 'string'
        ? req.query.accountStatus.trim().toUpperCase()
        : 'ALL'
    const invitationStatusFilter =
      typeof req.query.invitationStatus === 'string'
        ? req.query.invitationStatus.trim().toUpperCase()
        : 'ALL'
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(Math.max(1, Number(req.query.limit) || 20), 100)

    const [users, invitations] = await Promise.all([
      prisma.user.findMany({
        include: {
          rbacRole: { select: { id: true, name: true, slug: true, isSystem: true } },
          acceptedInvitation: {
            select: {
              createdAt: true,
              acceptedAt: true,
              expiresAt: true,
              invitedBy: { select: { id: true, name: true, email: true } },
            },
          },
          _count: {
            select: {
              sessions: {
                where: {
                  revokedAt: null,
                  expiresAt: { gt: new Date() },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.userInvitation.findMany({
        where: {
          status: { not: InvitationStatus.ACCEPTED },
        },
        include: {
          role: { select: { id: true, name: true, slug: true, isSystem: true } },
          invitedBy: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ])

    // If a user already has an account (e.g. created directly or via newer invite),
    // avoid showing redundant stale EXPIRED/REVOKED rows for the same email unless none exist.
    const existingEmails = new Set(users.map((u) => u.email.toLowerCase()))
    const allEntries: UnifiedDirectoryEntry[] = [
      ...users.map(serializeUserEntry),
      ...invitations
        .filter((inv) => !existingEmails.has(inv.email.toLowerCase()))
        .map(serializeInvitationEntry),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const stats = {
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.isActive).length,
      inactiveUsers: users.filter((u) => !u.isActive).length,
      pendingInvitations: allEntries.filter((e) => e.invitationStatus === 'PENDING').length,
      totalEntries: allEntries.length,
    }

    const filtered = allEntries.filter((entry) => {
      if (roleIdFilter && roleIdFilter !== 'ALL' && entry.roleId !== roleIdFilter) {
        return false
      }
      if (accountStatusFilter && accountStatusFilter !== 'ALL') {
        if (entry.accountStatus !== accountStatusFilter) return false
      }
      if (invitationStatusFilter && invitationStatusFilter !== 'ALL') {
        if (entry.invitationStatus !== invitationStatusFilter) return false
      }
      if (search) {
        const hay = `${entry.name} ${entry.email} ${entry.roleName}`.toLowerCase()
        if (!hay.includes(search)) return false
      }
      return true
    })

    const total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const safePage = Math.min(page, totalPages)
    const entries = filtered.slice((safePage - 1) * limit, safePage * limit)

    res.json({
      entries,
      total,
      page: safePage,
      limit,
      totalPages,
      stats,
      emailConfigured: isEmailDeliveryConfigured(),
    })
  } catch (err) {
    console.error('[Users] List error:', err)
    res.status(500).json({ error: 'Failed to load user directory.' })
  }
})

router.get('/:id', requirePermission('users', 'view'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        rbacRole: {
          include: { permissions: { select: { module: true, action: true } } },
        },
        acceptedInvitation: {
          select: {
            createdAt: true,
            acceptedAt: true,
            expiresAt: true,
            invitedBy: { select: { id: true, name: true, email: true } },
          },
        },
        _count: {
          select: {
            sessions: {
              where: { revokedAt: null, expiresAt: { gt: new Date() } },
            },
          },
        },
      },
    })

    if (user) {
      res.json({
        entry: serializeUserEntry(user),
        rolePermissions: permissionsRowsToMap(user.rbacRole?.permissions ?? []),
      })
      return
    }

    const invitation = await prisma.userInvitation.findUnique({
      where: { id: req.params.id },
      include: {
        role: {
          include: { permissions: { select: { module: true, action: true } } },
        },
        invitedBy: { select: { id: true, name: true, email: true } },
      },
    })

    if (!invitation) {
      res.status(404).json({ error: 'User or invitation record not found.' })
      return
    }

    res.json({
      entry: serializeInvitationEntry(invitation),
      rolePermissions: permissionsRowsToMap(invitation.role.permissions),
    })
  } catch (err) {
    console.error('[Users] Detail error:', err)
    res.status(500).json({ error: 'Failed to load user details.' })
  }
})

router.post('/invite', requirePermission('users', 'create'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const parsed = inviteUserSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid invitation payload.' })
      return
    }

    const emailLower = parsed.data.email.trim().toLowerCase()
    const name = parsed.data.name.trim()
    const { roleId } = parsed.data
    const actor = req.adminUser!

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: emailLower, mode: 'insensitive' } },
      select: { id: true, isActive: true },
    })
    if (existingUser) {
      res.status(409).json({
        error: `An account already exists for ${emailLower}. Manage their status or role from the Users list instead.`,
      })
      return
    }

    const activePending = await prisma.userInvitation.findFirst({
      where: {
        email: { equals: emailLower, mode: 'insensitive' },
        status: InvitationStatus.PENDING,
        expiresAt: { gt: new Date() },
      },
      select: { id: true },
    })
    if (activePending) {
      res.status(409).json({
        error: `An active pending invitation has already been created for ${emailLower}. Use "Resend Invitation" or "Revoke" instead.`,
      })
      return
    }

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: { select: { module: true, action: true } } },
    })
    if (!role) {
      res.status(400).json({ error: 'Selected role does not exist.' })
      return
    }

    if (!actorCanAssignRole(actor.isSuperAdmin, actor.permissions, role)) {
      res.status(403).json({
        error:
          'Privilege escalation blocked: you cannot assign Super Admin or a role containing permissions you do not hold.',
      })
      return
    }

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = hashSessionToken(rawToken)
    const expiresAt = new Date(Date.now() + INVITATION_TTL_HOURS * 60 * 60 * 1000)

    const invitation = await prisma.$transaction(async (tx) => {
      // Expire any stale expired-but-unmarked pending invites for this email
      await tx.userInvitation.updateMany({
        where: {
          email: { equals: emailLower, mode: 'insensitive' },
          status: InvitationStatus.PENDING,
        },
        data: { status: InvitationStatus.EXPIRED },
      })

      return tx.userInvitation.create({
        data: {
          email: emailLower,
          name,
          roleId: role.id,
          tokenHash,
          status: InvitationStatus.PENDING,
          expiresAt,
          invitedById: actor.id,
        },
        include: {
          role: { select: { id: true, name: true, slug: true, isSystem: true } },
          invitedBy: { select: { id: true, name: true, email: true } },
        },
      })
    })

    const acceptUrl = buildAcceptUrl(req, rawToken)
    const emailResult = await sendInvitationEmail({
      toEmail: emailLower,
      toName: name,
      roleName: role.name,
      invitedByName: actor.name,
      acceptUrl,
      expiresAt,
    })

    await recordActivityLog({
      action: 'USER_INVITED',
      entityType: 'UserInvitation',
      entityId: invitation.id,
      description: `Invited ${emailLower} with role "${role.name}" (expires ${expiresAt.toISOString()}).`,
      metadata: {
        roleId: role.id,
        roleName: role.name,
        emailSent: emailResult.sent,
        emailConfigured: emailResult.configured,
      },
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.status(201).json({
      entry: serializeInvitationEntry(invitation),
      acceptUrl,
      emailResult,
    })
  } catch (err) {
    console.error('[Users] Invite error:', err)
    res.status(500).json({ error: 'Failed to create user invitation.' })
  }
})

router.patch('/:id', requirePermission('users', 'edit'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const parsed = updateUserSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' })
      return
    }

    const actor = req.adminUser!
    const existingUser = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: {
        rbacRole: { select: { id: true, name: true, slug: true, isSystem: true } },
      },
    })

    if (existingUser) {
      if (parsed.data.roleId && existingUser.id === actor.id && parsed.data.roleId !== existingUser.rbacRoleId) {
        res.status(403).json({
          error: 'You cannot change your own role.',
        })
        return
      }

      if (!actor.isSuperAdmin && targetIsSuperAdminRole(existingUser)) {
        res.status(403).json({
          error: 'Only a Super Admin can modify another Super Admin account.',
        })
        return
      }

      let nextRoleRecord: {
        id: string
        name: string
        slug: string
        isSystem: boolean
        permissions: Array<{ module: string; action: string }>
      } | null = null

      if (parsed.data.roleId && parsed.data.roleId !== existingUser.rbacRoleId) {
        nextRoleRecord = await prisma.role.findUnique({
          where: { id: parsed.data.roleId },
          include: { permissions: { select: { module: true, action: true } } },
        })
        if (!nextRoleRecord) {
          res.status(400).json({ error: 'Selected role does not exist.' })
          return
        }

        if (!actorCanAssignRole(actor.isSuperAdmin, actor.permissions, nextRoleRecord)) {
          res.status(403).json({
            error:
              'Privilege escalation blocked: you cannot assign Super Admin or a role containing permissions higher than your own.',
          })
          return
        }

        const wasSuper = targetIsSuperAdminRole(existingUser)
        const willBeSuper = nextRoleRecord.isSystem || nextRoleRecord.slug === 'super-admin'
        if (wasSuper && !willBeSuper && existingUser.isActive) {
          const activeSuperCount = await countActiveSuperAdmins()
          if (activeSuperCount <= 1) {
            res.status(409).json({
              error: 'Cannot demote the last active Super Admin account.',
            })
            return
          }
        }
      }

      const updated = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(nextRoleRecord
            ? {
                rbacRoleId: nextRoleRecord.id,
                role:
                  nextRoleRecord.isSystem || nextRoleRecord.slug === 'super-admin'
                    ? UserRole.SUPER_ADMIN
                    : UserRole.TEAM_MEMBER,
              }
            : {}),
        },
        include: {
          rbacRole: { select: { id: true, name: true, slug: true, isSystem: true } },
          acceptedInvitation: {
            select: {
              createdAt: true,
              acceptedAt: true,
              expiresAt: true,
              invitedBy: { select: { id: true, name: true, email: true } },
            },
          },
          _count: {
            select: {
              sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } } },
            },
          },
        },
      })

      await recordActivityLog({
        action: nextRoleRecord ? 'USER_ROLE_CHANGED' : 'USER_UPDATED',
        entityType: 'User',
        entityId: updated.id,
        description: nextRoleRecord
          ? `Updated ${updated.email} (role changed from "${existingUser.rbacRole?.name || existingUser.role}" to "${nextRoleRecord.name}").`
          : `Updated profile details for ${updated.email}.`,
        metadata: {
          previousRole: existingUser.rbacRole?.name ?? existingUser.role,
          newRole: updated.rbacRole?.name ?? updated.role,
        },
        ipAddress: req.ip ?? null,
        performedById: actor.id,
      })

      res.json({ entry: serializeUserEntry(updated) })
      return
    }

    const existingInvitation = await prisma.userInvitation.findUnique({
      where: { id: req.params.id },
      include: {
        role: { select: { id: true, name: true, slug: true, isSystem: true } },
      },
    })

    if (!existingInvitation) {
      res.status(404).json({ error: 'User or invitation record not found.' })
      return
    }

    if (existingInvitation.status === InvitationStatus.ACCEPTED) {
      res.status(409).json({ error: 'Accepted invitations must be edited via the user record.' })
      return
    }

    let nextInvRole: {
      id: string
      name: string
      slug: string
      isSystem: boolean
      permissions: Array<{ module: string; action: string }>
    } | null = null

    if (parsed.data.roleId && parsed.data.roleId !== existingInvitation.roleId) {
      nextInvRole = await prisma.role.findUnique({
        where: { id: parsed.data.roleId },
        include: { permissions: { select: { module: true, action: true } } },
      })
      if (!nextInvRole) {
        res.status(400).json({ error: 'Selected role does not exist.' })
        return
      }
      if (!actorCanAssignRole(actor.isSuperAdmin, actor.permissions, nextInvRole)) {
        res.status(403).json({
          error: 'Privilege escalation blocked: you cannot assign this role.',
        })
        return
      }
    }

    const updatedInvite = await prisma.userInvitation.update({
      where: { id: existingInvitation.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(nextInvRole ? { roleId: nextInvRole.id } : {}),
      },
      include: {
        role: { select: { id: true, name: true, slug: true, isSystem: true } },
        invitedBy: { select: { id: true, name: true, email: true } },
      },
    })

    await recordActivityLog({
      action: 'INVITATION_UPDATED',
      entityType: 'UserInvitation',
      entityId: updatedInvite.id,
      description: `Updated pending invitation for ${updatedInvite.email} (role: "${updatedInvite.role.name}").`,
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.json({ entry: serializeInvitationEntry(updatedInvite) })
  } catch (err) {
    console.error('[Users] Update error:', err)
    res.status(500).json({ error: 'Failed to update user.' })
  }
})

router.post('/:id/activate', requirePermission('users', 'manage'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const actor = req.adminUser!
    const target = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { rbacRole: { select: { id: true, name: true, slug: true, isSystem: true } } },
    })

    if (!target) {
      res.status(404).json({ error: 'User account not found.' })
      return
    }

    if (!actor.isSuperAdmin && targetIsSuperAdminRole(target)) {
      res.status(403).json({ error: 'Only a Super Admin can manage Super Admin accounts.' })
      return
    }

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { isActive: true },
      include: {
        rbacRole: { select: { id: true, name: true, slug: true, isSystem: true } },
        acceptedInvitation: {
          select: {
            createdAt: true,
            acceptedAt: true,
            expiresAt: true,
            invitedBy: { select: { id: true, name: true, email: true } },
          },
        },
        _count: {
          select: {
            sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } } },
          },
        },
      },
    })

    await recordActivityLog({
      action: 'USER_ACTIVATED',
      entityType: 'User',
      entityId: updated.id,
      description: `Activated Admin Portal access for ${updated.email}.`,
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.json({ entry: serializeUserEntry(updated) })
  } catch (err) {
    console.error('[Users] Activate error:', err)
    res.status(500).json({ error: 'Failed to activate user.' })
  }
})

router.post('/:id/deactivate', requirePermission('users', 'manage'), async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const actor = req.adminUser!
    const target = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { rbacRole: { select: { id: true, name: true, slug: true, isSystem: true } } },
    })

    if (!target) {
      res.status(404).json({ error: 'User account not found.' })
      return
    }

    if (target.id === actor.id) {
      res.status(400).json({ error: 'You cannot deactivate your own active account.' })
      return
    }

    if (!actor.isSuperAdmin && targetIsSuperAdminRole(target)) {
      res.status(403).json({ error: 'Only a Super Admin can deactivate a Super Admin account.' })
      return
    }

    if (targetIsSuperAdminRole(target) && target.isActive) {
      const activeSupers = await countActiveSuperAdmins()
      if (activeSupers <= 1) {
        res.status(409).json({
          error: 'Cannot deactivate the last active Super Admin account.',
        })
        return
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: target.id },
        data: { isActive: false },
        include: {
          rbacRole: { select: { id: true, name: true, slug: true, isSystem: true } },
          acceptedInvitation: {
            select: {
              createdAt: true,
              acceptedAt: true,
              expiresAt: true,
              invitedBy: { select: { id: true, name: true, email: true } },
            },
          },
          _count: {
            select: {
              sessions: { where: { revokedAt: null, expiresAt: { gt: new Date() } } },
            },
          },
        },
      })

      await tx.session.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      })

      return u
    })

    await recordActivityLog({
      action: 'USER_DEACTIVATED',
      entityType: 'User',
      entityId: updated.id,
      description: `Deactivated ${updated.email} and revoked all active sessions.`,
      ipAddress: req.ip ?? null,
      performedById: actor.id,
    })

    res.json({ entry: serializeUserEntry(updated) })
  } catch (err) {
    console.error('[Users] Deactivate error:', err)
    res.status(500).json({ error: 'Failed to deactivate user.' })
  }
})

router.post(
  '/:id/resend-invitation',
  requireAnyPermission([
    ['users', 'create'],
    ['users', 'manage'],
  ]),
  async (req, res) => {
    try {
      await ensureDefaultRbacBootstrap()
      const actor = req.adminUser!
      const invitation = await prisma.userInvitation.findUnique({
        where: { id: req.params.id },
        include: {
          role: {
            include: { permissions: { select: { module: true, action: true } } },
          },
        },
      })

      if (!invitation) {
        res.status(404).json({ error: 'Invitation record not found.' })
        return
      }

      if (invitation.status === InvitationStatus.ACCEPTED) {
        res.status(409).json({ error: 'This invitation has already been accepted.' })
        return
      }

      if (!actorCanAssignRole(actor.isSuperAdmin, actor.permissions, invitation.role)) {
        res.status(403).json({
          error: 'You do not have permission to resend an invitation for this role.',
        })
        return
      }

      const existingUser = await prisma.user.findFirst({
        where: { email: { equals: invitation.email, mode: 'insensitive' } },
        select: { id: true },
      })
      if (existingUser) {
        res.status(409).json({ error: 'An account already exists for this email address.' })
        return
      }

      const rawToken = crypto.randomBytes(32).toString('hex')
      const tokenHash = hashSessionToken(rawToken)
      const expiresAt = new Date(Date.now() + INVITATION_TTL_HOURS * 60 * 60 * 1000)

      const updated = await prisma.userInvitation.update({
        where: { id: invitation.id },
        data: {
          tokenHash,
          status: InvitationStatus.PENDING,
          expiresAt,
          revokedAt: null,
          invitedById: actor.id,
        },
        include: {
          role: { select: { id: true, name: true, slug: true, isSystem: true } },
          invitedBy: { select: { id: true, name: true, email: true } },
        },
      })

      const acceptUrl = buildAcceptUrl(req, rawToken)
      const emailResult = await sendInvitationEmail({
        toEmail: updated.email,
        toName: updated.name,
        roleName: updated.role.name,
        invitedByName: actor.name,
        acceptUrl,
        expiresAt,
      })

      await recordActivityLog({
        action: 'INVITATION_RESENT',
        entityType: 'UserInvitation',
        entityId: updated.id,
        description: `Regenerated and resent single-use invitation for ${updated.email}.`,
        metadata: { emailSent: emailResult.sent, expiresAt: expiresAt.toISOString() },
        ipAddress: req.ip ?? null,
        performedById: actor.id,
      })

      res.json({
        entry: serializeInvitationEntry(updated),
        acceptUrl,
        emailResult,
      })
    } catch (err) {
      console.error('[Users] Resend invitation error:', err)
      res.status(500).json({ error: 'Failed to resend invitation.' })
    }
  },
)

router.post(
  '/:id/revoke-invitation',
  requireAnyPermission([
    ['users', 'delete'],
    ['users', 'manage'],
  ]),
  async (req, res) => {
    try {
      await ensureDefaultRbacBootstrap()
      const actor = req.adminUser!
      const invitation = await prisma.userInvitation.findUnique({
        where: { id: req.params.id },
        include: {
          role: { select: { id: true, name: true, slug: true, isSystem: true } },
          invitedBy: { select: { id: true, name: true, email: true } },
        },
      })

      if (!invitation) {
        res.status(404).json({ error: 'Invitation record not found.' })
        return
      }

      if (invitation.status === InvitationStatus.ACCEPTED) {
        res.status(409).json({
          error: 'Cannot revoke an invitation that has already been accepted. Deactivate the user instead.',
        })
        return
      }

      if (!actor.isSuperAdmin && invitation.role.isSystem) {
        res.status(403).json({ error: 'Only a Super Admin can revoke a Super Admin invitation.' })
        return
      }

      const updated = await prisma.userInvitation.update({
        where: { id: invitation.id },
        data: {
          status: InvitationStatus.REVOKED,
          revokedAt: new Date(),
        },
        include: {
          role: { select: { id: true, name: true, slug: true, isSystem: true } },
          invitedBy: { select: { id: true, name: true, email: true } },
        },
      })

      await recordActivityLog({
        action: 'INVITATION_REVOKED',
        entityType: 'UserInvitation',
        entityId: updated.id,
        description: `Revoked pending invitation for ${updated.email}.`,
        ipAddress: req.ip ?? null,
        performedById: actor.id,
      })

      res.json({ entry: serializeInvitationEntry(updated) })
    } catch (err) {
      console.error('[Users] Revoke invitation error:', err)
      res.status(500).json({ error: 'Failed to revoke invitation.' })
    }
  },
)

export default router
