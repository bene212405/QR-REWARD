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
    shopName: 'FuzzMade by J&Y',
    tagline: 'MADE BY HANDS, INSPIRED BY HEARTS.',
    subTagline: 'Handcrafted Happiness in Every Twist',
    milestone3Reward: 'Free Personalized Message Card or Ribbon Upgrade',
    final6Reward: '+1 Flower Bouquet',
    minSpendNote: '1 flower stamp per bouquet order (min. ₱270)',
    messengerUrl: 'https://www.facebook.com/profile.php?id=61582810424688',
    adminPin: '0827',
  },
  customers: [
    {
      phone: '09171234567',
      name: 'Sample Customer (Mia)',
      socialHandle: '@mia.flores',
      occasionNote: 'Anniversary: Oct 14',
      createdAt: new Date().toISOString(),
      stamps: [
        {
          id: 'st-demo-1',
          stampedAt: new Date(Date.now() - 86400000 * 14).toISOString(),
          source: 'qr-claim',
          code: 'JY-SAMPLE1',
          note: 'White Lily Fuzzy Bouquet',
        },
        {
          id: 'st-demo-2',
          stampedAt: new Date(Date.now() - 86400000 * 7).toISOString(),
          source: 'qr-claim',
          code: 'JY-SAMPLE2',
          note: 'Pastel Tulip Wrap',
        },
        {
          id: 'st-demo-3',
          stampedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
          source: 'manual',
          code: null,
          note: 'Birthday Mini Bouquet',
        },
      ],
      rewardVoucher: null,
      completedFlowers: 0,
      redemptionHistory: [],
    },
  ],
  claimCodes: [
    {
      code: 'JY-BLOOM1',
      orderNote: 'Demo Order — Lily Bouquet',
      customerHint: '',
      status: 'active',
      createdAt: new Date().toISOString(),
      claimedByPhone: null,
      claimedAt: null,
    },
  ],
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

export async function readDb() {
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
