import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, LogOut, Lock } from 'lucide-react';
import { BrandMark } from '../components/shared/Primitives';
import { PORTAL_BY_ROLE, useAuth } from '../context/AuthContext';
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
    <div className="min-h-screen bg-[#F5F5F2] flex flex-col">
      <header className="h-15 bg-white border-b border-[#0B1524]/9 px-6 lg:px-10 flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <BrandMark compact />
        </Link>
        {user && (
          <div className="text-right">
            <p className="text-[12.5px] font-semibold text-[#0B1524] leading-tight">{user.name}</p>
            <p className="text-[11px] text-[#5A6577]">{currentPortal?.title ?? user.role}</p>
          </div>
        )}
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white border border-[#0B1524]/10 rounded-lg p-7 sm:p-9 shadow-[0_14px_38px_-16px_rgba(11,21,36,0.12)]">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-md bg-[#FEF2F2] border border-[#DC2626]/20 text-[#B91C1C] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-num text-[11.5px] font-semibold tracking-[0.04em] text-[#B91C1C]">
                HTTP 403 · ACCESS RESTRICTED
              </p>
              <h1 className="font-display text-[22px] font-bold tracking-tight text-[#0B1524] mt-1">
                You don’t have permission to open this module
              </h1>
              <p className="text-[13.5px] text-[#5A6577] mt-2 leading-relaxed">
                Access to BhuSetu workspaces is enforced by your verified server-side role. Your current
                session does not include clearance for this route.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-md bg-[#FAF9F6] border border-[#0B1524]/8 p-4 space-y-3 text-[12.5px]">
            {attemptedPath && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#64748B]">Requested path</span>
                <span className="font-mono-num font-medium text-[#0B1524] truncate">{attemptedPath}</span>
              </div>
            )}
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#64748B]">Signed-in role</span>
              <span className="font-semibold text-[#0B1524]">
                {currentPortal?.title ?? 'Unauthenticated'}
              </span>
            </div>
            {allowedRoles && allowedRoles.length > 0 && (
              <div className="pt-2 border-t border-[#0B1524]/8">
                <p className="text-[#64748B] mb-2 inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Authorized roles for this module
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {allowedRoles.map((r) => (
                    <span
                      key={r}
                      className="px-2 py-0.5 rounded-[4px] bg-white border border-[#0B1524]/12 text-[11.5px] font-medium text-[#0B1524]"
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
              className="flex-1 h-10 px-4 rounded-md bg-[#0B1524] hover:bg-[#162338] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to My Workspace
            </Link>
            <button
              type="button"
              onClick={handleSwitchPortal}
              className="h-10 px-4 rounded-md bg-white border border-[#0B1524]/15 hover:border-[#0B1524]/30 text-[#0B1524] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#5A6577]" />
              Sign Out & Switch Portal
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
