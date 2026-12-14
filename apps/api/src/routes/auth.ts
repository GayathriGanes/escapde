import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { Router, type IRouter, type Request } from 'express'
import { InvitationStatus, UserRole } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { ensureDefaultRbacBootstrap } from '../lib/rbac.js'
import {
  SESSION_COOKIE_NAME,
  hashSessionToken,
  requireAuthenticatedAdmin,
  resolveAdminFromRequest,
  resolveEffectiveUserRbac,
} from '../middleware/auth.js'

const router: IRouter = Router()
const SESSION_TTL_DAYS = 7
const BCRYPT_WORK_FACTOR = 12

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters long.')
  .max(128, 'Password cannot exceed 128 characters.')
  .refine((val) => /[A-Z]/.test(val), 'Password must include at least one uppercase letter.')
  .refine((val) => /[a-z]/.test(val), 'Password must include at least one lowercase letter.')
  .refine((val) => /[0-9]/.test(val), 'Password must include at least one number.')
  .refine(
    (val) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~]/.test(val),
    'Password must include at least one special character.',
  )

const acceptInvitationSchema = z.object({
  token: z.string().trim().min(16, 'Invitation token is missing or invalid.'),
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(120).optional(),
  password: passwordSchema,
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: passwordSchema,
})

function getClientIp(req: Request): string | null {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim()
  }
  return req.ip || null
}

router.post('/login', async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()

    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials payload.' })
      return
    }

    const emailNormalized = parsed.data.email.toLowerCase()
    const user = await prisma.user.findUnique({
      where: { email: emailNormalized },
      include: {
        rbacRole: {
          include: {
            permissions: {
              select: {
                module: true,
                action: true,
              },
            },
          },
        },
      },
    })

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' })
      return
    }

    const passwordMatches = await bcrypt.compare(parsed.data.password, user.passwordHash)
    if (!passwordMatches) {
      res.status(401).json({ error: 'Invalid email or password.' })
      return
    }

    if (!user.isActive) {
      await recordActivityLog({
        action: 'DEACTIVATED_LOGIN_BLOCKED',
        entityType: 'User',
        entityId: user.id,
        description: `Blocked login attempt for deactivated account ${user.email}.`,
        ipAddress: getClientIp(req),
        performedById: user.id,
      })
      res.status(403).json({
        error: 'Your account has been deactivated. Please contact your administrator.',
      })
      return
    }

    const rawToken = crypto.randomBytes(48).toString('hex')
    const tokenHash = hashSessionToken(rawToken)
    const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000)
    const ipAddress = getClientIp(req)
    const userAgent =
      typeof req.headers['user-agent'] === 'string'
        ? req.headers['user-agent'].slice(0, 255)
        : null

    await prisma.session.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
        ipAddress,
        userAgent,
      },
    })

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    const effective = resolveEffectiveUserRbac(user)

    await recordActivityLog({
      action: 'ADMIN_LOGIN',
      entityType: 'User',
      entityId: user.id,
      description: `${user.email} (${effective.rbacRole?.name || user.role}) signed in to the Admin Portal.`,
      ipAddress,
      performedById: user.id,
    })

    const isProd = process.env.NODE_ENV === 'production'
    res.cookie(SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      path: '/',
      maxAge: SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
    })

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isSuperAdmin: effective.isSuperAdmin,
        rbacRole: effective.rbacRole,
        permissions: effective.permissions,
      },
    })
  } catch (err) {
    console.error('[Auth] Login error:', err)
    res.status(500).json({ error: 'Unable to complete login.' })
  }
})

router.post('/logout', async (req, res) => {
  try {
    const resolved = await resolveAdminFromRequest(req)
    if (resolved) {
      await prisma.session.update({
        where: { id: resolved.sessionId },
        data: { revokedAt: new Date() },
      })

      await recordActivityLog({
        action: 'ADMIN_LOGOUT',
        entityType: 'User',
        entityId: resolved.user.id,
        description: `${resolved.user.email} signed out of the Admin Portal.`,
        ipAddress: getClientIp(req),
        performedById: resolved.user.id,
      })
    }
  } catch (err) {
    console.error('[Auth] Logout cleanup error:', err)
  } finally {
    const isProd = process.env.NODE_ENV === 'production'
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      path: '/',
    })
    res.json({ success: true })
  }
})

router.get('/me', async (req, res) => {
  try {
    const resolved = await resolveAdminFromRequest(req)
    if (!resolved) {
      res.status(401).json({ error: 'Not authenticated' })
      return
    }
    res.json({ user: resolved.user })
  } catch (err) {
    console.error('[Auth] /me error:', err)
    res.status(500).json({ error: 'Failed to load authenticated profile.' })
  }
})

router.patch('/password', requireAuthenticatedAdmin, async (req, res) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload.' })
      return
    }

    const admin = req.adminUser!
    const dbUser = await prisma.user.findUnique({ where: { id: admin.id } })
    if (!dbUser || !dbUser.isActive) {
      res.status(401).json({ error: 'Authenticated account not found.' })
      return
    }

    const matches = await bcrypt.compare(parsed.data.currentPassword, dbUser.passwordHash)
    if (!matches) {
      res.status(400).json({ error: 'Current password is incorrect.' })
      return
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, BCRYPT_WORK_FACTOR)
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { passwordHash: newHash },
    })

    await recordActivityLog({
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: dbUser.id,
      description: `${dbUser.email} updated their Admin Portal password.`,
      ipAddress: getClientIp(req),
      performedById: dbUser.id,
    })

    res.json({ success: true })
  } catch (err) {
    console.error('[Auth] Password change error:', err)
    res.status(500).json({ error: 'Failed to update password.' })
  }
})

