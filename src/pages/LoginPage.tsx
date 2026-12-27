import React, { useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Layers,
  Lock,
  Shield,
  ShieldCheck,
  User,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { BrandMark } from '../components/shared/Primitives';
import {
  AUTH_PORTALS,
  PORTAL_BY_ROLE,
  PORTAL_BY_SLUG,
  useAuth,
} from '../context/AuthContext';
import { useBhuSetu } from '../context/BhuSetuContext';
import { UserRole } from '../types/bhusetu';

const ROLE_ICONS: Record<UserRole, React.FC<{ className?: string; strokeWidth?: number }>> = {
  admin: Shield,
  state_admin: Layers,
  officer: Landmark,
  agency: Building2,
  citizen: User,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isSafeInternalPath = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && value !== '/login';

export const LoginPage: React.FC = () => {
  const { portalSlug } = useParams<{ portalSlug?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isAuthenticated,
    user,
    serverMode,
    loginWithCredentials,
    registerAccount,
    startDemoSession,
  } = useAuth();
  const { setRole } = useBhuSetu();

  const selectedPortal = portalSlug ? PORTAL_BY_SLUG.get(portalSlug) : undefined;
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [department, setDepartment] = useState('');
  const [jurisdiction, setJurisdiction] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  // Unknown portal slug redirects back to portal directory
  if (portalSlug && !selectedPortal) {
    return <Navigate to="/login" replace />;
  }

  // If already authenticated on /login without switching, offer quick return banner
  const activePortal = user ? PORTAL_BY_ROLE.get(user.role) : undefined;

  const resetForm = (nextMode: 'signin' | 'register') => {
    setMode(nextMode);
    setError(null);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirm(false);
  };

  const navigateAfterAuth = (role: UserRole) => {
    setRole(role, false);
    const portal = PORTAL_BY_ROLE.get(role);
    const defaultTarget = portal?.defaultPath || '/app';
    if (isSafeInternalPath(fromPath)) {
      // Allow redirect back to requested path only if compatible with citizen/staff split
      if (role === 'citizen' && fromPath.startsWith('/app/users')) {
        navigate('/citizen', { replace: true });
        return;
      }
      navigate(fromPath, { replace: true });
      return;
    }
    navigate(defaultTarget, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPortal) return;
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Enter your full name (minimum 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const res = await registerAccount({
        name: name.trim(),
        email: trimmedEmail,
        password,
        role: selectedPortal.role,
        department: department.trim() || undefined,
        jurisdiction: jurisdiction.trim() || undefined,
      });
      setSubmitting(false);
      if (!res.ok || !res.user) {
        setError(res.error || 'Unable to register account.');
        return;
      }
      navigateAfterAuth(res.user.role);
      return;
    }

    if (!password) {
      setError('Enter your password.');
      return;
    }
    setSubmitting(true);
    const res = await loginWithCredentials(trimmedEmail, password, selectedPortal.role);
    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Invalid email or password.');
      return;
    }
    navigateAfterAuth(res.user.role);
  };

  const handleDemoSignIn = async () => {
    if (!selectedPortal) return;
    setError(null);
    setDemoLoading(true);
    const res = await startDemoSession(selectedPortal.role);
    setDemoLoading(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Demo sign-in is currently unavailable.');
      return;
    }
    navigateAfterAuth(res.user.role);
  };

  const PortalIcon = useMemo(
    () => (selectedPortal ? ROLE_ICONS[selectedPortal.role] : ShieldCheck),
    [selectedPortal]
  );

  // Portal Directory View (/login)
  if (!selectedPortal) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
        {/* Left Editorial Context Panel */}
        <div className="lg:w-[40%] bg-[#0B1524] text-[#FAF9F6] p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
          <div>
            <Link to="/" className="inline-block">
              <BrandMark dark />
            </Link>
            <div className="mt-14 lg:mt-20 max-w-md">
              <p className="text-[12px] font-semibold tracking-[0.04em] text-[#7DD3C4] uppercase mb-3">
                Role-Based Access Control
              </p>
              <h1 className="font-display text-[clamp(1.85rem,2.8vw,2.5rem)] font-bold tracking-[-0.025em] leading-[1.12] [text-wrap:balance]">
                Select your BhuSetu sign-in portal.
              </h1>
              <p className="mt-4 text-[14.5px] leading-[1.68] text-[#CBD5E1]">
                Each stakeholder group has a dedicated login portal with server-verified role tokens,
                scoped navigation, and protected route enforcement.
              </p>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 text-[12.5px] text-[#94A3B8] space-y-2">
            <div className="flex items-center gap-2 text-[#E2E8F0] font-medium">
              <ShieldCheck className="w-4 h-4 text-[#7DD3C4]" />
              <span>
                {serverMode === 'demo'
                  ? 'Demo Authentication Mode Active'
                  : 'Credential Authentication Active'}
              </span>
            </div>
            <p className="leading-relaxed">
              Sessions are signed server-side and stored only in active browser memory. Production
              credentials are never hardcoded.
            </p>
          </div>
        </div>

        {/* Right 5-Portal Directory */}
        <div className="flex-1 p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
          <div className="max-w-2xl w-full mx-auto">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5A6577] hover:text-[#0B1524] transition-colors mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to overview
            </Link>

            {isAuthenticated && user && activePortal && (
              <div className="mb-6 p-4 rounded-lg bg-[#EFF5F3] border border-[#0F6B5C]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-semibold text-[#0B1524]">
                    Currently signed in as {user.name}
                  </p>
                  <p className="text-[12px] text-[#0F6B5C]">{activePortal.title}</p>
                </div>
                <Link
                  to={activePortal.defaultPath}
                  className="h-8 px-3 rounded-md bg-[#0F6B5C] hover:bg-[#0B5448] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  Open Workspace
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            <h2 className="font-display text-[25px] font-bold tracking-tight text-[#0B1524]">
              Choose your access portal
            </h2>
            <p className="text-[13.5px] text-[#5A6577] mt-1">
              Every portal validates your assigned role on the server before issuing a session token.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-3">
              {AUTH_PORTALS.map((portal, idx) => {
                const Icon = ROLE_ICONS[portal.role];
                return (
                  <motion.div
                    key={portal.slug}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, delay: idx * 0.04 }}
                  >
                    <Link
                      to={`/login/${portal.slug}`}
                      state={fromPath ? { from: fromPath } : undefined}
                      className="group w-full bg-white border border-[#0B1524]/10 hover:border-[#0F6B5C] rounded-lg p-4 sm:p-5 transition-all hover:shadow-[0_10px_28px_-14px_rgba(11,21,36,0.14)] flex items-start justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-md bg-[#F4F2EC] group-hover:bg-[#EFF5F3] text-[#0B1524] group-hover:text-[#0F6B5C] flex items-center justify-center shrink-0 transition-colors">
                          <Icon className="w-5 h-5" strokeWidth={1.7} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-display text-[15px] font-bold text-[#0B1524]">
                              {portal.title}
                            </p>
                            <span className="font-mono-num text-[10.5px] font-medium px-1.5 py-0.5 rounded-[4px] bg-[#F5F5F2] text-[#5A6577]">
                              /login/{portal.slug}
                            </span>
                          </div>
                          <p className="text-[13px] text-[#5A6577] mt-1 leading-snug">
                            {portal.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F6B5C] group-hover:translate-x-0.5 transition-all mt-1 shrink-0" />
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Dedicated Single-Role Login Experience (/login/:portalSlug)
  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row">
      {/* Left Portal Identity Panel */}
      <div className="lg:w-[42%] bg-[#0B1524] text-[#FAF9F6] p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
        <div>
          <Link to="/" className="inline-block">
            <BrandMark dark />
          </Link>

          <div className="mt-12 lg:mt-20 max-w-md">
            <div className="w-11 h-11 rounded-md bg-white/10 border border-white/15 text-[#7DD3C4] flex items-center justify-center mb-5">
              <PortalIcon className="w-5 h-5" strokeWidth={1.7} />
            </div>
            <p className="text-[12px] font-semibold tracking-[0.04em] text-[#7DD3C4] uppercase mb-2">
              {selectedPortal.shortTitle} Portal
            </p>
            <h1 className="font-display text-[clamp(1.75rem,2.6vw,2.35rem)] font-bold tracking-[-0.025em] leading-[1.14]">
              {selectedPortal.title}
            </h1>
            <p className="mt-4 text-[14.5px] leading-[1.68] text-[#CBD5E1]">
              {selectedPortal.subtitle}
            </p>

            <div className="mt-8 space-y-2.5">
              {selectedPortal.highlights.map((item) => (
                <div key={item} className="flex items-center gap-2.5 text-[13px] text-[#E2E8F0]">
                  <CheckCircle2 className="w-4 h-4 text-[#7DD3C4] shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex items-center justify-between gap-4 text-[12px] text-[#94A3B8]">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[#E2E8F0] hover:text-[#7DD3C4] font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All 5 portals
          </Link>
          <span className="font-mono-num">Role: {selectedPortal.role}</span>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex-1 p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
        <div className="max-w-md w-full mx-auto">
          <div className="flex items-center justify-between gap-3 mb-6">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5A6577] hover:text-[#0B1524] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Switch portal
            </Link>
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#0F6B5C]">
              <Lock className="w-3.5 h-3.5" />
              Protected Route
            </span>
          </div>

          <h2 className="font-display text-[24px] font-bold tracking-tight text-[#0B1524]">
            {mode === 'signin' ? 'Sign in to continue' : 'Create a portal account'}
          </h2>
          <p className="text-[13.5px] text-[#5A6577] mt-1">
            {mode === 'signin'
              ? `Authenticate as ${selectedPortal.title}.`
              : `Register a new ${selectedPortal.title} account with salted password hashing.`}
          </p>

          {/* Clearly Labelled Demo Authentication Mode */}
          {serverMode === 'demo' && (
            <div className="mt-5 p-4 rounded-lg bg-[#EFF5F3] border border-[#0F6B5C]/25">
              <div className="flex items-start gap-2.5">
                <KeyRound className="w-4 h-4 text-[#0F6B5C] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-[#0B1524]">
                    Demo Authentication Mode
                  </p>
                  <p className="text-[12px] text-[#475569] mt-0.5 leading-relaxed">
                    Start a server-signed demonstration session for{' '}
                    <span className="font-semibold text-[#0B1524]">{selectedPortal.shortTitle}</span>{' '}
                    without using real credentials.
                  </p>
                  <button
                    type="button"
                    onClick={handleDemoSignIn}
                    disabled={demoLoading}
                    className="mt-3 w-full h-9 px-3.5 rounded-md bg-[#0F6B5C] hover:bg-[#0B5448] disabled:opacity-60 text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {demoLoading ? 'Starting signed demo session...' : `Continue in Demo Mode as ${selectedPortal.shortTitle}`}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="mt-6 grid grid-cols-2 p-1 rounded-md bg-[#EEEDE9] border border-[#0B1524]/8">
            <button
              type="button"
              onClick={() => resetForm('signin')}
              className={`h-8 rounded-[5px] text-[12.5px] font-semibold transition-colors ${
                mode === 'signin'
                  ? 'bg-white text-[#0B1524] shadow-xs'
                  : 'text-[#5A6577] hover:text-[#0B1524]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => resetForm('register')}
              className={`h-8 rounded-[5px] text-[12.5px] font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white text-[#0B1524] shadow-xs'
                  : 'text-[#5A6577] hover:text-[#0B1524]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-[#FEF2F2] border border-[#DC2626]/20 text-[12.5px] text-[#B91C1C] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-[12.5px] font-semibold text-[#0B1524] mb-1.5">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full h-10 px-3 text-[13.5px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] placeholder:text-[#94A3B8] focus:border-[#0F6B5C]"
                  required
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-[12.5px] font-semibold text-[#0B1524] mb-1.5">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.in"
                className="w-full h-10 px-3 text-[13.5px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] placeholder:text-[#94A3B8] focus:border-[#0F6B5C]"
                required
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-[12.5px] font-semibold text-[#0B1524] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full h-10 pl-3 pr-10 text-[13.5px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] placeholder:text-[#94A3B8] focus:border-[#0F6B5C]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0B1524]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-confirm" className="block text-[12.5px] font-semibold text-[#0B1524] mb-1.5">
                    Confirm password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-confirm"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full h-10 pl-3 pr-10 text-[13.5px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] placeholder:text-[#94A3B8] focus:border-[#0F6B5C]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0B1524]"
                    >
                      {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-dept" className="block text-[12px] font-semibold text-[#0B1524] mb-1">
                      Department (optional)
                    </label>
                    <input
                      id="auth-dept"
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Revenue / NHAI"
                      className="w-full h-9 px-3 text-[13px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] placeholder:text-[#94A3B8] focus:border-[#0F6B5C]"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-jurisdiction" className="block text-[12px] font-semibold text-[#0B1524] mb-1">
                      Jurisdiction (optional)
                    </label>
                    <input
                      id="auth-jurisdiction"
                      type="text"
                      value={jurisdiction}
                      onChange={(e) => setJurisdiction(e.target.value)}
                      placeholder="Lucknow, UP"
                      className="w-full h-9 px-3 text-[13px] bg-white border border-[#0B1524]/15 rounded-md text-[#0B1524] placeholder:text-[#94A3B8] focus:border-[#0F6B5C]"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-10 px-4 rounded-md bg-[#0B1524] hover:bg-[#162338] disabled:opacity-60 text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {submitting
                ? mode === 'signin'
                  ? 'Verifying credentials...'
                  : 'Creating account...'
                : mode === 'signin'
                ? `Sign In as ${selectedPortal.shortTitle}`
                : 'Create Portal Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 text-[11.5px] text-[#64748B] leading-relaxed">
            Accounts registered here are stored in temporary server memory for this demo session with
            salted password hashes. Use a synthetic test password rather than a personal password.
          </p>
        </div>
      </div>
    </div>
  );
};
