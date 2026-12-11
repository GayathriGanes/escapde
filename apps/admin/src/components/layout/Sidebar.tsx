import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  MapPin,
  Package,
  CalendarDays,
  Image as ImageIcon,
  MessageSquare,
  FileText,
  Users,
  Clock,
  Globe,
  BarChart3,
  Settings,
  ShieldCheck,
  UserCheck,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { ENABLE_QUOTATIONS } from '../../config/features';
import { useAdminStats } from '../../context/AdminStatsContext';
import { getPublicWebsiteBaseUrl } from '../destinations/helpers';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  badge?: string;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const { summary } = useAdminStats();

  const destinationsCount = summary?.destinations.total;
  const packagesCount = summary?.packages.total;
  const mediaCount = summary?.media.total;
  const newEnquiriesCount = summary?.enquiries.newCount ?? 0;
  const pendingFollowUpsCount = summary?.followUps.pending ?? 0;

  const navGroups: NavGroup[] = [
    {
      group: 'OVERVIEW',
      items: [
        { name: 'Dashboard', path: '/', icon: LayoutDashboard },
      ],
    },
    {
      group: 'TRAVEL PORTFOLIO',
      items: [
        {
          name: 'Destinations',
          path: '/destinations',
          icon: MapPin,
          ...(destinationsCount !== undefined ? { count: destinationsCount } : {}),
        },
        {
          name: 'Travel Packages',
          path: '/packages',
          icon: Package,
          ...(packagesCount !== undefined ? { count: packagesCount } : {}),
        },
        { name: 'Itineraries', path: '/itineraries', icon: CalendarDays },
        {
          name: 'Media Library',
          path: '/media',
          icon: ImageIcon,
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
          ...(newEnquiriesCount > 0 ? { badge: String(newEnquiriesCount) } : {}),
        },
        ...(ENABLE_QUOTATIONS
          ? [{ name: 'Quotations', path: '/quotations', icon: FileText }]
          : []),
        { name: 'Customers', path: '/customers', icon: Users },
        {
          name: 'Follow-ups',
          path: '/follow-ups',
          icon: Clock,
          ...(pendingFollowUpsCount > 0 ? { badge: String(pendingFollowUpsCount) } : {}),
        },
      ],
    },
    {
      group: 'CONTENT & SETTINGS',
      items: [
        { name: 'Website Content', path: '/content', icon: Globe },
        { name: 'Reports & Analytics', path: '/analytics', icon: BarChart3 },
        { name: 'Website Settings', path: '/settings', icon: Settings },
      ],
    },
    {
      group: 'ADMINISTRATION',
      items: [
        { name: 'Activity Logs', path: '/activity-logs', icon: ShieldCheck },
        { name: 'Admin Profile', path: '/profile', icon: UserCheck },
      ],
    },
  ];

  const handleLogout = () => {
    localStorage.removeItem('escapde_admin_auth');
    navigate('/login');
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#292F17]/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar container with Deep Botanical Olive (#292F17) from design spec */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#3C451F] bg-[#292F17] text-[#FAF8F4] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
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

        {/* Navigation scroll area */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {navGroups.map((group) => (
            <div key={group.group}>
              <h4 className="px-3 text-[10px] font-bold tracking-wider text-[#8E8476] uppercase mb-2">
                {group.group}
              </h4>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => {
                      if (window.innerWidth < 1024) onClose();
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

          {/* Quick link to live public website */}
          <div className="pt-2">
            <a
              href={getPublicWebsiteBaseUrl()}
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
          </div>
        </div>

        {/* User profile footer */}
        <div className="border-t border-[#3C451F] p-3 bg-[#232813]">
          <div className="flex items-center justify-between rounded-lg p-2 hover:bg-[#3C451F]/60 transition-colors">
            <NavLink to="/profile" className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#915C27] text-xs font-bold text-[#FFFDFC]">
                SA
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#FFFDFC]">
                  Super Admin
                </p>
                <p className="truncate text-[11px] text-[#BDB3A5]">
                  bookingbyescapde@gmail.com
                </p>
              </div>
            </NavLink>
            <button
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
  );
};
