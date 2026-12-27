import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  AlertCircle,
} from 'lucide-react';
import { Breadcrumbs } from '../../components/shared/Primitives';
import { PORTAL_BY_ROLE, useAuth } from '../../context/AuthContext';
import { useBhuSetu } from '../../context/BhuSetuContext';

const CardPanel: React.FC<{
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <section className="bg-white border border-[#0B1524]/10 rounded-lg overflow-hidden">
    <div className="px-5 py-4 border-b border-[#0B1524]/8 bg-[#FCFCFB]">
      <h2 className="font-display text-[15.5px] font-bold text-[#0B1524]">{title}</h2>
      {subtitle && <p className="text-[12.5px] text-[#5A6577] mt-0.5">{subtitle}</p>}
    </div>
    <div className="p-5">{children}</div>
  </section>
);

export const ProfilePage: React.FC = () => {
  const {
    user,
    permissions,
    sessionId,
    expiresAt,
    updateProfile,
    refreshSession,
    logout,
  } = useAuth();
  const { pushToast } = useBhuSetu();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [designation, setDesignation] = useState(user?.designation ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [jurisdiction, setJurisdiction] = useState(user?.jurisdiction ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setDesignation(user.designation);
      setDepartment(user.department);
      setJurisdiction(user.jurisdiction);
      setPhone(user.phone ?? '');
    }
  }, [user]);

  if (!user) return null;

  const portal = PORTAL_BY_ROLE.get(user.role);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    const res = await updateProfile({
      name: name.trim(),
      designation: designation.trim(),
      department: department.trim(),
      jurisdiction: jurisdiction.trim(),
      phone: phone.trim(),
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error || 'Could not save profile changes.');
      return;
    }
    setSavedMsg('Profile updated on the active session.');
    pushToast('Profile updated', 'Your session details were saved.', 'success');
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    const ok = await refreshSession();
    setRefreshing(false);
    if (ok) {
      pushToast('Session verified', 'Active token is valid on the server.', 'success');
    } else {
      navigate('/login', { replace: true });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const expiryDisplay = expiresAt
    ? new Date(expiresAt).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs items={[{ label: 'Dashboard', to: '/app' }, { label: 'Profile & Session' }]} />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-2">
          <div>
            <h1 className="font-display text-[26px] font-bold tracking-tight text-[#0B1524]">
              Profile & Session Management
            </h1>
            <p className="text-[13.5px] text-[#5A6577] mt-1">
              Manage your identity details, review granted role permissions, and control your active session.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="h-9 px-3.5 rounded-md bg-white border border-[#0B1524]/15 hover:border-[#B91C1C]/40 hover:text-[#B91C1C] text-[#0B1524] text-[12.5px] font-semibold inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Editable Profile Form */}
        <div className="lg:col-span-2">
          <CardPanel
            title="Account Profile"
            subtitle="Changes update your active profile via the server. Role and email are locked to prevent self-escalation."
          >
            <form onSubmit={handleSave} className="space-y-4">
              {error && (
                <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#DC2626]/20 text-[12.5px] text-[#B91C1C] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              {savedMsg && (
                <div className="p-3 rounded-md bg-[#EFF5F3] border border-[#0F6B5C]/25 text-[12.5px] text-[#0B5448] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{savedMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#5A6577] mb-1">
                    Email address (read-only)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user.email}
                    className="w-full h-9 px-3 text-[13px] font-mono-num bg-[#F5F5F2] border border-[#0B1524]/10 rounded-md text-[#5A6577] cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#5A6577] mb-1">
                    Assigned role (server-locked)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={portal?.title ?? user.role}
                    className="w-full h-9 px-3 text-[13px] font-semibold bg-[#F5F5F2] border border-[#0B1524]/10 rounded-md text-[#0B1524] cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-name" className="block text-[12px] font-semibold text-[#0B1524] mb-1">
                    Full name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 text-[13px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="prof-designation" className="block text-[12px] font-semibold text-[#0B1524] mb-1">
                    Designation
                  </label>
                  <input
                    id="prof-designation"
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full h-9 px-3 text-[13px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-department" className="block text-[12px] font-semibold text-[#0B1524] mb-1">
                    Department / Agency
                  </label>
                  <input
                    id="prof-department"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-9 px-3 text-[13px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
                  />
                </div>
                <div>
                  <label htmlFor="prof-jurisdiction" className="block text-[12px] font-semibold text-[#0B1524] mb-1">
                    Jurisdiction
                  </label>
                  <input
                    id="prof-jurisdiction"
                    type="text"
                    value={jurisdiction}
                    onChange={(e) => setJurisdiction(e.target.value)}
                    className="w-full h-9 px-3 text-[13px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
                  />
                </div>
              </div>

              <div className="max-w-xs">
                <label htmlFor="prof-phone" className="block text-[12px] font-semibold text-[#0B1524] mb-1">
                  Contact phone
                </label>
                <input
                  id="prof-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full h-9 px-3 text-[13px] font-mono-num bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] focus:border-[#0F6B5C]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-md bg-[#0B1524] hover:bg-[#162338] disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <UserCheck className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </CardPanel>
        </div>

        {/* Active Session Status Card */}
        <div className="space-y-5">
          <CardPanel
            title="Active Session"
            subtitle="Signed bearer token held only in browser memory."
          >
            <div className="space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#0B1524]/8">
                <span className="text-[#64748B]">Auth mode</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F6B5C]">
                  <KeyRound className="w-3.5 h-3.5" />
                  {user.authMode === 'demo' ? 'Demo Session' : 'Password Credential'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#0B1524]/8">
                <span className="text-[#64748B]">Session ID</span>
                <span className="font-mono-num text-[11.5px] font-medium text-[#0B1524]">
                  {sessionId ? sessionId.slice(0, 12) + '…' : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#0B1524]/8">
                <span className="text-[#64748B]">Expires</span>
                <span className="font-mono-num text-[11.5px] text-[#0B1524]">{expiryDisplay}</span>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="w-full h-9 px-3 rounded-md bg-[#F5F5F2] hover:bg-[#EAEAE5] border border-[#0B1524]/10 text-[#0B1524] text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Verifying...' : 'Verify Session Token'}
              </button>
            </div>
          </CardPanel>

          <CardPanel
            title="Granted Permissions"
            subtitle={`Server-issued RBAC scopes for ${portal?.shortTitle ?? user.role}.`}
          >
            <div className="flex flex-wrap gap-1.5">
              {permissions.length === 0 ? (
                <p className="text-[12px] text-[#64748B]">No scopes assigned.</p>
              ) : (
                permissions.map((perm) => (
                  <span
                    key={perm}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#FAF9F6] border border-[#0B1524]/10 font-mono-num text-[11px] font-medium text-[#0B1524]"
                  >
                    <ShieldCheck className="w-3 h-3 text-[#0F6B5C]" />
                    {perm}
                  </span>
                ))
              )}
            </div>
          </CardPanel>
        </div>
      </div>
    </div>
  );
};
