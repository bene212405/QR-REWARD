import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Redis from 'ioredis';
import pg from 'pg';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_DATA_DIR = path.join(__dirname, '..', 'data');
const LOCAL_DB_PATH = path.join(LOCAL_DATA_DIR, 'db.json');
const TMP_DB_PATH = '/tmp/fuzzmade-db.json';
const REDIS_KEY = 'fuzzmade:loyalty:db';
const PG_ROW_ID = 'main';

let redisClient = null;
let pgPool = null;
let pgTableReady = false;

const DEFAULT_DB = {
  settings: {
    shopName: 'FuzzMade by JY',
    tagline: 'MADE BY HANDS, INSPIRED BY HEARTS.',
    subTagline: 'Handcrafted Happiness in Every Twist',
    milestone3Reward: 'Free 1 Mini Bouquet',
    final6Reward: 'Free 1 Flower Bouquet',
    minSpendNote: '1 flower stamp per bouquet order (min. ₱270)',
    messengerUrl: 'https://www.facebook.com/profile.php?id=61582810424688',
    cardValidityDays: 365,
    rewardValidityDays: 90,
    adminPin: '0827',
  },
  customers: [],
  claimCodes: [],
  auditLogs: [],
};

function getPostgresUrl() {
  const direct =
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL;
  if (direct) return direct;

  for (const key of Object.keys(process.env)) {
    if (
      (key.endsWith('_POSTGRES_URL') || key.endsWith('_DATABASE_URL')) &&
      process.env[key] &&
      !key.endsWith('_NO_SSL')
    ) {
      return process.env[key];
    }
  }
  return null;
}

function getPgPool() {
  const url = getPostgresUrl();
  if (!url) return null;
  if (!pgPool) {
    const isLocal = url.includes('localhost') || url.includes('127.0.0.1');
    pgPool = new Pool({
      connectionString: url,
      max: 3,
      ssl: isLocal ? false : { rejectUnauthorized: false },
    });
  }
  return pgPool;
}

