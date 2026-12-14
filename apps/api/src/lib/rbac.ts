import { UserRole } from '@prisma/client'
import { prisma } from './prisma.js'

export const RBAC_ACTIONS = [
  'view',
  'create',
  'edit',
  'delete',
  'publish',
  'export',
  'manage',
] as const

export type RbacAction = (typeof RBAC_ACTIONS)[number]

export interface RbacModuleDefinition {
  key: RbacModule
  label: string
  category: string
  description: string
  actions: RbacAction[]
}

export const RBAC_MODULE_KEYS = [
  'dashboard',
  'destinations',
  'packages',
  'enquiries',
  'quotations',
  'customers',
  'follow_ups',
  'website_content',
  'website_settings',
  'media',
  'journals',
  'travelogram',
  'users',
  'roles',
  'activity_logs',
] as const

export type RbacModule = (typeof RBAC_MODULE_KEYS)[number]

export const RBAC_MODULE_DEFINITIONS: RbacModuleDefinition[] = [
  {
    key: 'dashboard',
    label: 'Dashboard & Analytics',
    category: 'Overview',
    description: 'Operational overview cards, portfolio metrics and live pipeline summaries.',
    actions: ['view'],
  },
  {
    key: 'destinations',
    label: 'Destinations',
    category: 'Travel Portfolio',
    description: 'Create and edit destination pages, builder sections, visibility and homepage spotlight.',
    actions: ['view', 'create', 'edit', 'delete', 'publish', 'manage'],
  },
  {
    key: 'packages',
    label: 'Travel Packages & Itineraries',
    category: 'Travel Portfolio',
    description: 'Curate packages, custom sections, pricing visibility and day-by-day itineraries.',
    actions: ['view', 'create', 'edit', 'delete', 'publish', 'manage'],
  },
  {
    key: 'media',
    label: 'Media Library',
    category: 'Travel Portfolio',
    description: 'Browse, upload and manage travel photography and branding assets.',
    actions: ['view', 'create', 'edit', 'delete', 'manage'],
  },
  {
    key: 'enquiries',
    label: 'Enquiries',
    category: 'Enquiries & Clients',
    description: 'Review inbound trip enquiries, update pipeline status and manage assignments (Manage grants access to all enquiries).',
    actions: ['view', 'edit', 'delete', 'export', 'manage'],
  },
  {
    key: 'quotations',
    label: 'Quotations',
    category: 'Enquiries & Clients',
    description: 'Create, send and manage client trip quotations (when Quotations module is enabled).',
    actions: ['view', 'create', 'edit', 'delete', 'export', 'manage'],
  },
  {
    key: 'customers',
    label: 'Customers',
    category: 'Enquiries & Clients',
    description: 'Access customer profiles and enquiry history (Manage grants access to all customer profiles).',
    actions: ['view', 'create', 'edit', 'delete', 'export', 'manage'],
  },
  {
    key: 'follow_ups',
    label: 'Follow-ups',
    category: 'Enquiries & Clients',
    description: 'Track and complete scheduled enquiry follow-ups (Manage grants access to all team follow-ups).',
    actions: ['view', 'create', 'edit', 'delete', 'manage'],
  },
  {
    key: 'website_content',
    label: 'Website Content Management',
    category: 'Content & Settings',
    description: 'Manage Hero Banner, About Us, Testimonials and FAQ copy on the public website.',
    actions: ['view', 'edit', 'publish'],
  },
  {
    key: 'journals',
    label: 'Escapde Journals',
    category: 'Content & Settings',
    description: 'Write, edit, publish and manage long-form Escapde Journals articles.',
    actions: ['view', 'create', 'edit', 'delete', 'publish'],
  },
  {
    key: 'travelogram',
    label: 'Travelogram',
    category: 'Content & Settings',
    description: 'Create, edit, publish and manage visual Travelogram stories.',
    actions: ['view', 'create', 'edit', 'delete', 'publish'],
  },
  {
    key: 'website_settings',
    label: 'Website Settings',
    category: 'Content & Settings',
    description: 'Configure brand identity, logo, contact channels, social links and SEO defaults.',
    actions: ['view', 'edit', 'manage'],
  },
  {
    key: 'users',
    label: 'User Management',
    category: 'Administration',
    description: 'Invite team members, change roles, activate/deactivate accounts and manage invitations.',
    actions: ['view', 'create', 'edit', 'delete', 'manage'],
  },
  {
    key: 'roles',
    label: 'Roles & Permissions',
    category: 'Administration',
    description: 'Create, duplicate, edit and delete custom Admin Portal roles and permission matrices.',
    actions: ['view', 'create', 'edit', 'delete', 'manage'],
  },
  {
    key: 'activity_logs',
    label: 'Activity Logs',
    category: 'Administration',
    description: 'Inspect and export the immutable security & audit trail.',
    actions: ['view', 'export'],
  },
]

