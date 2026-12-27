import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createDefaultDashboardState } from '../data/defaults.ts';
import { sanitizeDashboardState } from '../shared/sanitizeDashboard.ts';
import type { DashboardState } from '../types/dashboard.ts';

export type StorageMode = 'redis' | 'local-file' | 'vercel-tmp';

export interface StoredAdminCredential {
  salt: string;
  hash: string;
  createdAt: number;
}

const REDIS_DASHBOARD_KEY = 'ccu_ward:dashboard:v1';
const REDIS_ADMIN_KEY = 'ccu_ward:admin_auth:v1';

function getRedisConfig(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    process.env.STORAGE_REST_API_URL ||
    ''
  ).trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    process.env.STORAGE_REST_API_TOKEN ||
    ''
  ).trim();

  if (!url || !token) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return { url: url.replace(/\/+$/, ''), token };
  } catch {
    return null;
  }
}

function resolveDataDir(): { dir: string; mode: Exclude<StorageMode, 'redis'> } {
  if (
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.VERCEL_ENV) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME)
  ) {
    return {
      dir: path.resolve(os.tmpdir(), 'ccu-ward-launcher-data'),
      mode: 'vercel-tmp',
    };
  }
  return {
    dir: path.resolve(process.cwd(), 'data'),
    mode: 'local-file',
  };
}

const { dir: DATA_DIR, mode: FILE_STORAGE_MODE } = resolveDataDir();
const DASHBOARD_FILE = path.resolve(DATA_DIR, 'dashboard.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');

function assertConfinedPath(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Attempted filesystem access outside storage directory');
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

async function redisCommand(
  config: { url: string; token: string },
  command: (string | number)[]
): Promise<unknown> {
  const res = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    throw new Error(`Redis REST request failed with status ${res.status}`);
  }
  const json = (await res.json()) as { result?: unknown; error?: string };
  if (json.error) {
    throw new Error(json.error);
  }
  return json.result;
}

export function getStorageMode(): StorageMode {
  return getRedisConfig() ? 'redis' : FILE_STORAGE_MODE;
}

export async function loadDashboard(): Promise<DashboardState> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const raw = await redisCommand(redis, ['GET', REDIS_DASHBOARD_KEY]);
      if (typeof raw === 'string' && raw.length > 0) {
        return sanitizeDashboardState(JSON.parse(raw));
      }
      const initial = createDefaultDashboardState();
      await redisCommand(redis, ['SET', REDIS_DASHBOARD_KEY, JSON.stringify(initial)]);
      return initial;
    } catch {
      return createDefaultDashboardState();
    }
  }

  assertConfinedPath(DASHBOARD_FILE);
  if (!fs.existsSync(DASHBOARD_FILE)) {
    const initial = createDefaultDashboardState();
    try {
      writeJsonAtomic(DASHBOARD_FILE, initial, 0o644);
    } catch {
      // Fall back to returning defaults in memory if disk is unavailable
    }
    return initial;
  }
  try {
    const raw = fs.readFileSync(DASHBOARD_FILE, 'utf8');
    return sanitizeDashboardState(JSON.parse(raw));
  } catch {
    return createDefaultDashboardState();
  }
}

export async function saveDashboard(dashboard: DashboardState): Promise<DashboardState> {
  const sanitized = sanitizeDashboardState(dashboard);
  const redis = getRedisConfig();
  if (redis) {
    await redisCommand(redis, ['SET', REDIS_DASHBOARD_KEY, JSON.stringify(sanitized)]);
    return sanitized;
  }

  writeJsonAtomic(DASHBOARD_FILE, sanitized, 0o644);
  return sanitized;
}

export async function loadAdminCredential(): Promise<StoredAdminCredential | null> {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const raw = await redisCommand(redis, ['GET', REDIS_ADMIN_KEY]);
      if (typeof raw !== 'string' || !raw) return null;
      const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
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

  assertConfinedPath(ADMIN_AUTH_FILE);
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const parsed = JSON.parse(
      fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')
    ) as Partial<StoredAdminCredential>;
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

/**
 * Atomically claims the initial admin credential if none exists yet.
 * Returns 'created' on success or 'exists' if already claimed.
 */
export async function claimAdminCredentialOnce(
  credential: StoredAdminCredential
): Promise<'created' | 'exists'> {
  const redis = getRedisConfig();
  if (redis) {
    // Redis SET key value NX ensures atomic one-time creation
    const result = await redisCommand(redis, [
      'SET',
      REDIS_ADMIN_KEY,
      JSON.stringify(credential),
      'NX',
    ]);
    return result === 'OK' ? 'created' : 'exists';
  }

  ensureDataDir();
  assertConfinedPath(ADMIN_AUTH_FILE);
  try {
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(credential, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
      flag: 'wx',
    });
    return 'created';
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code === 'EEXIST') {
      return 'exists';
    }
    throw err;
  }
}
