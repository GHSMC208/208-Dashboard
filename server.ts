import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createDefaultDashboardState } from './src/data/defaults.ts';
import { sanitizeDashboardState } from './src/shared/sanitizeDashboard.ts';
import type { DashboardState } from './src/types/dashboard.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Confinement base directory for runtime JSON persistence
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DASHBOARD_FILE = path.resolve(DATA_DIR, 'dashboard.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

// Session signing key (env secret or per-process ephemeral random key)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8-hour clinical shift
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: number;
}

interface ActiveSession {
  id: string;
  expiresAt: number;
}

interface LoginRateEntry {
  failures: number;
  resetAt: number;
}

const activeSessions = new Map<string, ActiveSession>();
const loginRateLimiter = new Map<string, LoginRateEntry>();

function assertConfinedPath(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Attempted filesystem access outside data directory');
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function writeJsonAtomic(filePath: string, data: unknown, mode = 0o600): void {
  assertConfinedPath(filePath);
  ensureDataDir();
  const tempPath = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  assertConfinedPath(tempPath);
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode });
  fs.renameSync(tempPath, filePath);
}

function loadDashboardFromDisk(): DashboardState {
  assertConfinedPath(DASHBOARD_FILE);
  if (!fs.existsSync(DASHBOARD_FILE)) {
    const initial = createDefaultDashboardState();
    writeJsonAtomic(DASHBOARD_FILE, initial, 0o644);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DASHBOARD_FILE, 'utf8');
    return sanitizeDashboardState(JSON.parse(raw));
  } catch {
    return createDefaultDashboardState();
  }
}

function saveDashboardToDisk(dashboard: DashboardState): DashboardState {
  const sanitized = sanitizeDashboardState(dashboard);
  writeJsonAtomic(DASHBOARD_FILE, sanitized, 0o644);
  return sanitized;
}

function getEnvPasscode(): string {
  const raw = process.env.ADMIN_PASSCODE;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : '';
}

function loadStoredAdminCredential(): StoredAdminCredential | null {
  assertConfinedPath(ADMIN_AUTH_FILE);
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as Partial<StoredAdminCredential>;
    if (
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string' &&
      parsed.salt.length >= 16 &&
      parsed.hash.length >= 64
    ) {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyAdminPassword(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > MAX_PASSWORD_LENGTH) {
    return false;
  }

  // Configured process.env.ADMIN_PASSCODE always overrides any claimed fallback hash
  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    return constantTimeStringEqual(candidate, envPasscode);
  }

  const stored = loadStoredAdminCredential();
  if (!stored) return false;

  const derivedHex = hashPasswordScrypt(candidate, stored.salt);
  const derivedBuf = Buffer.from(derivedHex, 'hex');
  const storedBuf = Buffer.from(stored.hash, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function signSessionToken(sessionId: string): string {
  const mac = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(sessionId)
    .digest('base64url');
  return `${sessionId}.${mac}`;
}

function createAdminSession(): { token: string; expiresAt: number } {
  // Prune expired sessions
  const now = Date.now();
  for (const [id, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(id);
    }
  }

  const sessionId = crypto.randomBytes(24).toString('base64url');
  const expiresAt = now + SESSION_TTL_MS;
  activeSessions.set(sessionId, { id: sessionId, expiresAt });
  return { token: signSessionToken(sessionId), expiresAt };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function verifySessionToken(token: string | null): ActiveSession | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const sessionId = token.slice(0, dotIdx);
  const providedMac = token.slice(dotIdx + 1);
  const expectedToken = signSessionToken(sessionId);
  const expectedMac = expectedToken.slice(sessionId.length + 1);

  if (!constantTimeStringEqual(providedMac, expectedMac)) return null;

  const session = activeSessions.get(sessionId);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    activeSessions.delete(sessionId);
    return null;
  }
  return session;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Admin sign-in is required to edit the dashboard.' });
    return;
  }
  next();
}

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginRateLimiter.get(clientKey);
  if (!entry || entry.resetAt <= now) {
    return { allowed: true };
  }
  if (entry.failures >= 10) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true };
}

function recordFailedLogin(clientKey: string): void {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const existing = loginRateLimiter.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    loginRateLimiter.set(clientKey, { failures: 1, resetAt: now + windowMs });
  } else {
    existing.failures += 1;
  }
}

function clearFailedLogins(clientKey: string): void {
  loginRateLimiter.delete(clientKey);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Load initial dashboard into memory and ensure file exists
  let cachedDashboard: DashboardState = loadDashboardFromDisk();

  // Public: Read-only dashboard data for all CCU ward workstations
  app.get('/api/dashboard', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ dashboard: cachedDashboard });
  });

  // Public: Check current admin authentication status and whether first-run setup is needed
  app.get('/api/auth/status', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const configuredViaEnv = Boolean(getEnvPasscode());
    const hasClaimedAdmin = Boolean(loadStoredAdminCredential());
    const needsSetup = !configuredViaEnv && !hasClaimedAdmin;
    const session = verifySessionToken(extractBearerToken(req));

    res.json({
      isAdmin: Boolean(session),
      needsSetup,
      configuredViaEnv,
      expiresAt: session?.expiresAt ?? null,
    });
  });

  // One-time first-run admin claim route (locked once claimed or if ADMIN_PASSCODE is configured)
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    if (getEnvPasscode() || loadStoredAdminCredential()) {
      res.status(409).json({ error: 'Dashboard admin access has already been configured.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      res.status(400).json({
        error: `Admin password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`,
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt);
    const credential: StoredAdminCredential = {
      salt,
      hash,
      createdAt: Date.now(),
    };

    try {
      ensureDataDir();
      assertConfinedPath(ADMIN_AUTH_FILE);
      // Atomic exclusive create ('wx') so concurrent requests cannot race
      fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(credential, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'wx',
      });
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException)?.code === 'EEXIST') {
        res.status(409).json({ error: 'Dashboard admin access has already been configured.' });
        return;
      }
      res.status(500).json({ error: 'Failed to save admin credentials.' });
      return;
    }

    const session = createAdminSession();
    res.status(201).json({
      isAdmin: true,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  // Admin sign-in route
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const clientKey = getClientKey(req);
    const rate = checkRateLimit(clientKey);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed sign-in attempts. Try again in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    const configuredViaEnv = Boolean(getEnvPasscode());
    const hasClaimedAdmin = Boolean(loadStoredAdminCredential());
    if (!configuredViaEnv && !hasClaimedAdmin) {
      res.status(409).json({
        error: 'Admin password has not been set up yet.',
        needsSetup: true,
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminPassword(password)) {
      recordFailedLogin(clientKey);
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    clearFailedLogins(clientKey);
    const session = createAdminSession();
    res.json({
      isAdmin: true,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  // Admin sign-out route (revokes token on server)
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const session = verifySessionToken(token);
    if (session) {
      activeSessions.delete(session.id);
    }
    res.json({ ok: true });
  });

  // Admin-only: Persist updated shared CCU Ward dashboard configuration
  app.put('/api/dashboard', requireAdmin, (req: Request, res: Response) => {
    const payload = req.body?.dashboard;
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.buttons)) {
      res.status(400).json({ error: 'Invalid dashboard configuration payload.' });
      return;
    }

    try {
      cachedDashboard = saveDashboardToDisk(payload);
      res.json({ dashboard: cachedDashboard });
    } catch {
      res.status(500).json({ error: 'Could not save dashboard configuration.' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CCU Ward Launcher server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CCU Ward Launcher server:', err);
  process.exit(1);
});