const MODULE_DEF_MAP = new Map<string, RbacModuleDefinition>(
  RBAC_MODULE_DEFINITIONS.map((def) => [def.key, def]),
)

export type PermissionMap = Partial<Record<RbacModule, RbacAction[]>>

export function isValidPermissionPair(
  module: string,
  action: string,
): module is RbacModule {
  const def = MODULE_DEF_MAP.get(module)
  if (!def) return false
  return (def.actions as string[]).includes(action)
}

export function normalizePermissionsInput(
  input: Record<string, string[] | undefined> | null | undefined,
): Array<{ module: RbacModule; action: RbacAction }> {
  if (!input || typeof input !== 'object') return []
  const seen = new Set<string>()
  const pairs: Array<{ module: RbacModule; action: RbacAction }> = []

  for (const [moduleKey, rawActions] of Object.entries(input)) {
    const def = MODULE_DEF_MAP.get(moduleKey)
    if (!def || !Array.isArray(rawActions)) continue
    for (const rawAction of rawActions) {
      if (typeof rawAction !== 'string') continue
      const action = rawAction.trim().toLowerCase() as RbacAction
      if (!(def.actions as string[]).includes(action)) continue
      const token = `${def.key}:${action}`
      if (seen.has(token)) continue
      seen.add(token)
      pairs.push({ module: def.key, action })
    }
  }

  return pairs
}

export function permissionsRowsToMap(
  rows: Array<{ module: string; action: string }>,
): PermissionMap {
  const map: PermissionMap = {}
  for (const row of rows) {
    if (!isValidPermissionPair(row.module, row.action)) continue
    const existing = map[row.module] ?? []
    const action = row.action as RbacAction
    if (!existing.includes(action)) {
      existing.push(action)
    }
    map[row.module] = existing
  }
  return map
}

export function buildFullSuperAdminPermissions(): PermissionMap {
  const map: PermissionMap = {}
  for (const def of RBAC_MODULE_DEFINITIONS) {
    map[def.key] = [...def.actions]
  }
  return map
}

export function hasPermissionInMap(
  permissions: PermissionMap | null | undefined,
  module: RbacModule,
  action: RbacAction,
): boolean {
  if (!permissions) return false
  const actions = permissions[module]
  if (!Array.isArray(actions)) return false
  return actions.includes(action)
}

export function slugifyRoleName(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'custom-role'
  )
}

