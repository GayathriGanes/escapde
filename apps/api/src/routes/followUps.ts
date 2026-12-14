import { Router, type IRouter } from 'express'
import { FollowUpPriority, FollowUpStatus, type Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import { recordActivityLog } from '../lib/activityLog.js'
import { requirePermission, userHasPermission } from '../middleware/auth.js'

const router: IRouter = Router()

function buildFollowUpScope(userId: string, canManageAll: boolean): Prisma.FollowUpWhereInput {
  if (canManageAll) return {}
  return {
    OR: [{ assignedToId: userId }, { enquiry: { assignedToId: userId } }],
  }
}

const createFollowUpSchema = z.object({
  title: z.string().trim().min(2, 'Follow-up title is required.').max(200),
  dueDate: z.string().trim().min(1, 'Due date is required.'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
  status: z.enum(['PENDING', 'COMPLETED', 'OVERDUE']).optional().default('PENDING'),
  notes: z.string().trim().max(2000).optional().nullable(),
  enquiryId: z.string().trim().min(1).optional().nullable(),
  customerId: z.string().trim().min(1).optional().nullable(),
})

const updateFollowUpSchema = z.object({
  title: z.string().trim().min(2, 'Follow-up title is required.').max(200).optional(),
  dueDate: z.string().trim().min(1).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'OVERDUE']).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  enquiryId: z.string().trim().min(1).optional().nullable(),
  customerId: z.string().trim().min(1).optional().nullable(),
})

function serializeFollowUp(
  fu: Prisma.FollowUpGetPayload<{
    include: {
      enquiry: {
        select: {
          id: true
          name: true
          email: true
          phone: true
          packageName: true
          destination: true
          status: true
        }
      }
      customer: {
        select: {
          id: true
          name: true
          email: true
          phone: true
        }
      }
      assignedTo: {
        select: { id: true; name: true; email: true }
      }
    }
  }>,
  now: Date,
) {
  const isCompleted = fu.status === FollowUpStatus.COMPLETED
  const isOverdue = !isCompleted && (fu.status === FollowUpStatus.OVERDUE || fu.dueDate.getTime() < now.getTime())
  const effectiveStatus: FollowUpStatus = isCompleted
    ? FollowUpStatus.COMPLETED
    : isOverdue
      ? FollowUpStatus.OVERDUE
      : FollowUpStatus.PENDING

  return {
    id: fu.id,
    title: fu.title,
    dueDate: fu.dueDate.toISOString(),
    priority: fu.priority,
    status: fu.status,
    effectiveStatus,
    isOverdue,
    notes: fu.notes || '',
    enquiryId: fu.enquiryId,
    customerId: fu.customerId,
    customerName: fu.customer?.name || fu.enquiry?.name || 'Unassigned Client',
    customerPhone: fu.customer?.phone || fu.enquiry?.phone || '',
    enquiry: fu.enquiry,
    customer: fu.customer,
    assignedTo: fu.assignedTo?.name || fu.assignedTo?.email || 'Super Admin',
    createdAt: fu.createdAt.toISOString(),
    updatedAt: fu.updatedAt.toISOString(),
  }
}

