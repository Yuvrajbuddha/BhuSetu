import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { UserRole } from '../types/bhusetu';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  designation: string;
  department: string;
  jurisdiction: string;
  phone?: string;
  authMode: 'demo' | 'credential';
}

export interface AuthPortalMeta {
  role: UserRole;
  slug: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  defaultPath: string;
  highlights: string[];
}

export const AUTH_PORTALS: AuthPortalMeta[] = [
  {
    role: 'admin',
    slug: 'national-admin',
    title: 'National Administrator',
    shortTitle: 'National Admin',
    subtitle: 'All-India land acquisition monitoring, policy oversight, and user access governance.',
    defaultPath: '/app',
    highlights: ['National analytics & state map', 'User & role access management', 'Cross-state award oversight'],
  },
  {
    role: 'state_admin',
    slug: 'state-admin',
    title: 'State Administrator',
    shortTitle: 'State Admin',
    subtitle: 'State-level coordination across districts, approvals, projects, and escalations.',
    defaultPath: '/app',
    highlights: ['District-wise progress monitoring', 'Stage & award approvals', 'State grievance oversight'],
  },
  {
    role: 'officer',
    slug: 'district-officer',
    title: 'District Land Acquisition Officer',
    shortTitle: 'District LAO',
    subtitle: 'Verify Khasra/Khata records, issue notices, assess awards, and conduct hearings.',
    defaultPath: '/app',
    highlights: ['Ownership verification queue', 'Compensation & mock receipts', '12-stage project workflow'],
  },
  {
    role: 'agency',
    slug: 'agency',
    title: 'Project Implementing Agency',
    shortTitle: 'Agency',
    subtitle: 'Submit land requirements, inspect corridor GIS readiness, and track handover timelines.',
    defaultPath: '/app',
    highlights: ['Corridor proposal submissions', 'Interactive GIS parcel map', 'Handover readiness analytics'],
  },
  {
    role: 'citizen',
    slug: 'citizen',
    title: 'Citizen / Landowner',
    shortTitle: 'Landowner',
    subtitle: 'Search your land records, track acquisition steps, check compensation, or file a grievance.',
    defaultPath: '/citizen',
    highlights: ['English & हिन्दी interface', 'Step-by-step case tracker', 'Demo receipts & grievance tracking'],
  },
];

export const PORTAL_BY_ROLE = new Map<UserRole, AuthPortalMeta>(
  AUTH_PORTALS.map((p) => [p.role, p])
);
export const PORTAL_BY_SLUG = new Map<string, AuthPortalMeta>(
  AUTH_PORTALS.map((p) => [p.slug, p])
);

interface AuthContextValue {
  user: AuthUser | null;
  permissions: string[];
  sessionId: string | null;
  expiresAt: string | null;
  serverMode: 'demo' | 'configured';
  isAuthenticated: boolean;
  hasPermission: (permission: string) => boolean;
  loginWithCredentials: (
    email: string,
    password: string,
    role?: UserRole
  ) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  registerAccount: (input: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    department?: string;
    jurisdiction?: string;
  }) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  startDemoSession: (role: UserRole) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  updateProfile: (input: {
    name: string;
    designation?: string;
    department?: string;
    jurisdiction?: string;
    phone?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Signed Authorization: Bearer token kept strictly in React memory — NEVER localStorage/sessionStorage.
  const tokenRef = useRef<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [serverMode, setServerMode] = useState<'demo' | 'configured'>('demo');

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && (data.mode === 'demo' || data.mode === 'configured')) {
          setServerMode(data.mode);
        }
      })
      .catch(() => {
        // leave default demo label if unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const clearSessionState = useCallback(() => {
    tokenRef.current = null;
    setUser(null);
    setPermissions([]);
    setSessionId(null);
    setExpiresAt(null);
  }, []);

  const applySession = useCallback(
    (data: {
      token: string;
      sessionId: string;
      expiresAt: string;
      user: AuthUser;
      permissions: string[];
    }) => {
      tokenRef.current = data.token;
      setUser(data.user);
      setPermissions(Array.isArray(data.permissions) ? data.permissions : []);
      setSessionId(data.sessionId);
      setExpiresAt(data.expiresAt);
    },
    []
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string, role?: UserRole) => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, role }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Unable to sign in.' };
        }
        applySession(data);
        return { ok: true, user: data.user as AuthUser };
      } catch {
        return { ok: false, error: 'Authentication service is temporarily unavailable.' };
      }
    },
    [applySession]
  );

  const registerAccount = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      department?: string;
      jurisdiction?: string;
    }) => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Unable to create account.' };
        }
        applySession(data);
        return { ok: true, user: data.user as AuthUser };
      } catch {
        return { ok: false, error: 'Authentication service is temporarily unavailable.' };
      }
    },
    [applySession]
  );

  const startDemoSession = useCallback(
    async (role: UserRole) => {
      try {
        const res = await fetch('/api/auth/demo-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Demo sign-in is unavailable.' };
        }
        applySession(data);
        return { ok: true, user: data.user as AuthUser };
      } catch {
        return { ok: false, error: 'Authentication service is temporarily unavailable.' };
      }
    },
    [applySession]
  );

  const refreshSession = useCallback(async () => {
    const token = tokenRef.current;
    if (!token) {
      clearSessionState();
      return false;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        clearSessionState();
        return false;
      }
      const data = await res.json();
      setUser(data.user);
      setPermissions(Array.isArray(data.permissions) ? data.permissions : []);
      setSessionId(data.sessionId);
      setExpiresAt(data.expiresAt);
      return true;
    } catch {
      return false;
    }
  }, [clearSessionState]);

  const updateProfile = useCallback(
    async (input: {
      name: string;
      designation?: string;
      department?: string;
      jurisdiction?: string;
      phone?: string;
    }) => {
      const token = tokenRef.current;
      if (!token) return { ok: false, error: 'Please sign in again.' };
      try {
        const res = await fetch('/api/auth/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(input),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Could not update profile.' };
        }
        setUser(data.user);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while updating profile.' };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    const token = tokenRef.current;
    clearSessionState();
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore network errors on logout
      }
    }
  }, [clearSessionState]);

  // Periodically check expiry so expired sessions cleanly log out
  useEffect(() => {
    if (!expiresAt) return;
    const msLeft = new Date(expiresAt).getTime() - Date.now();
    if (msLeft <= 0) {
      clearSessionState();
      return;
    }
    const timer = window.setTimeout(() => {
      clearSessionState();
    }, Math.min(msLeft, 2147483647));
    return () => window.clearTimeout(timer);
  }, [expiresAt, clearSessionState]);

  const hasPermission = useCallback(
    (permission: string) => permissions.includes(permission),
    [permissions]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      permissions,
      sessionId,
      expiresAt,
      serverMode,
      isAuthenticated: user !== null,
      hasPermission,
      loginWithCredentials,
      registerAccount,
      startDemoSession,
      updateProfile,
      refreshSession,
      logout,
    }),
    [
      user,
      permissions,
      sessionId,
      expiresAt,
      serverMode,
      hasPermission,
      loginWithCredentials,
      registerAccount,
      startDemoSession,
      updateProfile,
      refreshSession,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
