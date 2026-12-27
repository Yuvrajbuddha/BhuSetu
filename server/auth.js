import crypto from 'crypto';

// Session signing secret read from env with an ephemeral in-memory random fallback.
// Never hardcoded, never written to disk.
const SESSION_SECRET =
  process.env.AUTH_SESSION_SECRET && process.env.AUTH_SESSION_SECRET.length >= 16
    ? process.env.AUTH_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export const VALID_ROLES = ['admin', 'state_admin', 'officer', 'agency', 'citizen'];

export const ROLE_META = {
  admin: {
    id: 'admin',
    slug: 'national-admin',
    label: 'National Administrator',
    shortLabel: 'National Admin',
    defaultPath: '/app',
    demoName: 'Rajeshwar Kulkarni',
    demoEmail: 'r.kulkarni@bhusetu.demo.in',
    designation: 'Joint Secretary, Land Governance',
    department: 'Ministry of Infrastructure & Land Affairs (Demo)',
    jurisdiction: 'All India · National Oversight',
  },
  state_admin: {
    id: 'state_admin',
    slug: 'state-admin',
    label: 'State Administrator',
    shortLabel: 'State Admin',
    defaultPath: '/app',
    demoName: 'Ananya Deshmukh',
    demoEmail: 'a.deshmukh@up.bhusetu.demo.in',
    designation: 'Principal Secretary, Revenue & Land',
    department: 'State Land Acquisition Cell, UP (Demo)',
    jurisdiction: 'Uttar Pradesh (All Districts)',
  },
  officer: {
    id: 'officer',
    slug: 'district-officer',
    label: 'District Land Acquisition Officer',
    shortLabel: 'District LAO',
    defaultPath: '/app',
    demoName: 'Meenakshi Srivastava',
    demoEmail: 'slao.lucknow@bhusetu.demo.in',
    designation: 'Special Land Acquisition Officer',
    department: 'District Collectorate, Lucknow',
    jurisdiction: 'Lucknow & Gorakhpur Divisions',
  },
  agency: {
    id: 'agency',
    slug: 'agency',
    label: 'Project Implementing Agency',
    shortLabel: 'Agency',
    defaultPath: '/app',
    demoName: 'Vikramaditya Singh',
    demoEmail: 'v.singh@upcorridor.demo.in',
    designation: 'Chief Project Director',
    department: 'UP Corridor Development Authority (Demo)',
    jurisdiction: 'Eastern & Central UP Corridors',
  },
  citizen: {
    id: 'citizen',
    slug: 'citizen',
    label: 'Citizen / Landowner',
    shortLabel: 'Landowner',
    defaultPath: '/citizen',
    demoName: 'Ramesh Chandra Verma',
    demoEmail: 'ramesh.verma@example.in',
    designation: 'Registered Landowner',
    department: 'Village Atrauli, Mohanlalganj',
    jurisdiction: 'Lucknow, Uttar Pradesh',
  },
};

export const ROLE_PERMISSIONS = {
  admin: [
    'dashboard:view',
    'map:view',
    'records:view',
    'records:edit',
    'projects:view',
    'projects:manage',
    'verification:view',
    'verification:manage',
    'compensation:view',
    'compensation:manage',
    'documents:view',
    'documents:manage',
    'grievances:view',
    'grievances:manage',
    'notifications:view',
    'notifications:publish',
    'reports:view',
    'users:manage',
    'settings:view',
    'citizen_portal:view',
  ],
  state_admin: [
    'dashboard:view',
    'map:view',
    'records:view',
    'records:edit',
    'projects:view',
    'projects:manage',
    'verification:view',
    'verification:manage',
    'compensation:view',
    'compensation:manage',
    'documents:view',
    'documents:manage',
    'grievances:view',
    'grievances:manage',
    'notifications:view',
    'notifications:publish',
    'reports:view',
    'settings:view',
    'citizen_portal:view',
  ],
  officer: [
    'dashboard:view',
    'map:view',
    'records:view',
    'records:edit',
    'projects:view',
    'projects:manage',
    'verification:view',
    'verification:manage',
    'compensation:view',
    'compensation:manage',
    'documents:view',
    'documents:manage',
    'grievances:view',
    'grievances:manage',
    'notifications:view',
    'notifications:publish',
    'reports:view',
    'settings:view',
    'citizen_portal:view',
  ],
  agency: [
    'dashboard:view',
    'map:view',
    'records:view',
    'projects:view',
    'projects:manage',
    'documents:view',
    'notifications:view',
    'reports:view',
    'settings:view',
  ],
  citizen: [
    'dashboard:view',
    'map:view',
    'records:view',
    'compensation:view',
    'documents:view',
    'grievances:view',
    'notifications:view',
    'settings:view',
    'citizen_portal:view',
  ],
};

// In-memory store for registered accounts (password hashes only via scrypt + random salt)
// Keys are lowercased emails. Never stores plaintext passwords.
const registeredUsers = new Map();
// Revoked token IDs (jti) so logout immediately invalidates tokens server-side.
const revokedTokenIds = new Set();
// In-memory profile overrides keyed by `${role}:${email}` for demo sessions.
const profileOverrides = new Map();

