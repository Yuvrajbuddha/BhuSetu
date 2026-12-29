import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, LogOut, Lock } from 'lucide-react';
import { BrandMark } from '../components/shared/Primitives';
import { PORTAL_BY_ROLE, useAuth } from '../context/AuthContext';
import { ThemeToggle } from '../context/ThemeContext';
import { UserRole } from '../types/bhusetu';

interface UnauthorizedPageProps {
  attemptedPath?: string;
  allowedRoles?: UserRole[];
}

export const UnauthorizedPage: React.FC<UnauthorizedPageProps> = ({
  attemptedPath,
  allowedRoles,
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const currentPortal = user ? PORTAL_BY_ROLE.get(user.role) : undefined;
  const fallbackHome = currentPortal?.defaultPath || '/login';

  const handleSwitchPortal = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F4F4F1] dark:bg-[#162231] flex flex-col">
      <header className="h-15 bg-white dark:bg-[#111A26] border-b border-[#0B1524]/9 dark:border-slate-200/10 px-6 lg:px-10 flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandMark compact />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {user && (
            <div className="text-right">
              <p className="text-[12.5px] font-semibold text-[#0B1524] dark:text-[#EDF1F5] leading-tight">{user.name}</p>
              <p className="text-[11px] text-[#5F6875] dark:text-[#8F9CAE]">{currentPortal?.title ?? user.role}</p>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white dark:bg-[#111A26] border border-[#0B1524]/9 dark:border-slate-200/10 rounded-[6px] p-6">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-[4px] bg-[#FEF2F2] dark:bg-[#2A161A] border border-[#DC2626]/20 text-[#B91C1C] dark:text-[#F87171] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-num text-[11.5px] font-semibold tracking-[0.04em] text-[#B91C1C] dark:text-[#F87171]">
                HTTP 403 · ACCESS RESTRICTED
              </p>
              <h1 className="font-display text-[22px] font-semibold tracking-tight text-[#0B1524] dark:text-[#EDF1F5] mt-1">
                You don’t have permission to open this module
              </h1>
              <p className="text-[13.5px] text-[#5F6875] dark:text-[#8F9CAE] mt-2 leading-relaxed">
                Access to BhuSetu workspaces is enforced by your verified server-side role. Your current
                session does not include clearance for this route.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-[4px] bg-[#F8F8F6] dark:bg-[#0C1219] border border-[#0B1524]/8 dark:border-slate-200/9 p-4 space-y-3 text-[12.5px]">
            {attemptedPath && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#64748B] dark:text-[#8C99AB]">Requested path</span>
                <span className="font-mono-num font-medium text-[#0B1524] dark:text-[#EDF1F5] truncate">{attemptedPath}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#64748B] dark:text-[#8C99AB]">Signed-in role</span>
              <span className="font-semibold text-[#0B1524] dark:text-[#EDF1F5]">
                {currentPortal?.title ?? 'Unauthenticated'}
              </span>
            </div>
            {allowedRoles && allowedRoles.length > 0 && (
              <div className="pt-2 border-t border-[#0B1524]/8 dark:border-slate-200/9">
                <p className="text-[#64748B] dark:text-[#8C99AB] mb-2 inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Authorized roles for this module
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {allowedRoles.map((r) => (
                    <span
                      key={r}
                      className="px-2 py-0.5 rounded-[4px] bg-white dark:bg-[#111A26] border border-[#0B1524]/12 dark:border-slate-200/14 text-[11.5px] font-medium text-[#0B1524] dark:text-[#EDF1F5]"
                    >
                      {PORTAL_BY_ROLE.get(r)?.title ?? r}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <Link
              to={fallbackHome}
              className="flex-1 h-10 px-4 rounded-[4px] bg-[#0B1524] dark:bg-[#2EA68F] hover:bg-[#162338] dark:hover:bg-[#3AB7A1] text-white dark:text-[#071815] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to My Workspace
            </Link>
            <button
              type="button"
              onClick={handleSwitchPortal}
              className="h-10 px-4 rounded-[4px] bg-white dark:bg-[#111A26] border border-[#0B1524]/15 dark:border-slate-200/16 hover:border-[#0B1524]/30 dark:hover:border-slate-200/32 text-[#0B1524] dark:text-[#EDF1F5] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#5F6875] dark:text-[#8F9CAE]" />
              Sign Out & Switch Portal
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
