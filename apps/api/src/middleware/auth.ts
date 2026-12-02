import crypto from 'crypto'
import type { NextFunction, Request, Response } from 'express'
import { UserRole } from '@prisma/client'
import { prisma } from '../lib/prisma.js'

export const SESSION_COOKIE_NAME = 'escapde_admin_session'

export interface AuthenticatedAdmin {
  id: string
  email: string
  name: string
  role: UserRole
}

declare global {
  namespace Express {
    interface Request {
      adminUser?: AuthenticatedAdmin
      sessionId?: string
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
    const bearer = authHeader.slice(7).trim()
    if (bearer.length > 0) return bearer
  }
  return null
}

export async function resolveAdminFromRequest(
  req: Request,
): Promise<{ user: AuthenticatedAdmin; sessionId: string } | null> {
  const rawToken = extractSessionToken(req)
  if (!rawToken) return null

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
        },
      },
    },
  })

  if (!session || session.revokedAt !== null || session.expiresAt <= new Date()) {
    return null
  }

  if (!session.user || !session.user.isActive || session.user.role !== UserRole.SUPER_ADMIN) {
    return null
  }

  return {
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
    },
    sessionId: session.id,
  }
}

export async function requireSuperAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const resolved = await resolveAdminFromRequest(req)
    if (!resolved) {
      res.status(401).json({
        error: 'Authentication required. Please sign in with Super Admin credentials.',
      })
      return
    }
    req.adminUser = resolved.user
    req.sessionId = resolved.sessionId
    next()
  } catch (err) {
    console.error('[Auth] Session verification failed:', err)
    res.status(500).json({ error: 'Authentication verification failed.' })
  }
}
