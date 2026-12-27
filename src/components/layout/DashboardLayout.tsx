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
import { BrandMark } from '../shared/Primitives';
import { ErrorBoundary } from '../shared/ErrorBoundary';
import { useBhuSetu } from '../../context/BhuSetuContext';
import { AUTH_PORTALS, PORTAL_BY_ROLE, useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types/bhusetu';

interface NavEntry {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
  group: 'Overview' | 'Land Operations' | 'Governance';
}

const COLLAPSE_KEY = 'bhusetu_sidebar_collapsed';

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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage failure
    }
  }, [collapsed]);

  // Keyboard shortcut Cmd/Ctrl + K for quick search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotifMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read && (n.targetRoles.includes(displayRole) || (displayRole === 'state_admin' && n.targetRoles.includes('admin')))),
    [notifications, displayRole]
  );
  const roleNotifications = useMemo(
    () => notifications.filter((n) => n.targetRoles.includes(displayRole) || (displayRole === 'state_admin' && n.targetRoles.includes('admin'))).slice(0, 5),
    [notifications, displayRole]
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
      {
        label: 'Dashboard',
        to: '/app',
        icon: LayoutDashboard,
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
        label: 'GIS Land Map',
        to: '/app/map',
        icon: MapIcon,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Overview',
      },
      {
        label: displayRole === 'citizen' ? 'My Land Records' : 'Land Records',
        to: '/app/records',
        icon: FileSpreadsheet,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Land Operations',
      },
      {
        label: 'Acquisition Projects',
        to: '/app/projects',
        icon: FolderKanban,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'Land Operations',
      },
      {
        label: 'Ownership Verification',
        to: '/app/verification',
        icon: ShieldCheck,
        roles: ['admin', 'state_admin', 'officer'],
        badge: pendingVerCount || undefined,
        group: 'Land Operations',
      },
      {
        label: 'Compensation',
        to: '/app/compensation',
        icon: IndianRupee,
        roles: ['admin', 'state_admin', 'officer', 'citizen'],
        group: 'Land Operations',
      },
      {
        label: 'Documents',
        to: '/app/documents',
        icon: FileText,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Land Operations',
      },
      {
        label: 'Grievances',
        to: '/app/grievances',
        icon: MessageSquareWarning,
        roles: ['admin', 'state_admin', 'officer', 'citizen'],
        badge: openGrievanceCount || undefined,
        group: 'Land Operations',
      },
      {
        label: 'Notifications',
        to: '/app/notifications',
        icon: Bell,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        badge: unreadNotifications.length || undefined,
        group: 'Governance',
      },
      {
        label: 'Reports & Analytics',
        to: '/app/reports',
        icon: BarChart3,
        roles: ['admin', 'state_admin', 'officer', 'agency'],
        group: 'Governance',
      },
      {
        label: 'Audit & Transparency',
        to: '/app/audit',
        icon: History,
        roles: ['admin', 'state_admin', 'officer', 'citizen', 'agency'],
        group: 'Governance',
      },
      {
        label: 'User Management',
        to: '/app/users',
        icon: Users,
        roles: ['admin'],
        group: 'Governance',
      },
      {
        label: 'Profile & Session',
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
    const order: NavEntry['group'][] = ['Overview', 'Land Operations', 'Governance'];
    return order
      .map((group) => ({
        group,
        items: navItems.filter((item) => item.group === group && item.roles.includes(displayRole)),
      }))
      .filter((g) => g.items.length > 0);
  }, [navItems, displayRole]);

  // Global search results across workspace
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { parcels: [], projects: [], grievances: [], docs: [] };
    return {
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
        .slice(0, 2),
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
  }, [searchQuery, parcels, projects, grievances, documents]);

  const hasSearchResults =
    searchResults.parcels.length > 0 ||
    searchResults.projects.length > 0 ||
    searchResults.grievances.length > 0 ||
    searchResults.docs.length > 0;

  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');

  const renderSidebarContent = (isCompact: boolean, isMobile = false) => (
    <div className="h-full flex flex-col bg-white">
      {/* Brand Header */}
      <div
        className={`h-15 flex items-center border-b border-[#0B1524]/8 shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          title="Return to BhuSetu landing site"
          className="focus:outline-none"
        >
          <BrandMark compact iconOnly={isCompact} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="p-1.5 text-[#5A6577] hover:text-[#0B1524] hover:bg-[#F5F5F2] rounded-md"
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
              className="p-1.5 text-[#64748B] hover:text-[#0B1524] hover:bg-[#F5F5F2] rounded-md transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        className={`flex-1 overflow-y-auto py-3 space-y-5 ${isCompact ? 'px-2' : 'px-3'}`}
        aria-label="Dashboard navigation"
      >
        {visibleGroups.map(({ group, items }, gIdx) => (
          <div key={group}>
            {!isCompact ? (
              <p className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-[0.04em] text-[#7A8594]">
                {group}
              </p>
            ) : (
              gIdx > 0 && <div className="mx-2 mb-3 border-t border-[#0B1524]/8" aria-hidden="true" />
            )}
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
                      `relative group flex items-center rounded-md text-[13px] font-medium transition-colors ${
                        isCompact ? 'justify-center p-2.5' : 'justify-between gap-2.5 px-2.5 py-2'
                      } ${
                        isActive
                          ? 'text-[#0B1524]'
                          : 'text-[#526071] hover:text-[#0B1524] hover:bg-[#F5F5F2]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId={isMobile ? 'mobile-nav-active' : 'desktop-nav-active'}
                            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                            className="absolute inset-0 bg-[#EFF5F3] border border-[#0F6B5C]/18 rounded-md pointer-events-none"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                              isActive
                                ? 'text-[#0F6B5C]'
                                : 'text-[#6E7B8B] group-hover:text-[#0B1524]'
                            }`}
                          />
                          {!isCompact && <span className="truncate">{item.label}</span>}
                        </span>
                        {!isCompact && item.badge !== undefined && (
                          <span
                            className={`relative z-10 font-mono-num text-[11px] font-medium px-1.5 py-0.5 rounded-[4px] shrink-0 ${
                              isActive
                                ? 'bg-[#0F6B5C]/12 text-[#0B5448]'
                                : 'bg-[#F1F1EE] text-[#526071]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        {isCompact && item.badge !== undefined && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#0F6B5C]"
                          />
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Expand Toggle (when collapsed) */}
      {isCompact && !isMobile && (
        <div className="px-2 py-2.5 border-t border-[#0B1524]/8 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="p-2 text-[#526071] hover:text-[#0B1524] hover:bg-[#F5F5F2] rounded-md transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Footer Jurisdiction Note (expanded) */}
      {!isCompact && (
        <div className="p-3 border-t border-[#0B1524]/8 shrink-0 bg-[#FCFCFB]">
          <p className="text-[11px] font-semibold text-[#0B1524] truncate">
            {displayJurisdiction}
          </p>
          <p className="text-[11px] text-[#64748B] mt-0.5">
            {user?.authMode === 'demo' ? 'Demo session · Verified token' : 'Authenticated session'}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F5F2] text-[#0B1524] flex">
      {/* Collapsible Desktop Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 68 : 252 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="hidden lg:block shrink-0 border-r border-[#0B1524]/9 sticky top-0 h-screen z-30 bg-white overflow-hidden"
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
              transition={{ duration: 0.16 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-[#0B1524]/40"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[268px] max-w-[85vw] h-full border-r border-[#0B1524]/10 shadow-xl"
            >
              {renderSidebarContent(false, true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Opaque Top Navigation */}
        <header className="sticky top-0 z-20 h-15 bg-white border-b border-[#0B1524]/9 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Mobile Menu + Global Search */}
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#0B1524] hover:bg-[#F5F5F2] rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#7A8594] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search parcels, Khasra, owners, or projects..."
                aria-label="Global workspace search"
                className="w-full h-9 pl-9 pr-14 text-[13px] bg-[#F7F7F5] border border-[#0B1524]/10 rounded-md text-[#0B1524] placeholder:text-[#7A8594] focus:bg-white focus:border-[#0F6B5C] transition-colors"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#7A8594] hover:text-[#0B1524]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono-num text-[#64748B] bg-white border border-[#0B1524]/12 rounded-[4px] pointer-events-none">
                  ⌘K
                </kbd>
              )}

              {/* Search Results Popover */}
              <AnimatePresence>
                {searchFocused && searchQuery.trim().length > 0 && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setSearchFocused(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 2 }}
                      transition={{ duration: 0.14 }}
                      className="absolute left-0 right-0 mt-1.5 bg-white border border-[#0B1524]/12 rounded-lg shadow-[0_14px_36px_-10px_rgba(11,21,36,0.18)] z-40 overflow-hidden max-h-[360px] overflow-y-auto"
                    >
                      {!hasSearchResults ? (
                        <div className="px-4 py-6 text-center text-[13px] text-[#5A6577]">
                          No records matched “{searchQuery}”.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#0B1524]/6">
                          {searchResults.parcels.length > 0 && (
                            <div className="p-2">
                              <p className="px-2 py-1 text-[11px] font-semibold text-[#7A8594]">
                                Land Parcels
                              </p>
                              {searchResults.parcels.map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    navigate(`/app/map?parcel=${p.id}`);
                                    setSearchFocused(false);
                                    setSearchQuery('');
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F5F5F2] flex items-center justify-between gap-3 transition-colors"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[12.5px] font-semibold text-[#0B1524] truncate">
                                      {p.ownerName}{' '}
                                      <span className="font-mono-num font-normal text-[#5A6577]">
                                        · {p.parcelCode}
                                      </span>
                                    </p>
                                    <p className="text-[11.5px] text-[#64748B] truncate">
                                      Khasra {p.khasraNo} · {p.village}, {p.district}
                                    </p>
                                  </div>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[#0F6B5C] shrink-0" />
                                </button>
                              ))}
                            </div>
                          )}

                          {searchResults.projects.length > 0 && (
                            <div className="p-2">
                              <p className="px-2 py-1 text-[11px] font-semibold text-[#7A8594]">
                                Projects
                              </p>
                              {searchResults.projects.map((pr) => (
                                <button
                                  key={pr.id}
                                  type="button"
                                  onClick={() => {
                                    navigate(`/app/projects/${pr.id}`);
                                    setSearchFocused(false);
                                    setSearchQuery('');
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F5F5F2] flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[12.5px] font-semibold text-[#0B1524] truncate">
                                      {pr.title}
                                    </p>
                                    <p className="font-mono-num text-[11.5px] text-[#64748B]">
                                      {pr.code} · {pr.districts.join(', ')}
                                    </p>
                                  </div>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                                </button>
                              ))}
                            </div>
                          )}

                          {(searchResults.grievances.length > 0 || searchResults.docs.length > 0) && (
                            <div className="p-2">
                              <p className="px-2 py-1 text-[11px] font-semibold text-[#7A8594]">
                                Tickets & Documents
                              </p>
                              {searchResults.grievances.map((g) => (
                                <button
                                  key={g.id}
                                  type="button"
                                  onClick={() => {
                                    navigate('/app/grievances');
                                    setSearchFocused(false);
                                    setSearchQuery('');
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F5F5F2] flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[12.5px] font-medium text-[#0B1524] truncate">
                                      {g.subject}
                                    </p>
                                    <p className="font-mono-num text-[11px] text-[#64748B]">
                                      {g.ticketNo} · {g.status}
                                    </p>
                                  </div>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                                </button>
                              ))}
                              {searchResults.docs.map((d) => (
                                <button
                                  key={d.id}
                                  type="button"
                                  onClick={() => {
                                    navigate('/app/documents');
                                    setSearchFocused(false);
                                    setSearchQuery('');
                                  }}
                                  className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#F5F5F2] flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[12.5px] font-medium text-[#0B1524] truncate">
                                      {d.title}
                                    </p>
                                    <p className="text-[11px] text-[#64748B]">
                                      {d.category} · {d.parcelCode}
                                    </p>
                                  </div>
                                  <ArrowUpRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right: Demo Label + Notifications Dropdown + Profile Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xl:inline text-[11.5px] font-medium text-[#5A6577] pr-2 mr-1 border-r border-[#0B1524]/10 whitespace-nowrap">
              Demo Data · UP Pilot
            </span>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifMenuOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-label={`Notifications (${unreadNotifications.length} unread)`}
                className={`relative h-9 w-9 inline-flex items-center justify-center rounded-md border transition-colors ${
                  notifMenuOpen
                    ? 'bg-[#F5F5F2] border-[#0B1524]/20 text-[#0B1524]'
                    : 'bg-white border-[#0B1524]/10 text-[#475569] hover:text-[#0B1524] hover:border-[#0B1524]/20'
                }`}
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-[4px] bg-[#0F6B5C] text-white text-[10px] font-semibold flex items-center justify-center font-mono-num">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setNotifMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.99 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-[340px] max-w-[calc(100vw-2rem)] bg-white border border-[#0B1524]/12 rounded-lg shadow-[0_16px_40px_-12px_rgba(11,21,36,0.2)] z-40 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-[#0B1524]/8 flex items-center justify-between bg-[#FCFCFB]">
                        <span className="text-[13px] font-bold text-[#0B1524]">
                          Notifications
                        </span>
                        {unreadNotifications.length > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#0F6B5C] hover:text-[#0B5448]"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="divide-y divide-[#0B1524]/6 max-h-[300px] overflow-y-auto">
                        {roleNotifications.length === 0 ? (
                          <p className="py-8 text-center text-[12.5px] text-[#5A6577]">
                            No notices for this role yet.
                          </p>
                        ) : (
                          roleNotifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                markNotificationRead(n.id);
                              }}
                              className={`w-full text-left px-4 py-3 transition-colors ${
                                n.read ? 'bg-white hover:bg-[#FAFAF8]' : 'bg-[#F4F9F7] hover:bg-[#EBF4F1]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-semibold text-[#0F6B5C]">{n.category}</span>
                                <span className="font-mono-num text-[#64748B]">{n.date}</span>
                              </div>
                              <p
                                className={`text-[12.5px] mt-1 leading-snug ${
                                  n.read ? 'text-[#475569] font-normal' : 'text-[#0B1524] font-semibold'
                                }`}
                              >
                                {n.title}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                      <div className="px-4 py-2.5 border-t border-[#0B1524]/8 bg-[#FCFCFB] text-center">
                        <Link
                          to="/app/notifications"
                          onClick={() => setNotifMenuOpen(false)}
                          className="text-[12px] font-semibold text-[#0F6B5C] hover:text-[#0B5448]"
                        >
                          View all notifications
                        </Link>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Profile & Role Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setNotifMenuOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                className={`h-9 pl-1.5 pr-2.5 inline-flex items-center gap-2 rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  profileMenuOpen
                    ? 'bg-[#F5F5F2] border-[#0B1524]/20'
                    : 'bg-white border-[#0B1524]/10 hover:border-[#0B1524]/20'
                }`}
              >
                <span className="w-6 h-6 rounded-[4px] bg-[#0F6B5C] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="hidden sm:inline text-[12.5px] font-semibold text-[#0B1524] max-w-[130px] truncate">
                  {displayShortRole}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setProfileMenuOpen(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.99 }}
                      transition={{ duration: 0.14 }}
                      className="absolute right-0 mt-2 w-76 bg-white border border-[#0B1524]/12 rounded-lg shadow-[0_16px_40px_-12px_rgba(11,21,36,0.2)] z-40 overflow-hidden"
                    >
                      {/* Current User Identity */}
                      <div className="px-4 py-3.5 border-b border-[#0B1524]/8 bg-[#FCFCFB]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[13.5px] font-bold text-[#0B1524] truncate">
                            {displayName}
                          </p>
                          {user?.authMode === 'demo' && (
                            <span className="px-1.5 py-0.5 rounded-[4px] bg-[#EFF5F3] text-[#0F6B5C] text-[10px] font-semibold shrink-0">
                              Demo
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-[#5A6577] truncate">{displayDesignation}</p>
                        <p className="font-mono-num text-[11px] text-[#7A8594] truncate mt-0.5">
                          {displayEmail}
                        </p>
                      </div>

                      {/* Switch Portal (Signs Out Server Session) */}
                      <div className="p-1.5 border-b border-[#0B1524]/8">
                        <p className="px-2.5 py-1.5 text-[11px] font-semibold text-[#7A8594]">
                          Switch Portal (Sign Out)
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
                              className={`w-full text-left px-2.5 py-2 rounded-md flex items-center justify-between gap-2 transition-colors ${
                                active ? 'bg-[#EFF5F3]' : 'hover:bg-[#F5F5F2]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-[12.5px] font-semibold text-[#0B1524] truncate">
                                  {portal.title}
                                </p>
                                <p className="text-[11px] text-[#5A6577] truncate font-mono-num">
                                  /login/{portal.slug}
                                </p>
                              </div>
                              {active && <Check className="w-3.5 h-3.5 text-[#0F6B5C] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      {/* Footer Links */}
                      <div className="p-1.5 space-y-0.5">
                        <Link
                          to="/app/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[12.5px] font-medium text-[#334155] hover:bg-[#F5F5F2] hover:text-[#0B1524]"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#64748B]" />
                          Profile & Session
                        </Link>
                        <Link
                          to="/app/settings"
                          onClick={() => setProfileMenuOpen(false)}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[12.5px] font-medium text-[#334155] hover:bg-[#F5F5F2] hover:text-[#0B1524]"
                        >
                          <Settings className="w-3.5 h-3.5 text-[#64748B]" />
                          Settings & Preferences
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            setProfileMenuOpen(false);
                            await logout();
                            navigate('/login', { replace: true });
                          }}
                          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[12.5px] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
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

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <ErrorBoundary>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet />
            </motion.div>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};
