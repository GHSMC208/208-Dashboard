import crypto from 'node:crypto';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import {
  claimAdminCredentialOnce,
  getStorageMode,
  loadAdminCredential,
  loadDashboard,
  saveDashboard,
  type StoredAdminCredential,
} from './storage.ts';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8-hour clinical shift
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

// Fallback random key for local dev when neither SESSION_SECRET nor ADMIN_PASSCODE is set
const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);

interface LoginRateEntry {
  failures: number;
  resetAt: number;
}

interface SessionPayload {
  sub: 'admin';
  iat: number;
  exp: number;
  jti: string;
}

const revokedTokenIds = new Map<string, number>();
const loginRateLimiter = new Map<string, LoginRateEntry>();

function getEnvPasscode(): string {
  const raw = process.env.ADMIN_PASSCODE;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : '';
}

/**
 * Derives a consistent HMAC-SHA256 signing key across Vercel serverless instances.
 * Priority:
 *  1. process.env.SESSION_SECRET (if configured)
 *  2. Key derived from process.env.ADMIN_PASSCODE (rotates automatically if passcode changes)
 *  3. Key derived from stored claimed admin hash (consistent across warm/cold instances when Redis is used)
 *  4. Per-process random fallback
 */
function getSigningKey(storedCredential: StoredAdminCredential | null): Buffer {
  const envSessionSecret = process.env.SESSION_SECRET?.trim();
  if (envSessionSecret && envSessionSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSessionSecret, 'utf8').digest();
  }

  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    return crypto
      .createHmac('sha256', 'ccu-ward-session-key-v1')
      .update(envPasscode, 'utf8')
      .digest();
  }

  if (storedCredential) {
    return crypto
      .createHmac('sha256', 'ccu-ward-claimed-session-key-v1')
      .update(`${storedCredential.salt}:${storedCredential.hash}`, 'utf8')
      .digest();
  }

  return EPHEMERAL_FALLBACK_KEY;
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyPasswordAgainstActiveCredential(
  candidate: string,
  stored: StoredAdminCredential | null
): boolean {
  if (
    typeof candidate !== 'string' ||
    candidate.length === 0 ||
    candidate.length > MAX_PASSWORD_LENGTH
  ) {
    return false;
  }

  // Configured process.env.ADMIN_PASSCODE always overrides any claimed fallback hash
  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    return constantTimeStringEqual(candidate, envPasscode);
  }

  if (!stored) return false;

  const derivedHex = hashPasswordScrypt(candidate, stored.salt);
  const derivedBuf = Buffer.from(derivedHex, 'hex');
  const storedBuf = Buffer.from(stored.hash, 'hex');
  if (derivedBuf.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}

function createSignedSessionToken(
  stored: StoredAdminCredential | null
): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payload: SessionPayload = {
    sub: 'admin',
    iat: now,
    exp: expiresAt,
    jti: crypto.randomBytes(16).toString('base64url'),
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const key = getSigningKey(stored);
  const signature = crypto
    .createHmac('sha256', key)
    .update(encodedPayload)
    .digest('base64url');

  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt,
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function pruneRevokedTokens(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokenIds.entries()) {
    if (exp <= now) {
      revokedTokenIds.delete(jti);
    }
  }
}

function verifySignedSessionToken(
  token: string | null,
  stored: StoredAdminCredential | null
): SessionPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const key = getSigningKey(stored);
  const expectedSig = crypto
    .createHmac('sha256', key)
    .update(encodedPayload)
    .digest('base64url');

  if (!constantTimeStringEqual(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as Partial<SessionPayload>;

    if (
      parsed.sub !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.jti !== 'string'
    ) {
      return null;
    }

    if (parsed.exp <= Date.now()) return null;

    pruneRevokedTokens();
    if (revokedTokenIds.has(parsed.jti)) return null;

    return {
      sub: 'admin',
      iat: parsed.iat,
      exp: parsed.exp,
      jti: parsed.jti,
    };
  } catch {
    return null;
  }
}

