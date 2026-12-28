import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  ChevronRight,
  LogOut,
  Check,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  CheckCheck,
  ArrowUpRight,
  User,
  UserCheck,
  History,
} from 'lucide-react';
import { BrandMark, BreadcrumbItem, Breadcrumbs } from '../shared/Primitives';
import { ErrorBoundary } from '../shared/ErrorBoundary';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AUTH_PORTALS, PORTAL_BY_ROLE, useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/bhusetu';

type NavGroupId = 'Overview' | 'Operations' | 'Governance';

interface NavEntry {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles: UserRole[];
  count?: number;
  group: NavGroupId;
}

const COLLAPSE_KEY = 'bhusetu_sidebar_collapsed';
const GROUPS_KEY = 'bhusetu_sidebar_groups_v1';

const ROUTE_META: Record<string, { group: string; label: string }> = {
  '/app': { group: 'Overview', label: 'Dashboard' },
  '/app/map': { group: 'Overview', label: 'GIS Land Map' },
  '/app/records': { group: 'Operations', label: 'Land Records' },
  '/app/projects': { group: 'Operations', label: 'Projects' },
  '/app/verification': { group: 'Operations', label: 'Verification' },
  '/app/compensation': { group: 'Operations', label: 'Compensation' },
  '/app/documents': { group: 'Operations', label: 'Documents' },
  '/app/grievances': { group: 'Operations', label: 'Grievances' },
  '/app/notifications': { group: 'Governance', label: 'Notifications' },
  '/app/reports': { group: 'Governance', label: 'Analytics' },
  '/app/audit': { group: 'Governance', label: 'Audit Trail' },
  '/app/users': { group: 'Governance', label: 'Users' },
  '/app/profile': { group: 'Governance', label: 'Profile' },
  '/app/settings': { group: 'Governance', label: 'Settings' },
};

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const {
    role,
    currentProfile,
    notifications,
    grievances,
    verifications,
    parcels,
    projects,
    documents,
    markNotificationRead,
    markAllNotificationsRead,
  } = useBhuSetu();

  const displayRole = user?.role ?? role;
  const displayName = user?.name ?? currentProfile.name;
  const displayDesignation = user?.designation ?? currentProfile.designation;
  const displayEmail = user?.email ?? currentProfile.email;
  const displayJurisdiction = user?.jurisdiction ?? currentProfile.jurisdiction;
  const displayShortRole = PORTAL_BY_ROLE.get(displayRole)?.shortTitle ?? currentProfile.shortLabel;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(GROUPS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const commandInputRef = useRef<HTMLInputElement | null>(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage error
    }
  }, [collapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(GROUPS_KEY, JSON.stringify(closedGroups));
    } catch {
      // ignore storage error
    }
  }, [closedGroups]);

  // Global Cmd/Ctrl + K command palette shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        setNotifMenuOpen(false);
        setProfileMenuOpen(false);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setNotifMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (commandOpen) {
      const timer = window.setTimeout(() => commandInputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
    setSearchQuery('');
    return undefined;
  }, [commandOpen]);

  const unreadNotifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          !n.read &&
          (n.targetRoles.includes(displayRole) ||
            (displayRole === 'state_admin' && n.targetRoles.includes('admin')))
      ),
    [notifications, displayRole]
  );

  const roleNotifications = useMemo(
    () =>
      notifications
        .filter(
          (n) =>
            n.targetRoles.includes(displayRole) ||
            (displayRole === 'state_admin' && n.targetRoles.includes('admin'))
        )
        .slice(0, 5),
    [notifications, displayRole]
  );

  const openGrievanceCount = useMemo(
    () => grievances.filter((g) => g.status !== 'Resolved').length,
    [grievances]
  );

  const pendingVerCount = useMemo(
    () =>
      verifications.filter((v) => v.status === 'Pending' || v.status === 'Clarification Needed')
        .length,
    [verifications]
  );

  const navItems: NavEntry[] = useMemo(
    () => [
      {
        label: 'Dashboard',
        to: '/app',
        icon: LayoutDashboard,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Overview',
      },
      {
        label: 'GIS Map',
        to: '/app/map',
        icon: MapIcon,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Overview',
      },
      {
        label: 'Citizen Portal',
        to: '/citizen',
        icon: User,
        roles: ['admin', 'state_admin', 'officer', 'citizen'],
        group: 'Overview',
      },
      {
        label: displayRole === 'citizen' ? 'My Land Records' : 'Land Records',
        to: '/app/records',
        icon: FileSpreadsheet,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Operations',
      },
      {
        label: 'Projects',
        to: '/app/projects',
        icon: FolderKanban,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'Operations',
      },
      {
        label: 'Verification',
        to: '/app/verification',
        icon: ShieldCheck,
        roles: ['admin', 'state_admin', 'officer'],
        count: pendingVerCount || undefined,
        group: 'Operations',
      },
      {
        label: 'Compensation',
        to: '/app/compensation',
        icon: IndianRupee,
        roles: ['admin', 'state_admin', 'officer', 'citizen'],
        group: 'Operations',
      },
      {
        label: 'Documents',
        to: '/app/documents',
        icon: FileText,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Operations',
      },
      {
        label: 'Grievances',
        to: '/app/grievances',
        icon: MessageSquareWarning,
        roles: ['admin', 'state_admin', 'officer', 'citizen'],
        count: openGrievanceCount || undefined,
        group: 'Operations',
      },
      {
        label: 'Notifications',
        to: '/app/notifications',
        icon: Bell,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        count: unreadNotifications.length || undefined,
        group: 'Governance',
      },
      {
        label: 'Analytics',
        to: '/app/reports',
        icon: BarChart3,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'Governance',
      },
      {
        label: 'Audit Trail',
        to: '/app/audit',
        icon: History,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Governance',
      },
      {
        label: 'Users',
        to: '/app/users',
        icon: Users,
        roles: ['admin'],
        group: 'Governance',
      },
      {
        label: 'Profile',
        to: '/app/profile',
        icon: UserCheck,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Governance',
      },
      {
        label: 'Settings',
        to: '/app/settings',
        icon: Settings,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Governance',
      },
    ],
    [displayRole, unreadNotifications.length, openGrievanceCount, pendingVerCount]
  );

  const visibleGroups = useMemo(() => {
    const order: NavGroupId[] = ['Overview', 'Operations', 'Governance'];
    return order
      .map((group) => ({
        group,
        items: navItems.filter((item) => item.group === group && item.roles.includes(displayRole)),
      }))
      .filter((g) => g.items.length > 0);
  }, [navItems, displayRole]);

  // Keep active route's navigation group open automatically
  useEffect(() => {
    const active = navItems.find(
      (item) =>
        item.to === location.pathname ||
        (item.to !== '/app' && item.to !== '/' && location.pathname.startsWith(item.to + '/'))
    );
    if (active && closedGroups[active.group]) {
      setClosedGroups((prev) => ({ ...prev, [active.group]: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const toggleGroup = (group: string) => {
    setClosedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  // Contextual top-bar breadcrumbs
  const breadcrumbs = useMemo<BreadcrumbItem[]>(() => {
    const path = location.pathname;
    if (path.startsWith('/app/projects/')) {
      const idOrCode = path.replace('/app/projects/', '').split('/')[0];
      const match = projects.find((p) => p.id === idOrCode || p.code === idOrCode);
      return [
        { label: 'BhuSetu', to: '/app' },
        { label: 'Projects', to: '/app/projects' },
        { label: match ? match.code : idOrCode },
      ];
    }
    const meta = ROUTE_META[path];
    if (meta) {
      if (path === '/app') {
        return [{ label: 'BhuSetu' }, { label: 'Dashboard' }];
      }
      return [{ label: meta.group, to: '/app' }, { label: meta.label }];
    }
    return [{ label: 'BhuSetu', to: '/app' }];
  }, [location.pathname, projects]);

  // Command palette search results
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        quickLinks: navItems.filter((item) => item.roles.includes(displayRole)).slice(0, 6),
        parcels: [],
        projects: [],
        grievances: [],
        docs: [],
      };
    }
    return {
      quickLinks: navItems
        .filter((item) => item.roles.includes(displayRole) && item.label.toLowerCase().includes(q))
        .slice(0, 3),
      parcels: parcels
        .filter(
          (p) =>
            p.parcelCode.toLowerCase().includes(q) ||
            p.ownerName.toLowerCase().includes(q) ||
            p.village.toLowerCase().includes(q) ||
            p.khasraNo.toLowerCase().includes(q) ||
            p.district.toLowerCase().includes(q)
        )
        .slice(0, 4),
      projects: projects
        .filter((pr) => pr.title.toLowerCase().includes(q) || pr.code.toLowerCase().includes(q))
        .slice(0, 3),
      grievances: grievances
        .filter(
          (g) =>
            g.ticketNo.toLowerCase().includes(q) ||
            g.subject.toLowerCase().includes(q) ||
            g.claimantName.toLowerCase().includes(q)
        )
        .slice(0, 2),
      docs: documents
        .filter((d) => d.title.toLowerCase().includes(q) || d.parcelCode.toLowerCase().includes(q))
        .slice(0, 2),
    };
  }, [searchQuery, navItems, displayRole, parcels, projects, grievances, documents]);

  const hasSearchResults =
    searchResults.quickLinks.length > 0 ||
    searchResults.parcels.length > 0 ||
    searchResults.projects.length > 0 ||
    searchResults.grievances.length > 0 ||
    searchResults.docs.length > 0;

  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

  const jumpTo = (to: string) => {
    navigate(to);
    setCommandOpen(false);
    setSearchQuery('');
  };

  const renderSidebarContent = (isCompact: boolean, isMobile = false) => (
    <div className="h-full flex flex-col bg-white">
      {/* Brand Row */}
      <div
        className={`h-[52px] flex items-center border-b border-[#0B1524]/8 shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-3.5'
        }`}
      >
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          title="BhuSetu Home"
          className="focus:outline-none"
        >
          <BrandMark compact iconOnly={isCompact} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="p-1.5 text-[#64748B] hover:text-[#0B1524] hover:bg-[#F3F3F0] rounded-[4px]"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          !isCompact && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="p-1 text-[#94A3B8] hover:text-[#0B1524] hover:bg-[#F3F3F0] rounded-[4px] transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Collapsible Navigation Groups */}
      <nav
        className={`flex-1 overflow-y-auto py-3 space-y-4 ${isCompact ? 'px-1.5' : 'px-2.5'}`}
        aria-label="Workspace navigation"
      >
        {visibleGroups.map(({ group, items }, gIdx) => {
          const isOpen = isCompact || !closedGroups[group];
          return (
            <div key={group}>
              {!isCompact ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between px-2 mb-1 text-[11px] font-medium text-[#7A8594] hover:text-[#0B1524] transition-colors"
                >
                  <span>{group}</span>
                  {isOpen ? (
                    <ChevronDown className="w-3 h-3 text-[#9AA5B4]" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-[#9AA5B4]" />
                  )}
                </button>
              ) : (
                gIdx > 0 && (
                  <div className="mx-2 mb-2.5 border-t border-[#0B1524]/8" aria-hidden="true" />
                )
              )}

              {isOpen && (
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === '/app'}
                        title={isCompact ? item.label : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `relative group flex items-center rounded-[4px] text-[13px] transition-colors ${
                            isCompact ? 'justify-center h-9 w-9 mx-auto' : 'justify-between gap-2 h-8 px-2'
                          } ${
                            isActive
                              ? 'bg-[#F1F1ED] text-[#0B1524] font-semibold'
                              : 'text-[#526071] font-medium hover:text-[#0B1524] hover:bg-[#F7F7F4]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Icon
                                className={`w-[15px] h-[15px] shrink-0 transition-colors ${
                                  isActive
                                    ? 'text-[#0F6B5C]'
                                    : 'text-[#7A8594] group-hover:text-[#0B1524]'
                                }`}
                              />
                              {!isCompact && <span className="truncate">{item.label}</span>}
                            </span>
                            {!isCompact && item.count !== undefined && (
                              <span
                                className={`font-mono-num text-[11px] shrink-0 ${
                                  isActive ? 'text-[#0B1524]' : 'text-[#7A8594]'
                                }`}
                              >
                                {item.count}
                              </span>
                            )}
                            {isCompact && item.count !== undefined && (
                              <span
                                aria-hidden="true"
                                className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-[1px] bg-[#0F6B5C]"
                              />
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Expand Toggle (when collapsed) */}
      {isCompact && !isMobile && (
        <div className="px-2 py-2.5 border-t border-[#0B1524]/8 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="p-1.5 text-[#64748B] hover:text-[#0B1524] hover:bg-[#F3F3F0] rounded-[4px] transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quiet Jurisdiction Footer */}
      {!isCompact && (
        <div className="px-3.5 py-2.5 border-t border-[#0B1524]/8 shrink-0">
          <p className="text-[11.5px] font-medium text-[#0B1524] truncate">{displayJurisdiction}</p>
          <p className="text-[11px] text-[#7A8594] mt-0.5 truncate">
            {user?.authMode === 'demo' ? 'Demo environment' : 'Active session'}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#0B1524] flex">
      {/* Compact Collapsible Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 58 : 232 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="hidden lg:block shrink-0 border-r border-[#0B1524]/8 sticky top-0 h-screen z-30 bg-white overflow-hidden"
      >
        {renderSidebarContent(collapsed, false)}
      </motion.aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-[#0B1524]/35"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[248px] max-w-[82vw] h-full border-r border-[#0B1524]/10 shadow-lg"
            >
              {renderSidebarContent(false, true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Single-Row 52px Top Bar with Breadcrumbs */}
        <header className="sticky top-0 z-20 h-[52px] bg-white border-b border-[#0B1524]/8 px-4 sm:px-6 lg:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1.5 text-[#0B1524] hover:bg-[#F3F3F0] rounded-[4px]"
            >
              <Menu className="w-4.5 h-4.5" />
            </button>
            <Breadcrumbs items={breadcrumbs} className="truncate" />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Command Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search workspace"
              className="h-8 px-2.5 rounded-[4px] bg-[#F6F6F4] border border-[#0B1524]/9 hover:border-[#0B1524]/18 text-[12px] text-[#64748B] hover:text-[#0B1524] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 text-[#7A8594]" />
              <span className="hidden sm:inline">Search…</span>
              <kbd className="hidden md:inline-flex items-center px-1 py-0.5 text-[10px] font-mono-num text-[#7A8594] bg-white border border-[#0B1524]/10 rounded-[3px] leading-none">
                ⌘K
              </kbd>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifMenuOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-label={`Notifications (${unreadNotifications.length} unread)`}
                className={`relative h-8 w-8 inline-flex items-center justify-center rounded-[4px] border transition-colors ${
                  notifMenuOpen
                    ? 'bg-[#F3F3F0] border-[#0B1524]/18 text-[#0B1524]'
                    : 'bg-white border-[#0B1524]/9 text-[#526071] hover:text-[#0B1524] hover:border-[#0B1524]/18'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-[3px] bg-[#0F6B5C] text-white text-[9.5px] font-semibold flex items-center justify-center font-mono-num">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setNotifMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 2 }}
                      transition={{ duration: 0.12 }}
                      className="absolute right-0 mt-1.5 w-[320px] max-w-[calc(100vw-2rem)] bg-white border border-[#0B1524]/12 rounded-[6px] shadow-[0_14px_32px_-12px_rgba(11,21,36,0.18)] z-40 overflow-hidden"
                    >
                      <div className="px-3.5 py-2.5 border-b border-[#0B1524]/8 flex items-center justify-between bg-[#FBFBFA]">
                        <span className="text-[12.5px] font-semibold text-[#0B1524]">
                          Notifications
                        </span>
                        {unreadNotifications.length > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F6B5C] hover:text-[#0B5448]"
                          >
                            <CheckCheck className="w-3 h-3" />
                            Mark read
                          </button>
                        )}
                      </div>
                      <div className="divide-y divide-[#0B1524]/6 max-h-[280px] overflow-y-auto">
                        {roleNotifications.length === 0 ? (
                          <p className="py-7 text-center text-[12px] text-[#64748B]">
                            No notices for this role.
                          </p>
                        ) : (
                          roleNotifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => markNotificationRead(n.id)}
                              className={`w-full text-left px-3.5 py-2.5 transition-colors ${
                                n.read ? 'bg-white hover:bg-[#F8F8F6]' : 'bg-[#F4F9F7] hover:bg-[#EAF4F0]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-medium text-[#0F6B5C]">{n.category}</span>
                                <span className="font-mono-num text-[#7A8594]">{n.date}</span>
                              </div>
                              <p
                                className={`text-[12px] mt-0.5 leading-snug ${
                                  n.read ? 'text-[#526071] font-normal' : 'text-[#0B1524] font-semibold'
                                }`}
                              >
                                {n.title}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                      <div className="px-3.5 py-2 border-t border-[#0B1524]/8 bg-[#FBFBFA] text-center">
                        <Link
                          to="/app/notifications"
                          onClick={() => setNotifMenuOpen(false)}
                          className="text-[11.5px] font-medium text-[#0F6B5C] hover:text-[#0B5448]"
                        >
                          View all notifications
                        </Link>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Profile & Portal Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifMenuOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                className={`h-8 pl-1.5 pr-2 inline-flex items-center gap-1.5 rounded-[4px] border transition-colors whitespace-nowrap shrink-0 ${
                  profileMenuOpen
                    ? 'bg-[#F3F3F0] border-[#0B1524]/18'
                    : 'bg-white border-[#0B1524]/9 hover:border-[#0B1524]/18'
                }`}
              >
                <span className="w-5 h-5 rounded-[3px] bg-[#0B1524] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="hidden sm:inline text-[12px] font-medium text-[#0B1524] max-w-[116px] truncate">
                  {displayShortRole}
                </span>
                <ChevronDown className="w-3 h-3 text-[#7A8594] shrink-0" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setProfileMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 2 }}
                      transition={{ duration: 0.12 }}
                      className="absolute right-0 mt-1.5 w-68 bg-white border border-[#0B1524]/12 rounded-[6px] shadow-[0_14px_32px_-12px_rgba(11,21,36,0.18)] z-40 overflow-hidden"
                    >
                      <div className="px-3.5 py-3 border-b border-[#0B1524]/8 bg-[#FBFBFA]">
                        <p className="text-[13px] font-semibold text-[#0B1524] truncate">
                          {displayName}
                        </p>
                        <p className="text-[11.5px] text-[#5B6675] truncate">{displayDesignation}</p>
                        <p className="font-mono-num text-[10.5px] text-[#7A8594] truncate mt-0.5">
                          {displayEmail}
                        </p>
                      </div>

                      <div className="p-1 border-b border-[#0B1524]/8">
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#7A8594]">
                          Switch portal
                        </p>
                        {AUTH_PORTALS.map((portal) => {
                          const active = portal.role === displayRole;
                          return (
                            <button
                              key={portal.slug}
                              type="button"
                              onClick={async () => {
                                setProfileMenuOpen(false);
                                if (active) return;
                                await logout();
                                navigate(`/login/${portal.slug}`, { replace: true });
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-[4px] flex items-center justify-between gap-2 transition-colors ${
                                active ? 'bg-[#F2F2EE]' : 'hover:bg-[#F7F7F4]'
                              }`}
                            >
                              <span className="text-[12px] font-medium text-[#0B1524] truncate">
                                {portal.title}
                              </span>
                              {active && <Check className="w-3.5 h-3.5 text-[#0F6B5C] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      <div className="p-1 space-y-0.5">
                        <Link
                          to="/app/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] text-[12px] font-medium text-[#334155] hover:bg-[#F7F7F4] hover:text-[#0B1524]"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#7A8594]" />
                          Profile & Session
                        </Link>
                        <Link
                          to="/app/settings"
                          onClick={() => setProfileMenuOpen(false)}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] text-[12px] font-medium text-[#334155] hover:bg-[#F7F7F4] hover:text-[#0B1524]"
                        >
                          <Settings className="w-3.5 h-3.5 text-[#7A8594]" />
                          Settings
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            setProfileMenuOpen(false);
                            await logout();
                            navigate('/login', { replace: true });
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[4px] text-[12px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 px-4 sm:px-6 lg:px-7 py-5 lg:py-6 max-w-[1440px] w-full mx-auto">
          <ErrorBoundary>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet />
            </motion.div>
          </ErrorBoundary>
        </main>
      </div>

      {/* Sleek Command Palette Modal (⌘K) */}
      <AnimatePresence>
        {commandOpen && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              onClick={() => setCommandOpen(false)}
              className="absolute inset-0 bg-[#0B1524]/35"
            />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.99 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="Workspace search"
              className="relative z-10 w-full max-w-lg bg-white border border-[#0B1524]/12 rounded-[6px] shadow-[0_20px_50px_-16px_rgba(11,21,36,0.28)] overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-3.5 h-11 border-b border-[#0B1524]/8">
                <Search className="w-4 h-4 text-[#7A8594] shrink-0" />
                <input
                  ref={commandInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to page, parcel, Khasra, owner, or project…"
                  className="flex-1 text-[13px] bg-transparent text-[#0B1524] placeholder:text-[#8A94A3] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCommandOpen(false)}
                  className="px-1.5 py-0.5 text-[10.5px] font-mono-num text-[#64748B] bg-[#F3F3F0] rounded-[3px] hover:text-[#0B1524]"
                >
                  Esc
                </button>
              </div>

              <div className="max-h-[340px] overflow-y-auto divide-y divide-[#0B1524]/6">
                {!hasSearchResults ? (
                  <div className="px-4 py-8 text-center text-[12.5px] text-[#64748B]">
                    No matches for “{searchQuery}”.
                  </div>
                ) : (
                  <>
                    {searchResults.quickLinks.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#7A8594]">
                          {searchQuery.trim() ? 'Pages' : 'Quick navigation'}
                        </p>
                        {searchResults.quickLinks.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.to}
                              type="button"
                              onClick={() => jumpTo(item.to)}
                              className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] flex items-center justify-between gap-3 transition-colors"
                            >
                              <span className="flex items-center gap-2.5 text-[12.5px] font-medium text-[#0B1524]">
                                <Icon className="w-3.5 h-3.5 text-[#7A8594]" />
                                {item.label}
                              </span>
                              <span className="text-[11px] text-[#94A3B8]">{item.group}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {searchResults.parcels.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#7A8594]">
                          Land parcels
                        </p>
                        {searchResults.parcels.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => jumpTo(`/app/map?parcel=${p.id}`)}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] truncate">
                                {p.ownerName}{' '}
                                <span className="font-mono-num text-[#64748B]">· {p.parcelCode}</span>
                              </p>
                              <p className="text-[11px] text-[#64748B] truncate">
                                Khasra {p.khasraNo} · {p.village}, {p.district}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#0F6B5C] shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.projects.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#7A8594]">
                          Projects
                        </p>
                        {searchResults.projects.map((pr) => (
                          <button
                            key={pr.id}
                            type="button"
                            onClick={() => jumpTo(`/app/projects/${pr.id}`)}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] truncate">
                                {pr.title}
                              </p>
                              <p className="font-mono-num text-[11px] text-[#64748B]">
                                {pr.code} · {pr.districts.join(', ')}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8594] shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}

                    {(searchResults.grievances.length > 0 || searchResults.docs.length > 0) && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#7A8594]">
                          Tickets & documents
                        </p>
                        {searchResults.grievances.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => jumpTo('/app/grievances')}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] truncate">
                                {g.subject}
                              </p>
                              <p className="font-mono-num text-[11px] text-[#64748B]">
                                {g.ticketNo} · {g.status}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8594] shrink-0" />
                          </button>
                        ))}
                        {searchResults.docs.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => jumpTo('/app/documents')}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] truncate">
                                {d.title}
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                {d.category} · {d.parcelCode}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8594] shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
