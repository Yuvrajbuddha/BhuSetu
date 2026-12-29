import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  FileSpreadsheet,
  Map as MapIcon,
  FolderKanban,
  GitBranch,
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
  History,
  Sparkles,
} from 'lucide-react';
import { BrandMark, BreadcrumbItem, Breadcrumbs } from '../shared/Primitives';
import { ErrorBoundary } from '../shared/ErrorBoundary';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AUTH_PORTALS, PORTAL_BY_ROLE, useAuth } from '../../context/AuthContext';
import { ThemeToggle } from '../../context/ThemeContext';
import { UserRole } from '../../types/bhusetu';

type NavGroupId =
  | 'OVERVIEW'
  | 'LAND MANAGEMENT'
  | 'ACQUISITION'
  | 'OPERATIONS'
  | 'INSIGHTS'
  | 'SYSTEM';

interface NavEntry {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles: UserRole[];
  count?: number;
  group: NavGroupId;
}

interface FloatingTooltipState {
  label: string;
  count?: number;
  top: number;
  left: number;
}

const COLLAPSE_KEY = 'bhusetu_sidebar_collapsed';
const GROUPS_KEY = 'bhusetu_sidebar_groups_v2';

const GROUP_ORDER: NavGroupId[] = [
  'OVERVIEW',
  'LAND MANAGEMENT',
  'ACQUISITION',
  'OPERATIONS',
  'INSIGHTS',
  'SYSTEM',
];