const base64UrlEncode = (str) =>
  Buffer.from(str, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

const base64UrlDecode = (str) => {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
};

const hashPassword = (password, existingSalt) => {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
};

const verifyPassword = (password, salt, storedHash) => {
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
};

const signToken = (payload) => {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  const data = `${header}.${body}`;
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  return `${data}.${sig}`;
};

const verifyToken = (token) => {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const data = `${header}.${body}`;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(base64UrlDecode(body));
    if (!payload.exp || Date.now() > payload.exp) return null;
    if (!payload.jti || revokedTokenIds.has(payload.jti)) return null;
    if (!VALID_ROLES.includes(payload.role)) return null;
    return payload;
  } catch {
    return null;
  }
};

const sanitizeText = (val, maxLen = 120) =>
  typeof val === 'string' ? val.trim().slice(0, maxLen) : '';

const isValidEmail = (email) =>
  typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

const extractBearerToken = (req) => {
  const auth = req.headers?.authorization || '';
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
};

const buildSessionResponse = (userRecord, authMode) => {
  const jti = crypto.randomBytes(12).toString('hex');
  const now = Date.now();
  const exp = now + SESSION_TTL_MS;
  const override = profileOverrides.get(`${userRecord.role}:${userRecord.email}`);
  const profile = {
    id: userRecord.id,
    email: userRecord.email,
    role: userRecord.role,
    name: override?.name || userRecord.name,
    designation: override?.designation || userRecord.designation,
    department: override?.department || userRecord.department,
    jurisdiction: override?.jurisdiction || userRecord.jurisdiction,
    phone: override?.phone || userRecord.phone || '',
    authMode,
  };
  const token = signToken({
    jti,
    sub: profile.id,
    email: profile.email,
    role: profile.role,
    authMode,
    iat: now,
    exp,
  });
  return {
    token,
    sessionId: jti,
    expiresAt: new Date(exp).toISOString(),
    user: profile,
    permissions: ROLE_PERMISSIONS[profile.role] || [],
  };
};

const readJsonBody = (req) =>
  new Promise((resolve) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        req.destroy();
        resolve({});
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });

const sendJson = (res, statusCode, data) => {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
};

const isDemoEnabled = () => process.env.BHUSETU_AUTH_MODE !== 'strict';