function getClientKey(req: Request): string {
  return req.ip || req.socket?.remoteAddress || 'unknown';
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

export function createApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);

  const MAX_BODY_BYTES = 256 * 1024;
  const jsonParser = express.json({ limit: '256kb' });
  app.use((req: Request, res: Response, next: NextFunction) => {
    // Vercel Node functions may pre-parse req.body as an object, Buffer, or JSON string
    if (Buffer.isBuffer(req.body)) {
      if (req.body.byteLength > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload is too large.' });
        return;
      }
      if (req.body.byteLength === 0) {
        req.body = {};
        next();
        return;
      }
      try {
        req.body = JSON.parse(req.body.toString('utf8'));
        next();
        return;
      } catch {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
    }

    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Request payload is too large.' });
        return;
      }
      const trimmed = req.body.trim();
      if (!trimmed) {
        req.body = {};
        next();
        return;
      }
      try {
        req.body = JSON.parse(trimmed);
        next();
        return;
      } catch {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
    }

    if (req.body && typeof req.body === 'object') {
      next();
      return;
    }

    jsonParser(req, res, next);
  });

  // Return clean JSON error on malformed JSON request bodies
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  const requireAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const stored = getEnvPasscode() ? null : await loadAdminCredential();
      const session = verifySignedSessionToken(extractBearerToken(req), stored);
      if (!session) {
        res.status(401).json({ error: 'Admin sign-in is required to edit the dashboard.' });
        return;
      }
      next();
    } catch {
      res.status(500).json({ error: 'Authentication check failed.' });
    }
  };

  // Public: Read-only dashboard data for all CCU ward workstations
  app.get('/api/dashboard', async (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const dashboard = await loadDashboard();
      res.json({ dashboard });
    } catch {
      res.status(500).json({ error: 'Could not load dashboard configuration.' });
    }
  });

  // Public: Admin auth & storage status
  app.get('/api/auth/status', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const configuredViaEnv = Boolean(getEnvPasscode());
      const stored = configuredViaEnv ? null : await loadAdminCredential();
      const needsSetup = !configuredViaEnv && !stored;
      const session = verifySignedSessionToken(extractBearerToken(req), stored);

      res.json({
        isAdmin: Boolean(session),
        needsSetup,
        configuredViaEnv,
        storageMode: getStorageMode(),
        expiresAt: session?.exp ?? null,
      });
    } catch {
      res.status(500).json({ error: 'Could not determine authentication status.' });
    }
  });

  // One-time first-run admin password claim route
  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      if (getEnvPasscode() || (await loadAdminCredential())) {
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

      const outcome = await claimAdminCredentialOnce(credential);
      if (outcome === 'exists') {
        res.status(409).json({ error: 'Dashboard admin access has already been configured.' });
        return;
      }

      const session = createSignedSessionToken(credential);
      res.status(201).json({
        isAdmin: true,
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch {
      res.status(500).json({ error: 'Failed to save admin credentials.' });
    }
  });

  // Admin sign-in route
  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const clientKey = getClientKey(req);
      const rate = checkRateLimit(clientKey);
      if (!rate.allowed) {
        res.status(429).json({
          error: `Too many failed sign-in attempts. Try again in ${rate.retryAfterSec} seconds.`,
        });
        return;
      }

      const configuredViaEnv = Boolean(getEnvPasscode());
      const stored = configuredViaEnv ? null : await loadAdminCredential();
      if (!configuredViaEnv && !stored) {
        res.status(409).json({
          error: 'Admin password has not been set up yet.',
          needsSetup: true,
        });
        return;
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (!verifyPasswordAgainstActiveCredential(password, stored)) {
        recordFailedLogin(clientKey);
        res.status(401).json({ error: 'Incorrect admin password.' });
        return;
      }

      clearFailedLogins(clientKey);
      const session = createSignedSessionToken(stored);
      res.json({
        isAdmin: true,
        token: session.token,
        expiresAt: session.expiresAt,
      });
    } catch {
      res.status(500).json({ error: 'Could not verify admin sign-in.' });
    }
  });

  // Admin sign-out route
  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    try {
      const stored = getEnvPasscode() ? null : await loadAdminCredential();
      const session = verifySignedSessionToken(extractBearerToken(req), stored);
      if (session) {
        revokedTokenIds.set(session.jti, session.exp);
      }
      res.json({ ok: true });
    } catch {
      res.json({ ok: true });
    }
  });

  // Admin-only: Persist updated shared CCU Ward dashboard configuration
  app.put('/api/dashboard', requireAdmin, async (req: Request, res: Response) => {
    const payload = req.body?.dashboard;
    if (!payload || typeof payload !== 'object' || !Array.isArray(payload.buttons)) {
      res.status(400).json({ error: 'Invalid dashboard configuration payload.' });
      return;
    }

    try {
      const saved = await saveDashboard(payload);
      res.json({ dashboard: saved });
    } catch {
      res.status(500).json({ error: 'Could not save dashboard configuration.' });
    }
  });

  // Public: Health check endpoint for Vercel & uptime verification
  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      storageMode: getStorageMode(),
    });
  });

  // Clean JSON 404 for unknown /api/* endpoints (non-/api routes pass through to SPA)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}
