import React, { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Compass,
  Database,
  LogOut,
  Menu,
  Plus,
  Search,
  Shield,
  User,
} from 'lucide-react'
import { ENABLE_QUOTATIONS } from '../../config/features'
import { useAdminStats } from '../../context/AdminStatsContext'
import { useAuth } from '../../context/AuthContext'
import { authApi } from '../../lib/api'

interface HeaderProps {
  onMenuClick: () => void
}

function getInitials(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'AD'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const Header: React.FC<HeaderProps> = ({ onMenuClick }) => {
  const location = useLocation()
  const navigate = useNavigate()
  const { summary } = useAdminStats()
  const { user, canAccessModule, hasPermission, clearAuth } = useAuth()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)

  const canViewEnquiries = canAccessModule('enquiries')
  const canViewFollowUps = canAccessModule('follow_ups')
  const canViewSettings = canAccessModule('website_settings')
  const canCreateQuotation = ENABLE_QUOTATIONS && hasPermission('quotations', 'create')

  const newEnquiries = canViewEnquiries
    ? (summary?.recentEnquiries ?? []).filter((e) => e.status === 'NEW')
    : []
  const pendingFollowUps = canViewFollowUps ? (summary?.upcomingFollowUps ?? []) : []
  const attentionCount =
    (canViewEnquiries ? summary?.enquiries.newCount ?? 0 : 0) +
    (canViewFollowUps ? summary?.followUps.pending ?? 0 : 0)

  const getPageInfo = (pathname: string) => {
    switch (pathname) {
      case '/':
      case '/dashboard':
        return {
          title: 'Operational Overview',
          subtitle: 'Real-time performance, enquiries & travel portfolio',
        }
      case '/destinations':
        return {
          title: 'Destinations Directory',
          subtitle: 'Manage domestic and international destinations',
        }
      case '/packages':
        return {
          title: 'Travel Packages',
          subtitle: 'Curated itineraries, pricing & seasonal collections',
        }
      case '/itineraries':
        return {
          title: 'Itinerary Timeline Explorer',
          subtitle: 'Day-by-day sightseeing, meals & accommodation',
        }
      case '/media':
        return {
          title: 'Media Asset Library',
          subtitle: 'High-resolution travel photography & banner assets',
        }
      case '/enquiries':
        return {
          title: 'Customer Enquiries & Leads',
          subtitle: 'Client trip requests and offline coordination pipeline',
        }
      case '/quotations':
        return {
          title: 'Quotations & Estimates',
          subtitle: 'Generate, send and track handcrafted trip estimates',
        }
      case '/customers':
        return {
          title: 'Customer Directory',
          subtitle: 'Client preferences, contact history & notes',
        }
      case '/follow-ups':
        return {
          title: 'Follow-ups & Client Tasks',
          subtitle: 'Scheduled enquiry check-ins, due dates & consultation reminders',
        }
      case '/content':
        return {
          title: 'Website Content',
          subtitle: 'Manage hero banner, about page, testimonials & FAQ copy',
        }
      case '/journals':
        return {
          title: 'Escapde Journals',
          subtitle: 'Long-form editorial articles, guides & magazine stories',
        }
      case '/travelogram':
        return {
          title: 'Travelogram',
          subtitle: 'Visual photo- and video-led travel stories',
        }
      case '/analytics':
        return {
          title: 'Travel Portfolio & Demand Analytics',
          subtitle: 'Destination popularity, enquiry trends & seasonality',
        }
      case '/settings':
        return {
          title: 'Website & Brand Settings',
          subtitle: 'Brand profile, logo management, contact channels & SEO defaults',
        }
      case '/users':
        return {
          title: 'User Management',
          subtitle: 'Team invitations, role assignments & active account controls',
        }
      case '/roles':
        return {
          title: 'Roles & Permissions',
          subtitle: 'Custom role definitions and granular module access control',
        }
      case '/activity-logs':
        return {
          title: 'Administrative Activity Logs',
          subtitle: 'Immutable audit trail of all administrative & security actions',
        }
      case '/profile':
        return {
          title: 'My Profile & Security',
          subtitle: 'Account identity, role permissions & password credentials',
        }
      default:
        return { title: 'Admin Console', subtitle: 'Escapde Travels Administration' }
    }
  }

  const pageInfo = getPageInfo(location.pathname)
  const roleLabel = user?.rbacRole?.name || (user?.isSuperAdmin ? 'Super Admin' : user?.role || 'Team Member')

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-[#DDD6CB] bg-[#FFFDFC]/95 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-[#746B60] hover:bg-[#F2EEE7] hover:text-[#29271F] lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#29271F] font-display">
            {pageInfo.title}
          </h1>
          <p className="hidden sm:block text-xs text-[#746B60]">{pageInfo.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden md:flex items-center gap-2 rounded-full border border-[#D4DFB1] bg-[#F6F8EF] px-3 py-1 text-xs font-semibold text-[#505C28]">
          <Database className="h-3.5 w-3.5" />
          <span>PostgreSQL 16 Connected</span>
        </div>

        {canViewEnquiries && (
          <button
            type="button"
            onClick={() => navigate('/enquiries')}
            className="flex items-center gap-2 rounded-xl border border-[#DDD6CB] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#746B60] hover:border-[#8E8476] hover:text-[#29271F] transition-colors"
          >
            <Search className="h-3.5 w-3.5 text-[#8E8476]" />
            <span className="hidden sm:inline">Search enquiries...</span>
          </button>
        )}

        {canCreateQuotation && (
          <NavLink
            to="/quotations"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#915C27] hover:bg-[#74481E] px-3.5 py-1.5 text-xs font-semibold text-[#FFFDFC] transition-colors shadow-xs"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>New Quote</span>
          </NavLink>
        )}

        {(canViewEnquiries || canViewFollowUps) && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              aria-label="Notifications"
              className="relative rounded-lg p-2 text-[#746B60] hover:bg-[#F2EEE7] hover:text-[#29271F] transition-colors"
            >
              <Bell className="h-4 w-4" />
              {attentionCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#915C27]" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-4 shadow-xl z-50 text-[#29271F]">
                <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-2">
                  <span className="text-xs font-bold text-[#29271F]">Notifications</span>
                  <span className="text-[10px] text-[#915C27] font-semibold bg-[#FBF6EF] px-2 py-0.5 rounded-full border border-[#E8CDA9]">
                    {attentionCount} Pending
                  </span>
                </div>
                <div className="mt-3 space-y-2 text-xs max-h-72 overflow-y-auto">
                  {pendingFollowUps.slice(0, 2).map((fu) => (
                    <button
                      key={fu.id}
                      type="button"
                      onClick={() => {
                        setShowNotifications(false)
                        navigate('/follow-ups')
                      }}
                      className="w-full text-left rounded-xl bg-[#FAF8F4] border border-[#E8E2D8] p-2.5 hover:border-[#915C27]/40 transition-colors"
                    >
                      <p className="font-semibold text-[#29271F]">
                        {fu.isOverdue ? 'Overdue Follow-up' : 'Pending Follow-up'}
                      </p>
                      <p className="text-[#746B60] text-[11px] mt-0.5 line-clamp-1">{fu.title}</p>
                      <span className="text-[10px] text-[#82520F] font-semibold">
                        Due {new Date(fu.dueDate).toLocaleDateString()}
                      </span>
                    </button>
                  ))}
                  {newEnquiries.slice(0, 2).map((enq) => (
                    <button
                      key={enq.id}
                      type="button"
                      onClick={() => {
                        setShowNotifications(false)
                        navigate('/enquiries')
                      }}
                      className="w-full text-left rounded-xl bg-[#FAF8F4] border border-[#E8E2D8] p-2.5 hover:border-[#915C27]/40 transition-colors"
                    >
                      <p className="font-semibold text-[#29271F]">New Enquiry Received</p>
                      <p className="text-[#746B60] text-[11px] mt-0.5 line-clamp-1">
                        {enq.name} · {enq.packageName || enq.destination || 'General Enquiry'}
                      </p>
                      <span className="text-[10px] text-[#746B60]">
                        {new Date(enq.createdAt).toLocaleDateString()}
                      </span>
                    </button>
                  ))}
                  {attentionCount === 0 && (
                    <p className="py-4 text-center text-[11px] text-[#746B60]">
                      All caught up — no pending enquiries or follow-ups.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Authenticated User Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-[#F2EEE7] transition-colors border border-transparent hover:border-[#DDD6CB]"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#915C27] text-xs font-bold text-[#FFFDFC]">
              {getInitials(user?.name)}
            </div>
            <span className="hidden sm:block text-xs font-semibold text-[#29271F]">
              {user?.name || 'Admin'}
            </span>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#DDD6CB] bg-[#FFFDFC] p-2 shadow-xl z-50 text-[#29271F]">
              <div className="border-b border-[#E8E2D8] px-3 py-2 bg-[#FAF8F4] rounded-xl mb-1">
                <p className="text-xs font-bold text-[#29271F] truncate">
                  {user?.name || 'Admin User'}
                </p>
                <p className="text-[11px] text-[#746B60] truncate">{user?.email || ''}</p>
                <span className="mt-1 inline-flex items-center gap-1 rounded bg-[#EAF0D8] px-1.5 py-0.5 text-[10px] font-semibold text-[#3C451F] border border-[#D4DFB1]">
                  <Shield className="h-2.5 w-2.5" /> {roleLabel}
                </span>
              </div>
              <div className="space-y-0.5">
                <NavLink
                  to="/profile"
                  onClick={() => setShowUserMenu(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-[#514A41] hover:bg-[#F2EEE7] hover:text-[#29271F]"
                >
                  <User className="h-3.5 w-3.5 text-[#8E8476]" />
                  Profile &amp; Security
                </NavLink>
                {canViewSettings && (
                  <NavLink
                    to="/settings"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-[#514A41] hover:bg-[#F2EEE7] hover:text-[#29271F]"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#8E8476]" />
                    Website Settings
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await authApi.logout()
                    } finally {
                      clearAuth()
                      navigate('/login', { replace: true })
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs text-[#A33E32] hover:bg-[#FCF0ED]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