const ROUTE_META: Record<string, { group: string; label: string }> = {
  '/app': { group: 'Overview', label: 'Dashboard' },
  '/app/records': { group: 'Land Management', label: 'Land Records' },
  '/app/map': { group: 'Land Management', label: 'GIS Land Map' },
  '/app/verification': { group: 'Land Management', label: 'Ownership Verification' },
  '/app/projects': { group: 'Acquisition', label: 'Acquisition Projects' },
  '/app/workflow': { group: 'Acquisition', label: 'Workflow Tracking' },
  '/app/compensation': { group: 'Acquisition', label: 'Compensation' },
  '/app/documents': { group: 'Operations', label: 'Document Management' },
  '/app/notifications': { group: 'Operations', label: 'Notifications' },
  '/app/grievances': { group: 'Operations', label: 'Grievances' },
  '/app/reports': { group: 'Insights', label: 'Reports & Analytics' },
  '/app/intelligence': { group: 'Insights', label: 'BhuSetu Intelligence' },
  '/app/audit': { group: 'Insights', label: 'Audit Trail' },
  '/app/users': { group: 'System', label: 'User Management' },
  '/app/settings': { group: 'System', label: 'Settings' },
  '/app/profile': { group: 'Account', label: 'Profile & Session' },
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
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tooltip, setTooltip] = useState<FloatingTooltipState | null>(null);
  const commandInputRef = useRef<HTMLInputElement | null>(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage error
    }
    setTooltip(null);
  }, [collapsed]);

  useEffect(() => {
    try {
      localStorage.setItem(GROUPS_KEY, JSON.stringify(closedGroups));
    } catch {
      // ignore storage error
    }
  }, [closedGroups]);

  // Global Cmd/Ctrl + K command palette shortcut + Escape handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        setNotifMenuOpen(false);
        setPortalMenuOpen(false);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setNotifMenuOpen(false);
        setPortalMenuOpen(false);
        setMobileOpen(false);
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

  // Hide tooltip on scroll or route change
  useEffect(() => {
    setTooltip(null);
  }, [location.pathname]);

  const showCollapsedTooltip = useCallback(
    (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>, label: string, count?: number) => {
      const rect = e.currentTarget.getBoundingClientRect();
      setTooltip({
        label,
        count,
        top: rect.top + rect.height / 2,
        left: rect.right + 10,
      });
    },
    []
  );

  const hideTooltip = useCallback(() => {
    setTooltip(null);
  }, []);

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
      // OVERVIEW
      {
        label: 'Dashboard',
        to: '/app',
        icon: LayoutDashboard,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'OVERVIEW',
      },
      // LAND MANAGEMENT
      {
        label: displayRole === 'citizen' ? 'My Land Records' : 'Land Records',
        to: '/app/records',
        icon: FileSpreadsheet,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'LAND MANAGEMENT',
      },
      {
        label: 'GIS Land Map',
        to: '/app/map',
        icon: MapIcon,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'LAND MANAGEMENT',
      },
      {
        label: 'Ownership Verification',
        to: '/app/verification',
        icon: ShieldCheck,
        roles: ['admin', 'state_admin', 'officer'],
        count: pendingVerCount || undefined,
        group: 'LAND MANAGEMENT',
      },
      // ACQUISITION
      {
        label: 'Acquisition Projects',
        to: '/app/projects',
        icon: FolderKanban,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'ACQUISITION',
      },
      {
        label: 'Workflow Tracking',
        to: '/app/workflow',
        icon: GitBranch,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'ACQUISITION',
      },
      {
        label: 'Compensation',
        to: '/app/compensation',
        icon: IndianRupee,
        roles: ['admin', 'state_admin', 'officer', 'citizen'],
        group: 'ACQUISITION',
      },
      // OPERATIONS
      {
        label: 'Document Management',
        to: '/app/documents',
        icon: FileText,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'OPERATIONS',
      },
      {
        label: 'Notifications',
        to: '/app/notifications',
        icon: Bell,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        count: unreadNotifications.length || undefined,
        group: 'OPERATIONS',
      },
      {
        label: 'Grievances',
        to: '/app/grievances',
        icon: MessageSquareWarning,
        roles: ['admin', 'state_admin', 'officer', 'citizen'],
        count: openGrievanceCount || undefined,
        group: 'OPERATIONS',
      },
      // INSIGHTS
      {
        label: 'Reports & Analytics',
        to: '/app/reports',
        icon: BarChart3,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'INSIGHTS',
      },
      {
        label: 'BhuSetu Intelligence',
        to: '/app/intelligence',
        icon: Sparkles,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'INSIGHTS',
      },
      {
        label: 'Audit Trail',
        to: '/app/audit',
        icon: History,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'INSIGHTS',
      },
      // SYSTEM
      {
        label: 'User Management',
        to: '/app/users',
        icon: Users,
        roles: ['admin'],
        group: 'SYSTEM',
      },
      {
        label: 'Settings',
        to: '/app/settings',
        icon: Settings,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'SYSTEM',
      },
    ],
    [displayRole, unreadNotifications.length, openGrievanceCount, pendingVerCount]
  );

  const visibleGroups = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: navItems.filter((item) => item.group === group && item.roles.includes(displayRole)),
      })).filter((g) => g.items.length > 0),
    [navItems, displayRole]
  );

  // Keep the group containing the active route expanded automatically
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
        { label: 'Acquisition', to: '/app/projects' },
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
        .slice(0, 4),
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

  const handleLogout = async () => {
    setMobileOpen(false);
    setPortalMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const isProfileActive = location.pathname === '/app/profile';

  const renderSidebarContent = (isCompact: boolean, isMobile = false) => (
    <div className="h-full flex flex-col bg-white dark:bg-[#111A26] select-none">
      {/* Top Logo & Collapse Control */}
      <div
        className={`h-[50px] flex items-center border-b border-[#0B1524]/8 dark:border-slate-200/9 shrink-0 ${
          isCompact ? 'justify-center px-1.5' : 'justify-between px-3'
        }`}
      >
        <Link
          to="/app"
          onClick={() => setMobileOpen(false)}
          onMouseEnter={isCompact ? (e) => showCollapsedTooltip(e, 'BhuSetu Home') : undefined}
          onMouseLeave={isCompact ? hideTooltip : undefined}
          aria-label="BhuSetu Dashboard"
          className="focus:outline-none focus-visible:ring-1 focus-visible:ring-[#0F6B5C] rounded-[4px]"
        >
          <BrandMark compact iconOnly={isCompact} />
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] rounded-[4px] transition-colors"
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
              className="p-1 text-[#94A3B8] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] rounded-[4px] transition-colors"
            >
              <PanelLeftClose className="w-[15px] h-[15px]" />
            </button>
          )
        )}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav
        onScroll={hideTooltip}
        className={`flex-1 overflow-y-auto py-2.5 ${
          isCompact ? 'px-1.5 space-y-2' : 'px-2 space-y-3'
        }`}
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
                  className="w-full flex items-center justify-between px-2 mb-0.5 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#8590A0] dark:text-[#768396] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] transition-colors"
                >
                  <span>{group}</span>
                  {isOpen ? (
                    <ChevronDown className="w-2.5 h-2.5 text-[#A3ADBA]" />
                  ) : (
                    <ChevronRight className="w-2.5 h-2.5 text-[#A3ADBA]" />
                  )}
                </button>
              ) : (
                gIdx > 0 && (
                  <div className="mx-2 mb-2 border-t border-[#0B1524]/8 dark:border-slate-200/9" aria-hidden="true" />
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
                        onClick={() => setMobileOpen(false)}
                        onMouseEnter={
                          isCompact
                            ? (e) => showCollapsedTooltip(e, item.label, item.count)
                            : undefined
                        }
                        onMouseLeave={isCompact ? hideTooltip : undefined}
                        onFocus={
                          isCompact
                            ? (e) => showCollapsedTooltip(e, item.label, item.count)
                            : undefined
                        }
                        onBlur={isCompact ? hideTooltip : undefined}
                        aria-label={isCompact ? item.label : undefined}
                        className={({ isActive }) =>
                          `relative group flex items-center rounded-[4px] text-[12.5px] transition-colors duration-150 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#0F6B5C] ${
                            isCompact
                              ? 'justify-center h-8 w-8 mx-auto'
                              : 'justify-between gap-2 h-[30px] pl-2.5 pr-2'
                          } ${
                            isActive
                              ? 'bg-[#EFF4F2] text-[#0B1524] dark:text-[#EDF1F5] font-semibold'
                              : 'text-[#526071] dark:text-[#97A3B4] font-medium hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#0F6B5C]"
                              />
                            )}
                            <span className="flex items-center gap-2 min-w-0">
                              <Icon
                                className={`w-[15px] h-[15px] stroke-[1.75] shrink-0 transition-colors duration-150 ${
                                  isActive
                                    ? 'text-[#0F6B5C] dark:text-[#4CC4AE]'
                                    : 'text-[#7A8594] dark:text-[#7D8A9E] group-hover:text-[#0B1524] dark:hover:text-[#EDF1F5]'
                                }`}
                              />
                              {!isCompact && <span className="truncate">{item.label}</span>}
                            </span>
                            {!isCompact && item.count !== undefined && (
                              <span
                                className={`font-mono-num text-[10.5px] tabular-nums shrink-0 ${
                                  isActive ? 'text-[#0B5448] dark:text-[#5CD0BA] font-semibold' : 'text-[#8590A0] dark:text-[#768396]'
                                }`}
                              >
                                {item.count}
                              </span>
                            )}
                            {isCompact && item.count !== undefined && (
                              <span
                                aria-hidden="true"
                                className="absolute top-1 right-1 w-1.5 h-1.5 rounded-[1px] bg-[#0F6B5C]"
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

      {/* Collapsed Expand Button */}
      {isCompact && !isMobile && (
        <div className="px-1.5 py-2 border-t border-[#0B1524]/8 dark:border-slate-200/9 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            onMouseEnter={(e) => showCollapsedTooltip(e, 'Expand sidebar')}
            onMouseLeave={hideTooltip}
            onFocus={(e) => showCollapsedTooltip(e, 'Expand sidebar')}
            onBlur={hideTooltip}
            aria-label="Expand sidebar"
            className="h-8 w-8 inline-flex items-center justify-center text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] rounded-[4px] transition-colors"
          >
            <PanelLeftOpen className="w-[15px] h-[15px] stroke-[1.75]" />
          </button>
        </div>
      )}

      {/* Bottom Profile & Logout Dock */}
      <div className="border-t border-[#0B1524]/8 dark:border-slate-200/9 shrink-0 p-2">
        {isCompact ? (
          <div className="flex flex-col items-center gap-1">
            <Link
              to="/app/profile"
              onMouseEnter={(e) =>
                showCollapsedTooltip(e, `${displayName} · Profile`)
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showCollapsedTooltip(e, `${displayName} · Profile`)
              }
              onBlur={hideTooltip}
              aria-label="Profile & Session"
              className={`w-8 h-8 rounded-[4px] inline-flex items-center justify-center text-[10.5px] font-semibold transition-colors ${
                isProfileActive
                  ? 'bg-[#0F6B5C] text-white'
                  : 'bg-[#0B1524] dark:bg-[#2EA68F] text-white dark:text-[#071815] hover:bg-[#1A2940]'
              }`}
            >
              {initials}
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              onMouseEnter={(e) => showCollapsedTooltip(e, 'Sign out')}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showCollapsedTooltip(e, 'Sign out')}
              onBlur={hideTooltip}
              aria-label="Sign out"
              className="w-8 h-8 rounded-[4px] inline-flex items-center justify-center text-[#64748B] dark:text-[#8C99AB] hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A161A] transition-colors"
            >
              <LogOut className="w-[15px] h-[15px] stroke-[1.75]" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-1.5">
            <Link
              to="/app/profile"
              onClick={() => setMobileOpen(false)}
              className={`flex-1 min-w-0 flex items-center gap-2 px-1.5 py-1.5 rounded-[4px] transition-colors ${
                isProfileActive
                  ? 'bg-[#EFF4F2] text-[#0B1524] dark:text-[#EDF1F5]'
                  : 'hover:bg-[#F4F4F1] dark:hover:bg-[#1B293B] text-[#0B1524] dark:text-[#EDF1F5]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-[4px] text-white text-[10.5px] font-semibold flex items-center justify-center shrink-0 ${
                  isProfileActive ? 'bg-[#0F6B5C]' : 'bg-[#0B1524]'
                }`}
              >
                {initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate leading-tight">
                  {displayName}
                </span>
                <span className="block text-[10.5px] text-[#64748B] dark:text-[#8C99AB] truncate leading-tight mt-0.5">
                  {displayShortRole}
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="h-7 w-7 inline-flex items-center justify-center rounded-[4px] text-[#64748B] dark:text-[#8C99AB] hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2A161A] transition-colors shrink-0"
            >
              <LogOut className="w-[15px] h-[15px] stroke-[1.75]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F8F6] dark:bg-[#0C1219] text-[#0B1524] dark:text-[#EDF1F5] flex">
      {/* Compact Collapsible Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 56 : 218 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="hidden lg:block shrink-0 border-r border-[#0B1524]/8 dark:border-slate-200/9 sticky top-0 h-screen z-30 bg-white dark:bg-[#111A26] overflow-hidden"
      >
        {renderSidebarContent(collapsed, false)}
      </motion.aside>

      {/* Mobile & Tablet Slide-Over Drawer */}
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
              className="relative z-10 w-[236px] max-w-[82vw] h-full border-r border-[#0B1524]/9 dark:border-slate-200/10 shadow-[0_10px_28px_-12px_rgba(11,21,36,0.16)]"
            >
              {renderSidebarContent(false, true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Fixed Tooltip for Collapsed Sidebar (never clipped by overflow-hidden) */}
      <AnimatePresence>
        {collapsed && tooltip && (
          <motion.div
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -2 }}
            transition={{ duration: 0.1 }}
            style={{ top: tooltip.top, left: tooltip.left }}
            className="hidden lg:flex items-center gap-2 fixed -translate-y-1/2 z-[100] pointer-events-none px-2.5 py-1.5 rounded-[4px] bg-[#0B1524] dark:bg-[#1B2B3F] border dark:border-slate-200/15 text-white text-[11.5px] font-medium whitespace-nowrap shadow-[0_6px_18px_-4px_rgba(11,21,36,0.35)]"
            role="tooltip"
          >
            <span>{tooltip.label}</span>
            {tooltip.count !== undefined && (
              <span className="font-mono-num text-[10px] text-[#7FE0CE] font-semibold">
                {tooltip.count}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Minimal 50px Top Bar */}
        <header className="sticky top-0 z-20 h-[50px] bg-white dark:bg-[#111A26] border-b border-[#0B1524]/8 dark:border-slate-200/9 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 -ml-1.5 text-[#0B1524] dark:text-[#EDF1F5] hover:bg-[#F3F3F0] dark:hover:bg-[#1B293B] rounded-[4px] transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Breadcrumbs items={breadcrumbs} className="truncate" />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Command Search Trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search workspace"
              className="h-8 px-2.5 rounded-[4px] bg-[#F6F6F4] dark:bg-[#162231] border border-[#0B1524]/9 dark:border-slate-200/10 hover:border-[#0B1524]/18 dark:hover:border-slate-200/24 text-[12px] text-[#64748B] dark:text-[#8C99AB] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E]" />
              <span className="hidden sm:inline">Search…</span>
              <kbd className="hidden md:inline-flex items-center px-1 py-0.5 text-[10px] font-mono-num text-[#7A8594] dark:text-[#7D8A9E] bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[3px] leading-none">
                ⌘K
              </kbd>
            </button>

            {/* Light / Dark Theme Toggle */}
            <ThemeToggle />

            {/* Quick Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifMenuOpen((v) => !v);
                  setPortalMenuOpen(false);
                }}
                aria-label={`Notifications (${unreadNotifications.length} unread)`}
                className={`relative h-8 w-8 inline-flex items-center justify-center rounded-[4px] border transition-colors ${
                  notifMenuOpen
                    ? 'bg-[#F3F3F0] dark:bg-[#182536] border-[#0B1524]/18 dark:border-slate-200/20 text-[#0B1524] dark:text-[#EDF1F5]'
                    : 'bg-white dark:bg-[#111A26] border-[#0B1524]/9 dark:border-slate-200/10 text-[#526071] dark:text-[#97A3B4] hover:text-[#0B1524] dark:hover:text-[#EDF1F5] hover:border-[#0B1524]/18 dark:hover:border-slate-200/24'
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
                      className="absolute right-0 mt-1.5 w-[312px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] shadow-[0_14px_32px_-12px_rgba(11,21,36,0.18)] z-40 overflow-hidden"
                    >
                      <div className="px-3.5 py-2.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 flex items-center justify-between bg-[#FBFBFA] dark:bg-[#141F2E]">
                        <span className="text-[12px] font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                          Recent Notices
                        </span>
                        {unreadNotifications.length > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
                          >
                            <CheckCheck className="w-3 h-3" />
                            Mark read
                          </button>
                        )}
                      </div>
                      <div className="divide-y divide-[#0B1524]/6 dark:divide-slate-200/8 max-h-[260px] overflow-y-auto">
                        {roleNotifications.length === 0 ? (
                          <p className="py-7 text-center text-[12px] text-[#64748B] dark:text-[#8C99AB]">
                            No notices for this role.
                          </p>
                        ) : (
                          roleNotifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => markNotificationRead(n.id)}
                              className={`w-full text-left px-3.5 py-2.5 transition-colors ${
                                n.read ? 'bg-white dark:bg-[#111A26] hover:bg-[#F8F8F6] dark:hover:bg-[#162231]' : 'bg-[#F4F9F7] hover:bg-[#EAF4F0]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-medium text-[#0F6B5C] dark:text-[#4CC4AE]">{n.category}</span>
                                <span className="font-mono-num text-[#7A8594] dark:text-[#7D8A9E]">{n.date}</span>
                              </div>
                              <p
                                className={`text-[12px] mt-0.5 leading-snug ${
                                  n.read ? 'text-[#526071] dark:text-[#97A3B4] font-normal' : 'text-[#0B1524] dark:text-[#EDF1F5] font-semibold'
                                }`}
                              >
                                {n.title}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                      <div className="px-3.5 py-2 border-t border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E] text-center">
                        <Link
                          to="/app/notifications"
                          onClick={() => setNotifMenuOpen(false)}
                          className="text-[11.5px] font-medium text-[#0F6B5C] dark:text-[#4CC4AE] hover:text-[#0B5448] dark:hover:text-[#7DD3C4]"
                        >
                          Open notification center
                        </Link>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Compact Role / Portal Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setPortalMenuOpen((v) => !v);
                  setNotifMenuOpen(false);
                }}
                aria-expanded={portalMenuOpen}
                className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-[4px] border text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  portalMenuOpen
                    ? 'bg-[#F3F3F0] dark:bg-[#182536] border-[#0B1524]/18 dark:border-slate-200/20 text-[#0B1524] dark:text-[#EDF1F5]'
                    : 'bg-white dark:bg-[#111A26] border-[#0B1524]/9 dark:border-slate-200/10 text-[#0B1524] dark:text-[#EDF1F5] hover:border-[#0B1524]/18 dark:hover:border-slate-200/24'
                }`}
              >
                <span className="max-w-[120px] truncate">{displayShortRole}</span>
                <ChevronDown className="w-3 h-3 text-[#7A8594] dark:text-[#7D8A9E] shrink-0" />
              </button>

              <AnimatePresence>
                {portalMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setPortalMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 2 }}
                      transition={{ duration: 0.12 }}
                      className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] shadow-[0_14px_32px_-12px_rgba(11,21,36,0.18)] z-40 overflow-hidden"
                    >
                      <div className="px-3.5 py-2.5 border-b border-[#0B1524]/8 dark:border-slate-200/9 bg-[#FBFBFA] dark:bg-[#141F2E]">
                        <p className="text-[12px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] truncate">
                          {displayName}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] truncate">{displayDesignation}</p>
                        <p className="font-mono-num text-[10.5px] text-[#8590A0] dark:text-[#768396] truncate mt-0.5">
                          {displayEmail}
                        </p>
                      </div>

                      <div className="p-1">
                        <p className="px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] uppercase text-[#8590A0] dark:text-[#768396]">
                          Switch Portal
                        </p>
                        {AUTH_PORTALS.map((portal) => {
                          const active = portal.role === displayRole;
                          return (
                            <button
                              key={portal.slug}
                              type="button"
                              onClick={async () => {
                                setPortalMenuOpen(false);
                                if (active) return;
                                await logout();
                                navigate(`/login/${portal.slug}`, { replace: true });
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-[4px] flex items-center justify-between gap-2 transition-colors ${
                                active ? 'bg-[#EFF4F2]' : 'hover:bg-[#F7F7F4] dark:hover:bg-[#182536]'
                              }`}
                            >
                              <span className="text-[12px] font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">
                                {portal.title}
                              </span>
                              {active && <Check className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main
          className={
            location.pathname === '/app/map'
              ? 'flex-1 p-0 w-full flex flex-col min-h-0'
              : 'flex-1 px-4 sm:px-6 py-5 lg:py-6 max-w-[1440px] w-full mx-auto'
          }
        >
          <ErrorBoundary>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: location.pathname === '/app/map' ? 0 : 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={location.pathname === '/app/map' ? 'flex-1 flex flex-col min-h-0' : undefined}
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
              className="relative z-10 w-full max-w-lg bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 rounded-[6px] shadow-[0_20px_50px_-16px_rgba(11,21,36,0.28)] overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-3.5 h-11 border-b border-[#0B1524]/8 dark:border-slate-200/9">
                <Search className="w-4 h-4 text-[#7A8594] dark:text-[#7D8A9E] shrink-0" />
                <input
                  ref={commandInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to page, parcel, Khasra, owner, or project…"
                  className="flex-1 text-[13px] bg-transparent text-[#0B1524] dark:text-[#EDF1F5] placeholder:text-[#8A94A3] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCommandOpen(false)}
                  className="px-1.5 py-0.5 text-[10.5px] font-mono-num text-[#64748B] dark:text-[#8C99AB] bg-[#F3F3F0] dark:bg-[#182536] rounded-[3px] hover:text-[#0B1524] dark:hover:text-[#EDF1F5]"
                >
                  Esc
                </button>
              </div>

              <div className="max-h-[340px] overflow-y-auto divide-y divide-[#0B1524]/6 dark:divide-slate-200/8">
                {!hasSearchResults ? (
                  <div className="px-4 py-8 text-center text-[12.5px] text-[#64748B] dark:text-[#8C99AB]">
                    No matches for “{searchQuery}”.
                  </div>
                ) : (
                  <>
                    {searchResults.quickLinks.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] uppercase text-[#8590A0] dark:text-[#768396]">
                          {searchQuery.trim() ? 'Pages' : 'Quick navigation'}
                        </p>
                        {searchResults.quickLinks.map((item) => {
                          const Icon = item.icon;
                          return (
                            <button
                              key={item.to}
                              type="button"
                              onClick={() => jumpTo(item.to)}
                              className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] dark:hover:bg-[#182536] flex items-center justify-between gap-3 transition-colors"
                            >
                              <span className="flex items-center gap-2.5 text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5]">
                                <Icon className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E]" />
                                {item.label}
                              </span>
                              <span className="text-[10.5px] text-[#94A3B8]">{item.group}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {searchResults.parcels.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] uppercase text-[#8590A0] dark:text-[#768396]">
                          Land parcels
                        </p>
                        {searchResults.parcels.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => jumpTo(`/app/map?parcel=${p.id}`)}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] dark:hover:bg-[#182536] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">
                                {p.ownerName}{' '}
                                <span className="font-mono-num text-[#64748B] dark:text-[#8C99AB]">· {p.parcelCode}</span>
                              </p>
                              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB] truncate">
                                Khasra {p.khasraNo} · {p.village}, {p.district}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#0F6B5C] dark:text-[#4CC4AE] shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.projects.length > 0 && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] uppercase text-[#8590A0] dark:text-[#768396]">
                          Projects
                        </p>
                        {searchResults.projects.map((pr) => (
                          <button
                            key={pr.id}
                            type="button"
                            onClick={() => jumpTo(`/app/projects/${pr.id}`)}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] dark:hover:bg-[#182536] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">
                                {pr.title}
                              </p>
                              <p className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                                {pr.code} · {pr.districts.join(', ')}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}

                    {(searchResults.grievances.length > 0 || searchResults.docs.length > 0) && (
                      <div className="p-1.5">
                        <p className="px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.04em] uppercase text-[#8590A0] dark:text-[#768396]">
                          Tickets &amp; documents
                        </p>
                        {searchResults.grievances.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => jumpTo('/app/grievances')}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] dark:hover:bg-[#182536] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">
                                {g.subject}
                              </p>
                              <p className="font-mono-num text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                                {g.ticketNo} · {g.status}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] shrink-0" />
                          </button>
                        ))}
                        {searchResults.docs.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => jumpTo('/app/documents')}
                            className="w-full text-left px-2.5 py-2 rounded-[4px] hover:bg-[#F6F6F4] dark:hover:bg-[#182536] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-[12.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">
                                {d.title}
                              </p>
                              <p className="text-[11px] text-[#64748B] dark:text-[#8C99AB]">
                                {d.category} · {d.parcelCode}
                              </p>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 text-[#7A8594] dark:text-[#7D8A9E] shrink-0" />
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
