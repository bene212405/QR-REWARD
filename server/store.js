import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_DATA_DIR = path.join(__dirname, '..', 'data');
const LOCAL_DB_PATH = path.join(LOCAL_DATA_DIR, 'db.json');
const TMP_DB_PATH = '/tmp/fuzzmade-db.json';
const REDIS_KEY = 'fuzzmade:loyalty:db';

const DEFAULT_DB = {
  settings: {
    shopName: 'FuzzMade by J&Y',
    tagline: 'MADE BY HANDS, INSPIRED BY HEARTS.',
    subTagline: 'Handcrafted Happiness in Every Twist',
    milestone3Reward: 'Free Personalized Message Card or Ribbon Upgrade',
    final6Reward: '20% OFF Your Next Bouquet or Free Mini Fuzzy Stem',
    minSpendNote: '1 petal stamp per bouquet order (min. ₱350)',
    messengerUrl: 'https://m.me/',
    adminPin: '1234',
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

function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

export function getStorageMode() {
  if (getRedisConfig()) return 'redis';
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

async function redisCommand(commandArgs) {
  const cfg = getRedisConfig();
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

export async function readDb() {
  if (getRedisConfig()) {
    const data = await redisCommand(['GET', REDIS_KEY]);
    if (!data?.result) {
      await writeDb(structuredClone(DEFAULT_DB));
      return structuredClone(DEFAULT_DB);
    }
    return JSON.parse(data.result);
  }

  const dbPath = ensureFileDb();
  const raw = fs.readFileSync(dbPath, 'utf-8');
  return JSON.parse(raw);
}

export async function writeDb(db) {
  if (getRedisConfig()) {
    await redisCommand(['SET', REDIS_KEY, JSON.stringify(db)]);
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
