import crypto from 'crypto'
import type { NextFunction, Request, Response } from 'express'
import { UserRole } from '@prisma/client'
import { recordActivityLog } from '../lib/activityLog.js'
import { prisma } from '../lib/prisma.js'
import {
  buildFullSuperAdminPermissions,
  ensureDefaultRbacBootstrap,
  hasPermissionInMap,
  permissionsRowsToMap,
  type PermissionMap,
  type RbacAction,
  type RbacModule,
} from '../lib/rbac.js'

export const SESSION_COOKIE_NAME = 'escapde_admin_session'

export interface AuthenticatedAdmin {
  id: string
  email: string
  name: string
  role: UserRole
  isSuperAdmin: boolean
  rbacRole: {
    id: string
    name: string
    slug: string
    isSystem: boolean
  } | null
  permissions: PermissionMap
}

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin
      adminSessionId?: string
    }
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex')
}

export function extractSessionToken(req: Request): string | null {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME]
  if (typeof cookieToken === 'string' && cookieToken.trim().length > 0) {
    return cookieToken.trim()
  }

  const authHeader = req.headers.authorization
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice('Bearer '.length).trim()
    if (bearer.length > 0) {
      return bearer
    }
  }

  return null
}

export function resolveEffectiveUserRbac(user: {
  role: UserRole
  rbacRole?: {
    id: string
    name: string
    slug: string
    isSystem: boolean
    permissions: Array<{ module: string; action: string }>
  } | null
}): {
  isSuperAdmin: boolean
  rbacRole: AuthenticatedAdmin['rbacRole']
  permissions: PermissionMap
} {
  const isSuperAdmin =
    user.role === UserRole.SUPER_ADMIN ||
    user.rbacRole?.isSystem === true ||
    user.rbacRole?.slug === 'super-admin'

  const rbacRole = user.rbacRole
    ? {
        id: user.rbacRole.id,
        name: user.rbacRole.name,
        slug: user.rbacRole.slug,
        isSystem: user.rbacRole.isSystem,
      }
    : null

  const permissions = isSuperAdmin
    ? buildFullSuperAdminPermissions()
    : permissionsRowsToMap(user.rbacRole?.permissions ?? [])

  return { isSuperAdmin, rbacRole, permissions }
}

export function userHasPermission(
  user: AuthenticatedAdmin | undefined,
  module: RbacModule,
  action: RbacAction,
): boolean {
  if (!user) return false
  if (user.isSuperAdmin) return true
  return hasPermissionInMap(user.permissions, module, action)
}

export async function resolveAdminFromRequest(
  req: Request,
): Promise<{ user: AuthenticatedAdmin; sessionId: string } | null> {
  const rawToken = extractSessionToken(req)
  if (!rawToken) return null

  await ensureDefaultRbacBootstrap()

  const tokenHash = hashSessionToken(rawToken)
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          rbacRole: {
            select: {
              id: true,
              name: true,
              slug: true,
              isSystem: true,
              permissions: {
                select: {
                  module: true,
                  action: true,
                },
              },
            },
          },
        },
      },
    },
  })

  if (!session || session.revokedAt !== null || session.expiresAt <= new Date()) {
    return null
  }

  if (!session.user || !session.user.isActive) {
    return null
  }

  const effective = resolveEffectiveUserRbac(session.user)

  return {
    sessionId: session.id,
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      isSuperAdmin: effective.isSuperAdmin,
      rbacRole: effective.rbacRole,
      permissions: effective.permissions,
    },
  }
}

async function authenticateRequest(
  req: Request,
  res: Response,
): Promise<AuthenticatedAdmin | null> {
  if (req.adminUser) {
    return req.adminUser
  }

  const resolved = await resolveAdminFromRequest(req)
  if (!resolved) {
    res.status(401).json({ error: 'Authentication required. Please log in.' })
    return null
  }

  req.adminUser = resolved.user
  req.adminSessionId = resolved.sessionId
  return resolved.user
}

async function logForbiddenAttempt(
  req: Request,
  user: AuthenticatedAdmin,
  requirementLabel: string,
): Promise<void> {
  try {
    await recordActivityLog({
      action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
      entityType: 'RBAC',
      entityId: user.id,
      description: `${user.email} (${user.rbacRole?.name || user.role}) was denied access requiring "${requirementLabel}" on ${req.method} ${req.originalUrl}.`,
      metadata: {
        requiredPermission: requirementLabel,
        method: req.method,
        path: req.originalUrl,
        roleSlug: user.rbacRole?.slug ?? null,
      },
      ipAddress: req.ip ?? null,
      performedById: user.id,
    })
  } catch (err) {
    console.error('[RBAC] Failed to record unauthorized access log:', err)
  }
}

export async function requireAuthenticatedAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await authenticateRequest(req, res)
    if (!user) return
    next()
  } catch (err) {
    console.error('[Auth] Session check error:', err)
    res.status(500).json({ error: 'Authentication verification failed.' })
  }
}

export async function requireSuperAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await authenticateRequest(req, res)
    if (!user) return

    if (!user.isSuperAdmin) {
      await logForbiddenAttempt(req, user, 'super-admin')
      res.status(403).json({
        error: 'Super Admin privileges are required to perform this action.',
        requiredPermission: 'super-admin',
      })
      return
    }

    next()
  } catch (err) {
    console.error('[Auth] Super Admin verification failed:', err)
    res.status(500).json({ error: 'Authentication verification failed.' })
  }
}

export function requirePermission(module: RbacModule, action: RbacAction) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await authenticateRequest(req, res)
      if (!user) return

      if (!userHasPermission(user, module, action)) {
        const requiredPermission = `${module}:${action}`
        await logForbiddenAttempt(req, user, requiredPermission)
        res.status(403).json({
          error: 'You do not have permission to perform this action.',
          requiredPermission,
        })
        return
      }

      next()
    } catch (err) {
      console.error(`[Auth] Permission check failed (${module}:${action}):`, err)
      res.status(500).json({ error: 'Permission verification failed.' })
    }
  }
}

export function requireAnyPermission(
  requirements: Array<[RbacModule, RbacAction]>,
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await authenticateRequest(req, res)
      if (!user) return

      const allowed = requirements.some(([mod, act]) =>
        userHasPermission(user, mod, act),
      )

      if (!allowed) {
        const requiredPermission = requirements
          .map(([m, a]) => `${m}:${a}`)
          .join(' | ')
        await logForbiddenAttempt(req, user, requiredPermission)
        res.status(403).json({
          error: 'You do not have permission to perform this action.',
          requiredPermission,
        })
        return
      }

      next()
    } catch (err) {
      console.error('[Auth] Multi-permission check failed:', err)
      res.status(500).json({ error: 'Permission verification failed.' })
    }
  }
}