router.get('/invitations/verify', async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : ''
    if (!rawToken || rawToken.length < 16) {
      res.status(400).json({ valid: false, status: 'INVALID', error: 'Invitation token is missing or invalid.' })
      return
    }

    const tokenHash = hashSessionToken(rawToken)
    const invitation = await prisma.userInvitation.findUnique({
      where: { tokenHash },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
          },
        },
      },
    })

    if (!invitation) {
      res.status(404).json({
        valid: false,
        status: 'INVALID',
        error: 'Invitation link is invalid or does not exist.',
      })
      return
    }

    if (invitation.status === InvitationStatus.ACCEPTED) {
      res.status(410).json({
        valid: false,
        status: 'ACCEPTED',
        error: 'This invitation has already been accepted. Please sign in with your credentials.',
      })
      return
    }

    if (invitation.status === InvitationStatus.REVOKED) {
      res.status(410).json({
        valid: false,
        status: 'REVOKED',
        error: 'This invitation has been revoked by an administrator.',
      })
      return
    }

    if (invitation.status === InvitationStatus.EXPIRED || invitation.expiresAt <= new Date()) {
      if (invitation.status === InvitationStatus.PENDING) {
        await prisma.userInvitation.update({
          where: { id: invitation.id },
          data: { status: InvitationStatus.EXPIRED },
        })
      }
      res.status(410).json({
        valid: false,
        status: 'EXPIRED',
        error: 'This invitation link has expired. Ask an administrator to resend your invitation.',
      })
      return
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: invitation.email, mode: 'insensitive' } },
      select: { id: true },
    })

    if (existingUser) {
      res.status(409).json({
        valid: false,
        status: 'ACCOUNT_EXISTS',
        error: 'An account with this email address already exists. Please sign in.',
      })
      return
    }

    res.json({
      valid: true,
      invitation: {
        id: invitation.id,
        name: invitation.name,
        email: invitation.email,
        expiresAt: invitation.expiresAt.toISOString(),
        role: invitation.role,
      },
    })
  } catch (err) {
    console.error('[Auth] Verify invitation error:', err)
    res.status(500).json({ valid: false, status: 'ERROR', error: 'Failed to verify invitation token.' })
  }
})

router.post('/invitations/accept', async (req, res) => {
  try {
    await ensureDefaultRbacBootstrap()
    const parsed = acceptInvitationSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid invitation acceptance details.',
      })
      return
    }

    const tokenHash = hashSessionToken(parsed.data.token)
    const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_WORK_FACTOR)
    const ipAddress = getClientIp(req)

    const result = await prisma.$transaction(async (tx) => {
      const invitation = await tx.userInvitation.findUnique({
        where: { tokenHash },
        include: {
          role: {
            select: {
              id: true,
              name: true,
              slug: true,
              isSystem: true,
            },
          },
        },
      })

      if (!invitation) {
        return { errorStatus: 404 as const, error: 'Invitation token is invalid.' }
      }

      if (invitation.status === InvitationStatus.ACCEPTED) {
        return {
          errorStatus: 410 as const,
          error: 'This invitation has already been accepted and cannot be reused.',
        }
      }

      if (invitation.status === InvitationStatus.REVOKED) {
        return {
          errorStatus: 410 as const,
          error: 'This invitation has been revoked by an administrator.',
        }
      }

      if (invitation.status === InvitationStatus.EXPIRED || invitation.expiresAt <= new Date()) {
        if (invitation.status === InvitationStatus.PENDING) {
          await tx.userInvitation.update({
            where: { id: invitation.id },
            data: { status: InvitationStatus.EXPIRED },
          })
        }
        return {
          errorStatus: 410 as const,
          error: 'This invitation link has expired. Ask an administrator to resend it.',
        }
      }

      const emailLower = invitation.email.trim().toLowerCase()
      const duplicateUser = await tx.user.findFirst({
        where: { email: { equals: emailLower, mode: 'insensitive' } },
        select: { id: true },
      })

      if (duplicateUser) {
        return {
          errorStatus: 409 as const,
          error: 'An account already exists for this email address.',
        }
      }

      const isSuperAdminRole =
        invitation.role.isSystem || invitation.role.slug === 'super-admin'

      const createdUser = await tx.user.create({
        data: {
          email: emailLower,
          name: parsed.data.name?.trim() || invitation.name,
          passwordHash,
          role: isSuperAdminRole ? UserRole.SUPER_ADMIN : UserRole.TEAM_MEMBER,
          rbacRoleId: invitation.role.id,
          isActive: true,
        },
      })

      await tx.userInvitation.update({
        where: { id: invitation.id },
        data: {
          status: InvitationStatus.ACCEPTED,
          acceptedAt: new Date(),
          userId: createdUser.id,
        },
      })

      return { createdUser, role: invitation.role, invitation }
    })

    if ('error' in result && result.errorStatus) {
      res.status(result.errorStatus).json({ error: result.error })
      return
    }
    if ('error' in result) {
      res.status(400).json({ error: result.error || 'Invitation could not be processed.' })
      return
    }

    await recordActivityLog({
      action: 'INVITATION_ACCEPTED',
      entityType: 'User',
      entityId: result.createdUser.id,
      description: `${result.createdUser.email} accepted their Admin Portal invitation and activated their "${result.role.name}" account.`,
      metadata: {
        invitationId: result.invitation.id,
        roleId: result.role.id,
        roleName: result.role.name,
      },
      ipAddress,
      performedById: result.createdUser.id,
    })

    res.status(201).json({
      accepted: true,
      user: {
        id: result.createdUser.id,
        email: result.createdUser.email,
        name: result.createdUser.name,
        roleName: result.role.name,
      },
    })
  } catch (err) {
    console.error('[Auth] Accept invitation error:', err)
    res.status(500).json({ error: 'Failed to accept invitation.' })
  }
})

export default router