router.get('/', requirePermission('follow_ups', 'view'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'follow_ups', 'manage')
    const now = new Date()
    const statusFilter =
      typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : 'ALL'
    const priorityFilter =
      typeof req.query.priority === 'string' ? req.query.priority.trim().toUpperCase() : 'ALL'
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : ''

    const rows = await prisma.followUp.findMany({
      where: buildFollowUpScope(actor.id, canManageAll),
      include: {
        enquiry: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            packageName: true,
            destination: true,
            status: true,
          },
        },
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
    })

    const allSerialized = rows.map((row) => serializeFollowUp(row, now))

    const stats = {
      total: allSerialized.length,
      pending: allSerialized.filter((f) => f.effectiveStatus !== FollowUpStatus.COMPLETED).length,
      overdue: allSerialized.filter((f) => f.effectiveStatus === FollowUpStatus.OVERDUE).length,
      completed: allSerialized.filter((f) => f.effectiveStatus === FollowUpStatus.COMPLETED).length,
      highPriority: allSerialized.filter(
        (f) => f.effectiveStatus !== FollowUpStatus.COMPLETED && f.priority === FollowUpPriority.HIGH,
      ).length,
    }

    const filtered = allSerialized.filter((item) => {
      if (statusFilter === 'PENDING') {
        if (item.effectiveStatus !== FollowUpStatus.PENDING) return false
      } else if (statusFilter === 'OVERDUE') {
        if (item.effectiveStatus !== FollowUpStatus.OVERDUE) return false
      } else if (statusFilter === 'COMPLETED') {
        if (item.effectiveStatus !== FollowUpStatus.COMPLETED) return false
      }

      if (
        priorityFilter === 'LOW' ||
        priorityFilter === 'MEDIUM' ||
        priorityFilter === 'HIGH'
      ) {
        if (item.priority !== priorityFilter) return false
      }

      if (search) {
        const haystack = [
          item.title,
          item.notes,
          item.customerName,
          item.enquiry?.packageName || '',
          item.enquiry?.destination || '',
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(search)) return false
      }

      return true
    })

    res.json({ followUps: filtered, stats })
  } catch (err) {
    console.error('[FollowUps] List error:', err)
    res.status(500).json({ error: 'Failed to load follow-ups.' })
  }
})

router.post('/', requirePermission('follow_ups', 'create'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageEnquiries = userHasPermission(actor, 'enquiries', 'manage')
    const parsed = createFollowUpSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid follow-up payload.',
      })
      return
    }

    const input = parsed.data
    const dueDate = new Date(input.dueDate)
    if (Number.isNaN(dueDate.getTime())) {
      res.status(400).json({ error: 'Please provide a valid follow-up due date.' })
      return
    }

    let resolvedEnquiryId: string | null = input.enquiryId || null
    let resolvedCustomerId: string | null = input.customerId || null

    if (resolvedEnquiryId) {
      const enq = await prisma.enquiry.findUnique({
        where: { id: resolvedEnquiryId },
        select: { id: true, customerId: true, assignedToId: true },
      })
      if (!enq) {
        res.status(400).json({ error: 'Selected enquiry does not exist.' })
        return
      }
      if (!canManageEnquiries && enq.assignedToId !== actor.id) {
        res.status(403).json({
          error: 'You can only schedule follow-ups for enquiries assigned to you.',
        })
        return
      }
      if (!resolvedCustomerId && enq.customerId) {
        resolvedCustomerId = enq.customerId
      }
    }

    if (resolvedCustomerId) {
      const cust = await prisma.customer.findUnique({
        where: { id: resolvedCustomerId },
        select: { id: true },
      })
      if (!cust) {
        res.status(400).json({ error: 'Selected customer does not exist.' })
        return
      }
    }

    const created = await prisma.followUp.create({
      data: {
        title: input.title,
        dueDate,
        priority: input.priority as FollowUpPriority,
        status: input.status as FollowUpStatus,
        notes: input.notes?.trim() || null,
        enquiryId: resolvedEnquiryId,
        customerId: resolvedCustomerId,
        assignedToId: req.adminUser?.id ?? null,
      },
      include: {
        enquiry: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            packageName: true,
            destination: true,
            status: true,
          },
        },
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true },
        },
      },
    })

    await recordActivityLog({
      action: 'FOLLOW_UP_CREATED',
      entityType: 'FollowUp',
      entityId: created.id,
      description: `Created follow-up reminder: "${created.title}".`,
      metadata: {
        priority: created.priority,
        dueDate: created.dueDate.toISOString(),
        enquiryId: created.enquiryId,
        customerId: created.customerId,
      },
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.status(201).json({ followUp: serializeFollowUp(created, new Date()) })
  } catch (err) {
    console.error('[FollowUps] Create error:', err)
    res.status(500).json({ error: 'Failed to create follow-up.' })
  }
})