const DEFAULT_SUGGESTED_ROLES: Array<{
  name: string
  slug: string
  description: string
  permissions: PermissionMap
}> = [
  {
    name: 'Content Manager',
    slug: 'content-manager',
    description:
      'Manages destinations, travel packages, itineraries, media assets, website content and editorial stories.',
    permissions: {
      dashboard: ['view'],
      destinations: ['view', 'create', 'edit', 'publish', 'manage'],
      packages: ['view', 'create', 'edit', 'publish', 'manage'],
      media: ['view', 'create', 'edit', 'delete'],
      website_content: ['view', 'edit', 'publish'],
      journals: ['view', 'create', 'edit', 'delete', 'publish'],
      travelogram: ['view', 'create', 'edit', 'delete', 'publish'],
    },
  },
  {
    name: 'Sales Manager',
    slug: 'sales-manager',
    description:
      'Oversees all inbound trip enquiries, team assignments, customer profiles, follow-ups and quotations.',
    permissions: {
      dashboard: ['view'],
      enquiries: ['view', 'edit', 'delete', 'export', 'manage'],
      customers: ['view', 'create', 'edit', 'export', 'manage'],
      follow_ups: ['view', 'create', 'edit', 'delete', 'manage'],
      quotations: ['view', 'create', 'edit', 'delete', 'export', 'manage'],
    },
  },
  {
    name: 'Sales Executive',
    slug: 'sales-executive',
    description:
      'Handles enquiries, linked customer records, follow-ups and quotations assigned to their account.',
    permissions: {
      dashboard: ['view'],
      enquiries: ['view', 'edit'],
      customers: ['view'],
      follow_ups: ['view', 'create', 'edit'],
      quotations: ['view', 'create', 'edit'],
    },
  },
]

let bootstrapDone = false
let bootstrapPromise: Promise<void> | null = null

export async function ensureDefaultRbacBootstrap(force = false): Promise<void> {
  if (bootstrapDone && !force) return
  if (bootstrapPromise) return bootstrapPromise

  bootstrapPromise = (async () => {
    try {
      const existingRoleCount = await prisma.role.count()

      let superAdminRole = await prisma.role.findUnique({
        where: { slug: 'super-admin' },
        include: { permissions: true },
      })

      if (!superAdminRole) {
        const allPairs = normalizePermissionsInput(buildFullSuperAdminPermissions())
        superAdminRole = await prisma.role.create({
          data: {
            name: 'Super Admin',
            slug: 'super-admin',
            description:
              'Unrestricted full administrative control across all modules, users, roles and security logs.',
            isSystem: true,
            isEditable: false,
            permissions: {
              create: allPairs,
            },
          },
          include: { permissions: true },
        })
      } else {
        const allPairs = normalizePermissionsInput(buildFullSuperAdminPermissions())
        const existingSet = new Set(
          superAdminRole.permissions.map((p) => `${p.module}:${p.action}`),
        )
        const missingPairs = allPairs.filter(
          (p) => !existingSet.has(`${p.module}:${p.action}`),
        )
        if (missingPairs.length > 0) {
          await prisma.rolePermission.createMany({
            data: missingPairs.map((p) => ({
              roleId: superAdminRole!.id,
              module: p.module,
              action: p.action,
            })),
            skipDuplicates: true,
          })
        }
      }

      // Seed suggested editable default roles only during initial RBAC bootstrap
      // so admins can customize or delete them later without them regenerating.
      if (existingRoleCount === 0) {
        for (const roleDef of DEFAULT_SUGGESTED_ROLES) {
          const exists = await prisma.role.findUnique({ where: { slug: roleDef.slug } })
          if (exists) continue
          const pairs = normalizePermissionsInput(roleDef.permissions)
          await prisma.role.create({
            data: {
              name: roleDef.name,
              slug: roleDef.slug,
              description: roleDef.description,
              isSystem: false,
              isEditable: true,
              permissions: {
                create: pairs,
              },
            },
          })
        }
      }

      // Backfill existing legacy SUPER_ADMIN accounts so their rbacRole relation is populated.
      await prisma.user.updateMany({
        where: {
          role: UserRole.SUPER_ADMIN,
          rbacRoleId: null,
        },
        data: {
          rbacRoleId: superAdminRole.id,
        },
      })

      bootstrapDone = true
    } finally {
      bootstrapPromise = null
    }
  })()

  return bootstrapPromise
}