async function ensurePgTable(pool) {
  if (pgTableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS fuzzmade_state (
      id TEXT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  pgTableReady = true;
}

function getSupabaseRestConfig() {
  const envKeys = Object.keys(process.env);
  const urlKey =
    ['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'VITE_SUPABASE_URL'].find(
      (k) => process.env[k] && String(process.env[k]).trim()
    ) ||
    envKeys.find(
      (k) => k.endsWith('SUPABASE_URL') && process.env[k] && String(process.env[k]).trim()
    );

  const keyKey =
    [
      'SUPABASE_SERVICE_ROLE_KEY',
      'SUPABASE_SECRET_KEY',
      'SUPABASE_ANON_KEY',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'VITE_SUPABASE_ANON_KEY',
      'SUPABASE_PUBLISHABLE_DEFAULT_KEY',
      'SUPABASE_PUBLISHABLE_KEY',
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY',
      'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      'VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY',
      'VITE_SUPABASE_PUBLISHABLE_KEY',
    ].find((k) => process.env[k] && String(process.env[k]).trim()) ||
    envKeys.find(
      (k) =>
        k.includes('SUPABASE') &&
        k.endsWith('_KEY') &&
        process.env[k] &&
        String(process.env[k]).trim()
    );

  if (urlKey && keyKey) {
    return {
      url: String(process.env[urlKey]).trim().replace(/\/$/, ''),
      key: String(process.env[keyKey]).trim(),
    };
  }
  return null;
}

export function getDetectedDbEnvNames() {
  return Object.keys(process.env)
    .filter((k) =>
      /(SUPABASE|POSTGRES|DATABASE_URL|REDIS|KV_REST|KV_URL)/i.test(k) &&
      Boolean(process.env[k] && String(process.env[k]).trim())
    )
    .sort();
}

function getRestRedisConfig() {
  const exactUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const exactToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (exactUrl && exactToken) {
    return { url: exactUrl.replace(/\/$/, ''), token: exactToken };
  }

  for (const key of Object.keys(process.env)) {
    if (key.endsWith('_REST_API_URL') || key.endsWith('_REDIS_REST_URL')) {
      const tokenKey = key.replace(/_URL$/, '_TOKEN');
      const url = process.env[key];
      const token = process.env[tokenKey];
      if (url && token) {
        return { url: url.replace(/\/$/, ''), token };
      }
    }
  }

  return null;
}

function getTcpRedisUrl() {
  if (process.env.REDIS_URL) return process.env.REDIS_URL;
  if (process.env.KV_URL) return process.env.KV_URL;
  for (const key of Object.keys(process.env)) {
    if ((key.endsWith('_REDIS_URL') || key.endsWith('_KV_URL')) && process.env[key]) {
      const val = process.env[key];
      if (val.startsWith('redis://') || val.startsWith('rediss://')) {
        return val;
      }
    }
  }
  return null;
}

function getTcpRedisClient() {
  const url = getTcpRedisUrl();
  if (!url) return null;
  if (!redisClient) {
    redisClient = new Redis(url, {
      maxRetriesPerRequest: 2,
      connectTimeout: 5000,
    });
  }
  return redisClient;
}

export function getStorageMode() {
  if (getPostgresUrl()) return 'postgres';
  if (getSupabaseRestConfig()) return 'supabase-rest';
  if (getRestRedisConfig() || getTcpRedisUrl()) return 'redis';
  if (process.env.VERCEL) return 'ephemeral-tmp';
  return 'local-file';
}

function getFileDbPath() {
  if (process.env.VERCEL) return TMP_DB_PATH;
  return LOCAL_DB_PATH;
}

function ensureFileDb() {
  const dbPath = getFileDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
  }
  return dbPath;
}

async function redisRestCommand(commandArgs) {
  const cfg = getRestRedisConfig();
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commandArgs),
  });
  if (!res.ok) {
    throw new Error(`Redis REST error: ${res.status}`);
  }
  return res.json();
}

