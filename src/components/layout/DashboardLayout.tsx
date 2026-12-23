import React, { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Map as MapIcon,
  FolderKanban,
  ShieldCheck,
  Bell,
  IndianRupee,
  FileText,
  MessageSquareWarning,
  BarChart3,
  Users,
  Settings,
  Menu,
  X,
  ChevronDown,
  LogOut,
  Check,
} from 'lucide-react';
import { BrandMark } from '../shared/Primitives';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { ROLE_PROFILES } from '../../data/demoData';
import { UserRole } from '../../types/bhusetu';

interface NavEntry {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
}

const ROUTE_TITLES: Record<string, string> = {
  '/app': 'Dashboard',
  '/app/records': 'Land Records',
  '/app/map': 'GIS Land Map',
  '/app/projects': 'Acquisition Projects',
  '/app/verification': 'Ownership Verification',
  '/app/notifications': 'Notifications',
  '/app/compensation': 'Compensation Management',
  '/app/documents': 'Document Management',
  '/app/grievances': 'Grievances',
  '/app/reports': 'Reports & Analytics',
  '/app/users': 'User Management',
  '/app/settings': 'Settings',
};

export const DashboardLayout: React.FC = () => {
  const { role, setRole, currentProfile, notifications, grievances, verifications } = useBhuSetu();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read && n.targetRoles.includes(role)).length,
    [notifications, role]
  );
  const openGrievanceCount = useMemo(
    () => grievances.filter((g) => g.status !== 'Resolved').length,
    [grievances]
  );
  const pendingVerCount = useMemo(
    () => verifications.filter((v) => v.status === 'Pending' || v.status === 'Clarification Needed').length,
    [verifications]
  );

  const navItems: NavEntry[] = useMemo(
    () => [
      { label: 'Dashboard', to: '/app', icon: LayoutDashboard, roles: ['admin', 'officer', 'citizen', 'agency'] },
      {
        label: role === 'citizen' ? 'My Land Records' : 'Land Records',
        to: '/app/records',
        icon: FileSpreadsheet,
        roles: ['admin', 'officer', 'citizen', 'agency'],
      },
      { label: 'GIS Land Map', to: '/app/map', icon: MapIcon, roles: ['admin', 'officer', 'citizen', 'agency'] },
      {
        label: 'Acquisition Projects',
        to: '/app/projects',
        icon: FolderKanban,
        roles: ['admin', 'officer', 'agency'],
      },
      {
        label: 'Ownership Verification',
        to: '/app/verification',
        icon: ShieldCheck,
        roles: ['admin', 'officer'],
        badge: pendingVerCount || undefined,
      },
      {
        label: 'Notifications',
        to: '/app/notifications',
        icon: Bell,
        roles: ['admin', 'officer', 'citizen', 'agency'],
        badge: unreadCount || undefined,
      },
      {
        label: 'Compensation Management',
        to: '/app/compensation',
        icon: IndianRupee,
        roles: ['admin', 'officer', 'citizen'],
      },
      {
        label: 'Document Management',
        to: '/app/documents',
        icon: FileText,
        roles: ['admin', 'officer', 'citizen', 'agency'],
      },
      {
        label: 'Grievances',
        to: '/app/grievances',
        icon: MessageSquareWarning,
        roles: ['admin', 'officer', 'citizen'],
        badge: openGrievanceCount || undefined,
      },
      {
        label: 'Reports & Analytics',
        to: '/app/reports',
        icon: BarChart3,
        roles: ['admin', 'officer', 'agency'],
      },
      { label: 'User Management', to: '/app/users', icon: Users, roles: ['admin'] },
      { label: 'Settings', to: '/app/settings', icon: Settings, roles: ['admin', 'officer', 'citizen', 'agency'] },
    ],
    [role, unreadCount, openGrievanceCount, pendingVerCount]
  );

  const visibleNav = navItems.filter((item) => item.roles.includes(role));
  const currentTitle = ROUTE_TITLES[location.pathname] || 'Workspace';

  const SidebarBody = (
    <div className="h-full flex flex-col bg-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#0B1524]/8 shrink-0">
        <Link to="/" onClick={() => setSidebarOpen(false)}>
          <BrandMark compact />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 text-[#5A6577] hover:text-[#0B1524] rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Dashboard navigation">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/app'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#0B1524] text-[#FAF9F6]'
                    : 'text-[#475569] hover:text-[#0B1524] hover:bg-[#F4F2EC]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#7DD3C4]' : 'text-[#64748B]'}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`font-mono-num text-[11px] shrink-0 ${
                        isActive ? 'text-[#CBD5E1]' : 'text-[#5A6577]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Profile & Exit */}
      <div className="p-3 border-t border-[#0B1524]/8 shrink-0">
        <div className="px-3 py-2.5 rounded-lg bg-[#FAF9F6] border border-[#0B1524]/6">
          <div className="flex items-center gap-2.5">
            {currentProfile.avatarUrl ? (
              <img
                src={currentProfile.avatarUrl}
                alt={currentProfile.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover object-top border border-[#0B1524]/10 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#0F6B5C] text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                {currentProfile.name
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#0B1524] truncate">{currentProfile.name}</p>
              <p className="text-[11.5px] text-[#5A6577] truncate">{currentProfile.shortLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-2.5 w-full flex items-center justify-center gap-1.5 py-1.5 text-[12px] font-medium text-[#475569] hover:text-[#0B1524] border border-[#0B1524]/10 rounded-md bg-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Return to Landing Site
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#0B1524] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 border-r border-[#0B1524]/8 sticky top-0 h-screen z-30">
        {SidebarBody}
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 bg-[#0B1524]/40"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[272px] max-w-[85vw] h-full border-r border-[#0B1524]/10 shadow-xl"
            >
              {SidebarBody}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-[#F6F5F0]/90 backdrop-blur-md border-b border-[#0B1524]/8 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="lg:hidden p-2 -ml-2 text-[#0B1524] hover:bg-[#EAE8E1] rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-[13.5px]">
              <Link to="/app" className="text-[#5A6577] hover:text-[#0B1524] hidden sm:inline whitespace-nowrap">
                BhuSetu
              </Link>
              <span className="text-[#94A3B8] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-display font-bold text-[#0B1524] truncate">{currentTitle}</span>
              <span className="hidden md:inline text-[12px] text-[#5A6577] pl-2 border-l border-[#0B1524]/12 ml-2 whitespace-nowrap">
                Demo Data · UP Pilot
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Role Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setRoleMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-[12.5px] font-medium text-[#0B1524] bg-white border border-[#0B1524]/12 rounded-lg hover:border-[#0B1524]/25 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="hidden sm:inline text-[#5A6577]">Role:</span>
                <span>{currentProfile.shortLabel}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5A6577]" />
              </button>
              <AnimatePresence>
                {roleMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setRoleMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-72 bg-white border border-[#0B1524]/10 rounded-xl shadow-[0_16px_40px_-12px_rgba(11,21,36,0.2)] p-1.5 z-40"
                    >
                      <p className="px-2.5 py-1.5 text-[11.5px] font-medium text-[#5A6577]">
                        Switch Demo Stakeholder View
                      </p>
                      {(['admin', 'officer', 'citizen', 'agency'] as UserRole[]).map((rk) => {
                        const prof = ROLE_PROFILES[rk];
                        const active = rk === role;
                        return (
                          <button
                            key={rk}
                            type="button"
                            onClick={() => {
                              setRole(rk, true);
                              setRoleMenuOpen(false);
                              navigate('/app');
                            }}
                            className={`w-full text-left px-2.5 py-2 rounded-lg flex items-start justify-between gap-2 transition-colors ${
                              active ? 'bg-[#ECF5F3]' : 'hover:bg-[#F4F2EC]'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-[13px] font-semibold text-[#0B1524] truncate">{prof.label}</p>
                              <p className="text-[11.5px] text-[#5A6577] truncate">{prof.name}</p>
                            </div>
                            {active && <Check className="w-4 h-4 text-[#0F6B5C] mt-0.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/app/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative p-2 bg-white border border-[#0B1524]/12 rounded-lg text-[#334155] hover:text-[#0B1524] hover:border-[#0B1524]/25 transition-colors shrink-0"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#0F6B5C] text-white text-[10px] font-semibold flex items-center justify-center font-mono-num">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