export const handleAuthApi = async (req, res) => {
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname;
  const method = (req.method || 'GET').toUpperCase();

  // Status endpoint
  if (pathname === '/api/auth/status' && method === 'GET') {
    return sendJson(res, 200, {
      mode: isDemoEnabled() ? 'demo' : 'configured',
      sessionTtlMinutes: Math.round(SESSION_TTL_MS / 60000),
      roles: VALID_ROLES.map((r) => ({
        id: ROLE_META[r].id,
        slug: ROLE_META[r].slug,
        label: ROLE_META[r].label,
        demoEmail: isDemoEnabled() ? ROLE_META[r].demoEmail : undefined,
      })),
    });
  }

  // Register account (scrypt password hashing with random salt)
  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await readJsonBody(req);
    const name = sanitizeText(body.name, 80);
    const email = sanitizeText(body.email, 120).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const role = sanitizeText(body.role, 32);
    const department = sanitizeText(body.department, 100);
    const jurisdiction = sanitizeText(body.jurisdiction, 100);

    if (!name || name.length < 2) {
      return sendJson(res, 400, { error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (!VALID_ROLES.includes(role)) {
      return sendJson(res, 400, { error: 'Invalid role portal selected.' });
    }
    if (password.length < 8) {
      return sendJson(res, 400, { error: 'Password must be at least 8 characters long.' });
    }
    if (registeredUsers.has(email)) {
      return sendJson(res, 409, { error: 'An account with this email already exists. Please sign in.' });
    }

    const { salt, hash } = hashPassword(password);
    const meta = ROLE_META[role];
    const user = {
      id: `USR-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
      email,
      name,
      role,
      designation: meta.label,
      department: department || meta.department,
      jurisdiction: jurisdiction || meta.jurisdiction,
      phone: '',
      salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };
    registeredUsers.set(email, user);

    return sendJson(res, 201, buildSessionResponse(user, 'credential'));
  }

  // Credential login (verifies scrypt hash with timingSafeEqual)
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await readJsonBody(req);
    const email = sanitizeText(body.email, 120).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const requestedRole = sanitizeText(body.role, 32);

    if (!isValidEmail(email)) {
      return sendJson(res, 400, { error: 'Please enter a valid email address.' });
    }
    if (!password) {
      return sendJson(res, 400, { error: 'Password is required.' });
    }
    if (requestedRole && !VALID_ROLES.includes(requestedRole)) {
      return sendJson(res, 400, { error: 'Invalid role portal selected.' });
    }

    const user = registeredUsers.get(email);
    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      return sendJson(res, 401, {
        error: isDemoEnabled()
          ? 'Invalid email or password. Register a new account or use Demo Sign-In below.'
          : 'Invalid email or password.',
      });
    }
    if (requestedRole && user.role !== requestedRole) {
      return sendJson(res, 403, {
        error: `This account is registered as ${ROLE_META[user.role].label}. Please sign in through the matching portal.`,
      });
    }

    return sendJson(res, 200, buildSessionResponse(user, 'credential'));
  }

  // Clearly labelled development Demo Session endpoint (never uses hardcoded passwords)
  if (pathname === '/api/auth/demo-session' && method === 'POST') {
    if (!isDemoEnabled()) {
      return sendJson(res, 403, { error: 'Demo authentication mode is disabled in this environment.' });
    }
    const body = await readJsonBody(req);
    const role = sanitizeText(body.role, 32);
    if (!VALID_ROLES.includes(role)) {
      return sendJson(res, 400, { error: 'Invalid role requested.' });
    }
    const meta = ROLE_META[role];
    const demoUser = {
      id: `DEMO-${role.toUpperCase()}`,
      email: meta.demoEmail,
      name: meta.demoName,
      role,
      designation: meta.designation,
      department: meta.department,
      jurisdiction: meta.jurisdiction,
      phone: '',
    };
    return sendJson(res, 200, buildSessionResponse(demoUser, 'demo'));
  }

  // Verify session
  if (pathname === '/api/auth/me' && method === 'GET') {
    const token = extractBearerToken(req);
    const payload = verifyToken(token);
    if (!payload) {
      return sendJson(res, 401, { error: 'Session is missing, expired, or invalid.' });
    }
    const registered = registeredUsers.get(payload.email);
    const meta = ROLE_META[payload.role];
    const override = profileOverrides.get(`${payload.role}:${payload.email}`);
    const baseUser = registered || {
      id: payload.sub,
      email: payload.email,
      name: meta.demoName,
      role: payload.role,
      designation: meta.designation,
      department: meta.department,
      jurisdiction: meta.jurisdiction,
      phone: '',
    };
    return sendJson(res, 200, {
      sessionId: payload.jti,
      expiresAt: new Date(payload.exp).toISOString(),
      user: {
        id: baseUser.id,
        email: baseUser.email,
        role: baseUser.role,
        name: override?.name || baseUser.name,
        designation: override?.designation || baseUser.designation,
        department: override?.department || baseUser.department,
        jurisdiction: override?.jurisdiction || baseUser.jurisdiction,
        phone: override?.phone || baseUser.phone || '',
        authMode: payload.authMode,
      },
      permissions: ROLE_PERMISSIONS[payload.role] || [],
    });
  }

  // Server-side logout (revokes token ID)
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = extractBearerToken(req);
    const payload = verifyToken(token);
    if (payload?.jti) {
      revokedTokenIds.add(payload.jti);
    }
    return sendJson(res, 200, { ok: true });
  }

  // Server-side profile update (never permits changing role or email)
  if (pathname === '/api/auth/profile' && method === 'PATCH') {
    const token = extractBearerToken(req);
    const payload = verifyToken(token);
    if (!payload) {
      return sendJson(res, 401, { error: 'Authentication required.' });
    }
    const body = await readJsonBody(req);
    const name = sanitizeText(body.name, 80);
    const department = sanitizeText(body.department, 100);
    const jurisdiction = sanitizeText(body.jurisdiction, 100);
    const designation = sanitizeText(body.designation, 80);
    const phone = sanitizeText(body.phone, 24);

    if (!name || name.length < 2) {
      return sendJson(res, 400, { error: 'Name must be at least 2 characters.' });
    }

    const key = `${payload.role}:${payload.email}`;
    const existing = profileOverrides.get(key) || {};
    const updated = {
      ...existing,
      name,
      department: department || existing.department,
      jurisdiction: jurisdiction || existing.jurisdiction,
      designation: designation || existing.designation,
      phone,
    };
    profileOverrides.set(key, updated);

    const registered = registeredUsers.get(payload.email);
    if (registered) {
      registered.name = name;
      if (department) registered.department = department;
      if (jurisdiction) registered.jurisdiction = jurisdiction;
      if (designation) registered.designation = designation;
      registered.phone = phone;
    }

    const meta = ROLE_META[payload.role];
    return sendJson(res, 200, {
      user: {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        name: updated.name,
        designation: updated.designation || meta.designation,
        department: updated.department || meta.department,
        jurisdiction: updated.jurisdiction || meta.jurisdiction,
        phone: updated.phone || '',
        authMode: payload.authMode,
      },
    });
  }

  // Server-side RBAC check
  if (pathname === '/api/auth/authorize' && method === 'GET') {
    const token = extractBearerToken(req);
    const payload = verifyToken(token);
    if (!payload) {
      return sendJson(res, 401, { authorized: false, error: 'Authentication required.' });
    }
    const perm = urlObj.searchParams.get('permission') || '';
    const perms = ROLE_PERMISSIONS[payload.role] || [];
    const authorized = perms.includes(perm);
    return sendJson(res, authorized ? 200 : 403, {
      authorized,
      role: payload.role,
      permission: perm,
    });
  }

  return sendJson(res, 404, { error: 'Auth endpoint not found.' });
};