function getSupabaseHeaders(key, extra = {}) {
  const headers = {
    apikey: key,
    ...extra,
  };
  // Legacy anon/service_role keys are JWTs (eyJ...); new sb_publishable_/sb_secret_ keys must NOT be sent as Bearer JWTs.
  if (key.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function readRawDb() {
  const pool = getPgPool();
  if (pool) {
    await ensurePgTable(pool);
    const result = await pool.query('SELECT data FROM fuzzmade_state WHERE id = $1', [PG_ROW_ID]);
    if (result.rows.length === 0) {
      const initial = structuredClone(DEFAULT_DB);
      await writeDb(initial);
      return initial;
    }
    return result.rows[0].data;
  }

  const sb = getSupabaseRestConfig();
  if (sb) {
    const res = await fetch(
      `${sb.url}/rest/v1/fuzzmade_state?id=eq.${encodeURIComponent(PG_ROW_ID)}&select=data`,
      {
        headers: getSupabaseHeaders(sb.key),
      }
    );
    if (!res.ok) {
      const msg = await res.text();
      if (msg.includes('PGRST205') || msg.includes('42P01') || msg.includes('Could not find the table')) {
        throw new Error(
          `Table "fuzzmade_state" not found at ${sb.url}. Run supabase-setup.sql in that project's SQL Editor (Details: ${msg})`
        );
      }
      throw new Error(`Supabase REST error (${res.status}) at ${sb.url}: ${msg}`);
    }
    const rows = await res.json();
    if (!rows.length) {
      const initial = structuredClone(DEFAULT_DB);
      await writeDb(initial);
      return initial;
    }
    return rows[0].data;
  }

  if (getRestRedisConfig()) {
    const data = await redisRestCommand(['GET', REDIS_KEY]);
    if (!data?.result) {
      await writeDb(structuredClone(DEFAULT_DB));
      return structuredClone(DEFAULT_DB);
    }
    return JSON.parse(data.result);
  }

  const tcp = getTcpRedisClient();
  if (tcp) {
    const raw = await tcp.get(REDIS_KEY);
    if (!raw) {
      await writeDb(structuredClone(DEFAULT_DB));
      return structuredClone(DEFAULT_DB);
    }
    return JSON.parse(raw);
  }

  const dbPath = ensureFileDb();
  const raw = fs.readFileSync(dbPath, 'utf-8');
  return JSON.parse(raw);
}

const DAY_MS = 86400000;
const MAX_AUDIT_LOGS = 500;

export function recordAudit(db, { action, actor = 'system', target = '', details = '' }) {
  if (!Array.isArray(db.auditLogs)) {
    db.auditLogs = [];
  }
  db.auditLogs.unshift({
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    action: String(action || 'EVENT'),
    actor: String(actor || 'system'),
    target: String(target || ''),
    details: String(details || ''),
  });
  if (db.auditLogs.length > MAX_AUDIT_LOGS) {
    db.auditLogs.length = MAX_AUDIT_LOGS;
  }
}

export function syncCustomerValidity(customer, settings, now = new Date(), dbForAudit = null) {
  let changed = false;
  const cardDays = Number(settings?.cardValidityDays ?? 365);
  const rewardDays = Number(settings?.rewardValidityDays ?? 90);
  const stamps = customer.stamps || [];

  if (stamps.length >= 3 && !customer.miniRewardVoucher && !customer.miniRewardClaimed) {
    customer.miniRewardVoucher = generateCode('MINI');
    changed = true;
  }
  if (stamps.length < 3 && (customer.miniRewardClaimed || customer.miniRewardClaimedAt || customer.miniRewardVoucher)) {
    customer.miniRewardClaimed = false;
    customer.miniRewardClaimedAt = null;
    customer.miniRewardVoucher = null;
    changed = true;
  }

  if (stamps.length >= 6) {
    if (customer.cardExpiresAt) {
      customer.cardExpiresAt = null;
      changed = true;
    }
    const earnedAtIso = customer.rewardEarnedAt || stamps[stamps.length - 1]?.stampedAt || now.toISOString();
    if (!customer.rewardEarnedAt) {
      customer.rewardEarnedAt = earnedAtIso;
      changed = true;
    }

    if (rewardDays > 0) {
      const targetExpires = new Date(new Date(earnedAtIso).getTime() + rewardDays * DAY_MS).toISOString();
      if (customer.rewardExpiresAt !== targetExpires) {
        customer.rewardExpiresAt = targetExpires;
        changed = true;
      }
      if (now.getTime() > new Date(customer.rewardExpiresAt).getTime()) {
        customer.lastExpiredNotice = {
          type: 'reward',
          voucher: customer.rewardVoucher || null,
          expiredAt: customer.rewardExpiresAt,
        };
        if (dbForAudit) {
          recordAudit(dbForAudit, {
            action: 'REWARD_EXPIRED',
            actor: 'system',
            target: customer.phone,
            details: `${customer.name} (${customer.phone}) 6/6 reward voucher ${customer.rewardVoucher || ''} expired and card reset.`,
          });
        }
        customer.stamps = [];
        customer.rewardVoucher = null;
        customer.rewardEarnedAt = null;
        customer.rewardExpiresAt = null;
        customer.miniRewardClaimed = false;
        customer.miniRewardClaimedAt = null;
        customer.miniRewardVoucher = null;
        changed = true;
      }
    } else if (customer.rewardExpiresAt) {
      customer.rewardExpiresAt = null;
      changed = true;
    }
  } else if (stamps.length > 0) {
    if (customer.rewardEarnedAt || customer.rewardExpiresAt) {
      customer.rewardEarnedAt = null;
      customer.rewardExpiresAt = null;
      changed = true;
    }
    const lastStampIso = stamps[stamps.length - 1]?.stampedAt || now.toISOString();
    if (cardDays > 0) {
      const targetCardExpires = new Date(new Date(lastStampIso).getTime() + cardDays * DAY_MS).toISOString();
      if (customer.cardExpiresAt !== targetCardExpires) {
        customer.cardExpiresAt = targetCardExpires;
        changed = true;
      }
      if (now.getTime() > new Date(customer.cardExpiresAt).getTime()) {
        customer.lastExpiredNotice = {
          type: 'card',
          expiredCount: stamps.length,
          expiredAt: customer.cardExpiresAt,
        };
        if (dbForAudit) {
          recordAudit(dbForAudit, {
            action: 'CARD_EXPIRED',
            actor: 'system',
            target: customer.phone,
            details: `${customer.name} (${customer.phone}) ${stamps.length}/6 card expired due to inactivity and reset.`,
          });
        }
        customer.stamps = [];
        customer.cardExpiresAt = null;
        customer.rewardVoucher = null;
        customer.miniRewardClaimed = false;
        customer.miniRewardClaimedAt = null;
        customer.miniRewardVoucher = null;
        changed = true;
      }
    } else if (customer.cardExpiresAt) {
      customer.cardExpiresAt = null;
      changed = true;
    }
  } else {
    if (customer.cardExpiresAt || customer.rewardExpiresAt || customer.rewardEarnedAt) {
      customer.cardExpiresAt = null;
      customer.rewardExpiresAt = null;
      customer.rewardEarnedAt = null;
      changed = true;
    }
  }

  return changed;
}

export async function readDb() {
  const db = await readRawDb();
  let changed = false;

  if (db?.settings?.shopName === 'FuzzMade by J&Y') {
    db.settings.shopName = 'FuzzMade by JY';
    changed = true;
  }
  if (db?.settings && db.settings.cardValidityDays === undefined) {
    db.settings.cardValidityDays = 365;
    changed = true;
  }
  if (db?.settings && db.settings.rewardValidityDays === undefined) {
    db.settings.rewardValidityDays = 90;
    changed = true;
  }
  if (db && !Array.isArray(db.auditLogs)) {
    db.auditLogs = [];
    changed = true;
  }
  if (Array.isArray(db?.customers)) {
    const now = new Date();
    for (const c of db.customers) {
      if (!Array.isArray(c.orders)) {
        c.orders = [];
        changed = true;
      }
      if (syncCustomerValidity(c, db.settings, now, db)) {
        changed = true;
      }
    }
  }

  if (changed) {
    await writeDb(db);
  }
  return db;
}

export async function writeDb(db) {
  const pool = getPgPool();
  if (pool) {
    await ensurePgTable(pool);
    await pool.query(
      `INSERT INTO fuzzmade_state (id, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      [PG_ROW_ID, JSON.stringify(db)]
    );
    return;
  }

  const sb = getSupabaseRestConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/fuzzmade_state?on_conflict=id`, {
      method: 'POST',
      headers: getSupabaseHeaders(sb.key, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      }),
      body: JSON.stringify({
        id: PG_ROW_ID,
        data: db,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Supabase write error (${res.status}): ${msg}`);
    }
    return;
  }

  if (getRestRedisConfig()) {
    await redisRestCommand(['SET', REDIS_KEY, JSON.stringify(db)]);
    return;
  }

  const tcp = getTcpRedisClient();
  if (tcp) {
    await tcp.set(REDIS_KEY, JSON.stringify(db));
    return;
  }

  const dbPath = ensureFileDb();
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
}

export function normalizePhone(input) {
  if (!input) return '';
  let cleaned = String(input).trim().replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+63')) {
    cleaned = '0' + cleaned.slice(3);
  } else if (cleaned.startsWith('63') && cleaned.length >= 11) {
    cleaned = '0' + cleaned.slice(2);
  }
  return cleaned;
}

export function generateCode(prefix = 'JY') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}