router.patch('/:id', requirePermission('follow_ups', 'edit'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'follow_ups', 'manage')
    const parsed = updateFollowUpSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid follow-up update payload.',
      })
      return
    }

    const existing = await prisma.followUp.findUnique({
      where: { id: req.params.id },
      include: { enquiry: { select: { assignedToId: true } } },
    })
    if (!existing) {
      res.status(404).json({ error: 'Follow-up not found.' })
      return
    }
    if (
      !canManageAll &&
      existing.assignedToId !== actor.id &&
      existing.enquiry?.assignedToId !== actor.id
    ) {
      res.status(403).json({
        error: 'You can only edit follow-ups assigned to you.',
        requiredPermission: 'follow_ups:manage',
      })
      return
    }

    const input = parsed.data
    const updateData: Prisma.FollowUpUncheckedUpdateInput = {}

    if (input.title !== undefined) updateData.title = input.title
    if (input.priority !== undefined) updateData.priority = input.priority as FollowUpPriority
    if (input.status !== undefined) updateData.status = input.status as FollowUpStatus
    if (input.notes !== undefined) updateData.notes = input.notes?.trim() || null

    if (input.dueDate !== undefined) {
      const parsedDate = new Date(input.dueDate)
      if (Number.isNaN(parsedDate.getTime())) {
        res.status(400).json({ error: 'Please provide a valid follow-up due date.' })
        return
      }
      updateData.dueDate = parsedDate
    }

    if (input.enquiryId !== undefined) {
      if (input.enquiryId === null) {
        updateData.enquiryId = null
      } else {
        const enq = await prisma.enquiry.findUnique({
          where: { id: input.enquiryId },
          select: { id: true, customerId: true },
        })
        if (!enq) {
          res.status(400).json({ error: 'Selected enquiry does not exist.' })
          return
        }
        updateData.enquiryId = enq.id
        if (input.customerId === undefined && enq.customerId) {
          updateData.customerId = enq.customerId
        }
      }
    }

    if (input.customerId !== undefined) {
      if (input.customerId === null) {
        updateData.customerId = null
      } else {
        const cust = await prisma.customer.findUnique({
          where: { id: input.customerId },
          select: { id: true },
        })
        if (!cust) {
          res.status(400).json({ error: 'Selected customer does not exist.' })
          return
        }
        updateData.customerId = cust.id
      }
    }

    const updated = await prisma.followUp.update({
      where: { id: req.params.id },
      data: updateData,
      include: {
        enquiry: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            packageName: true,
            destination: true,
            status: true,
          },
        },
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        assignedTo: {
          select: { id: true, name: true, email: true },
        },
      },
    })

    const statusChanged = input.status !== undefined && input.status !== existing.status
    await recordActivityLog({
      action: statusChanged
        ? updated.status === FollowUpStatus.COMPLETED
          ? 'FOLLOW_UP_COMPLETED'
          : 'FOLLOW_UP_STATUS_UPDATED'
        : 'FOLLOW_UP_UPDATED',
      entityType: 'FollowUp',
      entityId: updated.id,
      description: statusChanged
        ? `Marked follow-up "${updated.title}" as ${updated.status}.`
        : `Updated follow-up reminder: "${updated.title}".`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({ followUp: serializeFollowUp(updated, new Date()) })
  } catch (err) {
    console.error('[FollowUps] Update error:', err)
    res.status(500).json({ error: 'Failed to update follow-up.' })
  }
})

router.delete('/:id', requirePermission('follow_ups', 'delete'), async (req, res) => {
  try {
    const actor = req.adminUser!
    const canManageAll = userHasPermission(actor, 'follow_ups', 'manage')
    const existing = await prisma.followUp.findUnique({
      where: { id: req.params.id },
      include: { enquiry: { select: { assignedToId: true } } },
    })
    if (!existing) {
      res.status(404).json({ error: 'Follow-up not found.' })
      return
    }
    if (
      !canManageAll &&
      existing.assignedToId !== actor.id &&
      existing.enquiry?.assignedToId !== actor.id
    ) {
      res.status(403).json({
        error: 'You can only delete follow-ups assigned to you.',
        requiredPermission: 'follow_ups:manage',
      })
      return
    }

    await prisma.followUp.delete({ where: { id: req.params.id } })

    await recordActivityLog({
      action: 'FOLLOW_UP_DELETED',
      entityType: 'FollowUp',
      entityId: existing.id,
      description: `Deleted follow-up reminder: "${existing.title}".`,
      ipAddress: req.ip ?? null,
      performedById: req.adminUser?.id ?? null,
    })

    res.json({ success: true })
  } catch (err) {
    console.error('[FollowUps] Delete error:', err)
    res.status(500).json({ error: 'Failed to delete follow-up.' })
  }
})

export default router
