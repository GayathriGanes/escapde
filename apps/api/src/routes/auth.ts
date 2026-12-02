import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { Router, type IRouter } from 'express'
import { z } from 'zod'
import { UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import {
  SESSION_COOKIE_NAME,
  hashSessionToken,
  resolveAdminFromRequest,
} from '../middleware/auth.js'

const router: IRouter = Router()

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
})

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

function getClientIp(req: { ip?: string; headers: Record<string, string | string[] | undefined> }): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim()
  return req.ip || '127.0.0.1'
}

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid login credentials format.',
      })
      return
    }

    const email = parsed.data.email.toLowerCase()
    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !user.isActive || user.role !== UserRole.SUPER_ADMIN) {
      res.status(401).json({ error: 'Invalid Super Admin email or password.' })
      return
    }

    const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash)
    if (!validPassword) {
      res.status(401).json({ error: 'Invalid Super Admin email or password.' })
      return
    }

    const rawToken = crypto.randomBytes(32).toString('hex')
    const tokenHash = hashSessionToken(rawToken)
    const expiresAt = new Date(Date.now() + SESSION_DURATION_MS)
    const ipAddress = getClientIp(req)
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null

    await prisma.$transaction([
      prisma.session.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
          ipAddress,
          userAgent,
        },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
    ])

    await recordActivityLog({
      action: 'ADMIN_LOGIN',
      entityType: 'User',
      entityId: user.id,
      description: `Super Admin ${user.email} signed into the Admin Portal.`,
      ipAddress,
      performedById: user.id,
    })

    res.cookie(SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      expires: expiresAt,
      path: '/',
    })

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    })
  } catch (err) {
    console.error('[Auth] Login failed:', err)
    res.status(500).json({ error: 'Unable to complete sign in. Please try again.' })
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
        description: `Super Admin ${resolved.user.email} signed out.`,
        ipAddress: getClientIp(req),
        performedById: resolved.user.id,
      })
    }

    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' })
    res.json({ success: true })
  } catch (err) {
    console.error('[Auth] Logout error:', err)
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' })
    res.status(200).json({ success: true })
  }
})

router.get('/me', async (req, res) => {
  try {
    const resolved = await resolveAdminFromRequest(req)
    if (!resolved) {
      res.status(401).json({ error: 'Not authenticated.' })
      return
    }
    res.json({ user: resolved.user })
  } catch (err) {
    console.error('[Auth] /me check error:', err)
    res.status(500).json({ error: 'Failed to inspect current session.' })
  }
})

export default router
