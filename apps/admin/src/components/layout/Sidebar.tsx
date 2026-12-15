import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Clapperboard,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react'
import { ENABLE_QUOTATIONS } from '../../config/features'
import { useAdminStats } from '../../context/AdminStatsContext'
import { useAuth } from '../../context/AuthContext'
import { authApi, type RbacModule } from '../../lib/api'
import { buildPublicWebsiteUrl } from '../../lib/publicWebsiteUrl'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface NavItem {
  name: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  module?: RbacModule
  count?: number
  badge?: string
}

interface NavGroup {
  group: string
  items: NavItem[]
}

function getUserInitials(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate()
  const { summary } = useAdminStats()
  const { user, canAccessModule, clearAuth } = useAuth()

  const destinationsCount = summary?.destinations.total
  const packagesCount = summary?.packages.total
  const mediaCount = summary?.media.total
  const newEnquiriesCount = summary?.enquiries.newCount ?? 0
  const pendingFollowUpsCount = summary?.followUps.pending ?? 0

  const navGroups: NavGroup[] = [
    {
      group: 'OVERVIEW',
      items: [{ name: 'Dashboard', path: '/', icon: LayoutDashboard, module: 'dashboard' }],
    },
    {
      group: 'TRAVEL PORTFOLIO',
      items: [
        {
          name: 'Destinations',
          path: '/destinations',
          icon: MapPin,
          module: 'destinations',
          ...(destinationsCount !== undefined ? { count: destinationsCount } : {}),
        },
        {
          name: 'Travel Packages',
          path: '/packages',
          icon: Package,
          module: 'packages',
          ...(packagesCount !== undefined ? { count: packagesCount } : {}),
        },
        { name: 'Itineraries', path: '/itineraries', icon: CalendarDays, module: 'packages' },
        {
          name: 'Media Library',
          path: '/media',
          icon: ImageIcon,
          module: 'media',
          ...(mediaCount !== undefined ? { count: mediaCount } : {}),
        },
      ],
    },
    {
      group: 'ENQUIRIES & CLIENTS',
      items: [
        {
          name: 'Enquiries',
          path: '/enquiries',
          icon: MessageSquare,
          module: 'enquiries',
          ...(newEnquiriesCount > 0 ? { badge: String(newEnquiriesCount) } : {}),
        },
        ...(ENABLE_QUOTATIONS
          ? [{ name: 'Quotations', path: '/quotations', icon: FileText, module: 'quotations' as RbacModule }]
          : []),
        { name: 'Customers', path: '/customers', icon: Users, module: 'customers' },
        {
          name: 'Follow-ups',
          path: '/follow-ups',
          icon: Clock,
          module: 'follow_ups',
          ...(pendingFollowUpsCount > 0 ? { badge: String(pendingFollowUpsCount) } : {}),
        },
      ],
    },
    {
      group: 'CONTENT & SETTINGS',
      items: [
        { name: 'Website Content', path: '/content', icon: Globe, module: 'website_content' },
        { name: 'Escapde Journals', path: '/journals', icon: BookOpen, module: 'journals' },
        { name: 'Travelogram', path: '/travelogram', icon: Clapperboard, module: 'travelogram' },
        { name: 'Reports & Analytics', path: '/analytics', icon: BarChart3, module: 'dashboard' },
        { name: 'Website Settings', path: '/settings', icon: Settings, module: 'website_settings' },
      ],
    },
    {
      group: 'ADMINISTRATION',
      items: [
        { name: 'User Management', path: '/users', icon: UserCog, module: 'users' },
        { name: 'Roles & Permissions', path: '/roles', icon: KeyRound, module: 'roles' },
        { name: 'Activity Logs', path: '/activity-logs', icon: ShieldCheck, module: 'activity_logs' },
        { name: 'My Profile', path: '/profile', icon: UserCheck },
      ],
    },
  ]

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.module || canAccessModule(item.module)),
    }))
    .filter((group) => group.items.length > 0)

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } catch {
      // Clear local session state even if network request fails
    } finally {
      clearAuth()
      navigate('/login', { replace: true })
    }
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#292F17]/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#3C451F] bg-[#292F17] text-[#FAF8F4] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#3C451F] px-5 bg-[#232813]">
          <NavLink to="/" className="flex items-center gap-3 group">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#D4AF6A]/30 bg-[#915C27] shadow-sm group-hover:border-[#D4AF6A]/60 transition-colors">
              <img src="/logo.jpg" alt="Escapde Travels" className="h-full w-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-[#FFFDFC] font-display">
                  Escapde
                </span>
                <span className="rounded bg-[#505C28] px-1.5 py-0.2 text-[10px] font-semibold text-[#D4DFB1] border border-[#7C8E40]">
                  ADMIN
                </span>
              </div>
              <p className="text-[11px] text-[#BDB3A5] font-medium tracking-wide">
                Where Every Journey's Mapped
              </p>
            </div>
          </NavLink>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {visibleGroups.map((group) => (
            <div key={group.group}>
              <h4 className="px-3 text-[10px] font-bold tracking-wider text-[#8E8476] uppercase mb-2">
                {group.group}
              </h4>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose()
                    }}
                    className={({ isActive }) =>
                      `group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-[#647332] text-[#FFFDFC] shadow-sm font-semibold'
                          : 'text-[#DDD6CB] hover:bg-[#3C451F] hover:text-[#FFFDFC]'
                      }`
                    }
                  >
                    <div className="flex items-center gap-3">
                      <item.icon className="h-4 w-4 shrink-0 transition-colors group-hover:text-[#D4DFB1]" />
                      <span>{item.name}</span>
                    </div>

                    {item.count !== undefined && (
                      <span className="rounded bg-[#3C451F] px-2 py-0.5 text-xs text-[#DDD6CB] group-hover:text-white">
                        {item.count}
                      </span>
                    )}

                    {item.badge && (
                      <span className="rounded-full bg-[#915C27] px-2 py-0.5 text-xs font-semibold text-[#FFFDFC]">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}

          <div className="pt-2">
            {(() => {
              const publicWebsiteUrl = buildPublicWebsiteUrl('/')
              if (!publicWebsiteUrl) {
                return (
                  <div
                    title="Set VITE_PUBLIC_WEBSITE_URL on the Admin service and rebuild to enable this link"
                    className="flex items-center justify-between rounded-lg border border-[#3C451F]/60 bg-[#232813]/40 px-3 py-2.5 text-xs text-[#8E8476] cursor-not-allowed"
                  >
                    <span className="flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5 text-[#8E8476]" />
                      Public URL Not Set
                    </span>
                  </div>
                )
              }
              return (
                <a
                  href={publicWebsiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg border border-[#3C451F] bg-[#232813]/80 px-3 py-2.5 text-xs text-[#DDD6CB] hover:bg-[#3C451F] hover:text-[#FFFDFC] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Globe className="h-3.5 w-3.5 text-[#B8C983]" />
                    View Public Website
                  </span>
                  <ExternalLink className="h-3 w-3 text-[#BDB3A5]" />
                </a>
              )
            })()}
          </div>
        </div>

        <div className="border-t border-[#3C451F] p-3 bg-[#232813]">
          <div className="flex items-center justify-between rounded-lg p-2 hover:bg-[#3C451F]/60 transition-colors">
            <NavLink to="/profile" className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#915C27] text-xs font-bold text-[#FFFDFC]">
                {getUserInitials(user?.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#FFFDFC]">
                  {user?.name || 'Admin User'}
                </p>
                <p className="truncate text-[11px] text-[#BDB3A5]">
                  {user?.rbacRole?.name || user?.email || ''}
                </p>
              </div>
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-lg p-1.5 text-[#BDB3A5] hover:bg-[#A33E32]/20 hover:text-[#FCF0ED] transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
