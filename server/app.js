import express from 'express';
import cors from 'cors';
import QRCode from 'qrcode';
import {
  readDb,
  writeDb,
  normalizePhone,
  generateCode,
  createUniqueReferralCode,
  getStorageMode,
  getDetectedDbEnvNames,
} from './store.js';

const app = express();
app.use(cors());
app.use(express.json());

function publicSettings(settings) {
  const { adminPin, ...safe } = settings;
  return safe;
}

function findReferrerByCode(db, rawReferralCode, excludePhone = '') {
  const code = String(rawReferralCode || '').trim().toUpperCase();
  if (!code) return null;
  const referrer = db.customers.find((c) => c.referralCode === code);
  if (!referrer) return null;
  if (excludePhone && referrer.phone === excludePhone) return null;
  return referrer;
}

function createCustomerRecord(db, { phone, name, socialHandle, occasionNote, rawReferralCode }) {
  const referrer =
    db.settings.referralEnabled !== false ? findReferrerByCode(db, rawReferralCode, phone) : null;
  return {
    phone,
    name: String(name).trim(),
    socialHandle: String(socialHandle || '').trim(),
    occasionNote: String(occasionNote || '').trim(),
    createdAt: new Date().toISOString(),
    referralCode: createUniqueReferralCode(db),
    referredByPhone: referrer ? referrer.phone : null,
    referredByCode: referrer ? referrer.referralCode : null,
    referredByName: referrer ? referrer.name : null,
    referralRewarded: false,
    referralRewardedAt: null,
    referralCount: 0,
    pendingReferralStamps: 0,
    stamps: [],
    rewardVoucher: null,
    completedFlowers: 0,
    redemptionHistory: [],
  };
}

function attachReferralIfEligible(db, customer, rawReferralCode) {
  if (db.settings.referralEnabled === false) return;
  if (!customer || customer.referredByPhone || customer.referralRewarded) return;
  if ((customer.stamps?.length || 0) > 0 || (customer.completedFlowers || 0) > 0) return;

  const referrer = findReferrerByCode(db, rawReferralCode, customer.phone);
  if (!referrer) return;

  customer.referredByPhone = referrer.phone;
  customer.referredByCode = referrer.referralCode;
  customer.referredByName = referrer.name;
}

function pushStampOrQueue(customer, { idPrefix = 'st', source, code = null, note }) {
  if (customer.stamps.length >= 6) {
    customer.pendingReferralStamps = (customer.pendingReferralStamps || 0) + 1;
    return false;
  }
  customer.stamps.push({
    id: `${idPrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    stampedAt: new Date().toISOString(),
    source,
    code,
    note,
  });
  if (customer.stamps.length === 6 && !customer.rewardVoucher) {
    customer.rewardVoucher = generateCode('BLOOM');
  }
  return true;
}

function processReferralBonus(db, friendCustomer, stampsBeforeFirstOrder) {
  if (db.settings.referralEnabled === false) return null;
  if (stampsBeforeFirstOrder > 0 || (friendCustomer.completedFlowers || 0) > 0) return null;
  if (!friendCustomer.referredByPhone || friendCustomer.referralRewarded) return null;

  const referrer = db.customers.find((c) => c.phone === friendCustomer.referredByPhone);
  if (!referrer || referrer.phone === friendCustomer.phone) return null;

  friendCustomer.referralRewarded = true;
  friendCustomer.referralRewardedAt = new Date().toISOString();

  pushStampOrQueue(friendCustomer, {
    idPrefix: 'st-ref-f',
    source: 'referral',
    code: referrer.referralCode,
    note: `Referral Bonus (Invited by ${referrer.name})`,
  });

  const referrerStamped = pushStampOrQueue(referrer, {
    idPrefix: 'st-ref-r',
    source: 'referral',
    code: friendCustomer.referralCode,
    note: `Referral Bonus (${friendCustomer.name} ordered!)`,
  });

  referrer.referralCount = (referrer.referralCount || 0) + 1;

  return {
    awarded: true,
    referrerName: referrer.name,
    referrerStamped,
  };
}

function asyncRoute(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const requireAdmin = asyncRoute(async (req, res, next) => {
  const pin = req.headers['x-admin-pin'];
  const db = await readDb();
  if (!pin || String(pin) !== String(db.settings.adminPin)) {
    return res.status(401).json({ error: 'Invalid admin PIN.' });
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storageMode: getStorageMode(),
    detectedDbEnvNames: getDetectedDbEnvNames(),
  });
});

app.get(
  '/api/settings',
  asyncRoute(async (_req, res) => {
    const db = await readDb();
    res.json(publicSettings(db.settings));
  })
);

app.get(
  '/api/qr',
  asyncRoute(async (req, res) => {
    const text = String(req.query.text || '').trim();
    if (!text) {
      return res.status(400).json({ error: 'Missing text query parameter.' });
    }
    const dataUrl = await QRCode.toDataURL(text, {
      width: 480,
      margin: 2,
      color: {
        dark: '#4A3B32',
        light: '#FAF6EE',
      },
    });
    res.json({ dataUrl });
  })
);

app.get(
  '/api/referrals/:code',
  asyncRoute(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const db = await readDb();
    if (db.settings.referralEnabled === false) {
      return res.status(404).json({ error: 'Referral program is currently paused.' });
    }
    const referrer = findReferrerByCode(db, code);
    if (!referrer) {
      return res.status(404).json({ error: 'Referral link not found.' });
    }
    res.json({
      valid: true,
      referralCode: referrer.referralCode,
      referrerName: referrer.name,
    });
  })
);

app.post(
  '/api/customers/lookup',
  asyncRoute(async (req, res) => {
    const { phone: rawPhone, name, socialHandle, occasionNote, referralCode } = req.body || {};
    const phone = normalizePhone(rawPhone);
    if (!phone || phone.length < 7) {
      return res.status(400).json({ error: 'Please enter a valid mobile number.' });
    }

    const db = await readDb();
    let customer = db.customers.find((c) => c.phone === phone);

    if (!customer) {
      if (!name || !String(name).trim()) {
        return res.json({ needsRegistration: true, phone });
      }
      customer = createCustomerRecord(db, {
        phone,
        name,
        socialHandle,
        occasionNote,
        rawReferralCode: referralCode,
      });
      db.customers.unshift(customer);
      await writeDb(db);
    } else {
      let dirty = false;
      if (name || socialHandle || occasionNote) {
        if (name && String(name).trim()) customer.name = String(name).trim();
        if (socialHandle !== undefined) customer.socialHandle = String(socialHandle).trim();
        if (occasionNote !== undefined) customer.occasionNote = String(occasionNote).trim();
        dirty = true;
      }
      if (referralCode && !customer.referredByPhone) {
        attachReferralIfEligible(db, customer, referralCode);
        if (customer.referredByPhone) dirty = true;
      }
      if (dirty) await writeDb(db);
    }

    res.json({ customer, settings: publicSettings(db.settings) });
  })
);

app.get(
  '/api/customers/:phone',
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Loyalty card not found.' });
    }
    res.json({ customer, settings: publicSettings(db.settings) });
  })
);

app.get(
  '/api/claim/:code',
  asyncRoute(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const db = await readDb();
    const entry = db.claimCodes.find((c) => c.code === code);
    if (!entry) {
      return res.status(404).json({ error: 'Claim code not found.' });
    }
    res.json({
      code: entry.code,
      status: entry.status,
      orderNote: entry.orderNote,
      customerHint: entry.customerHint,
      createdAt: entry.createdAt,
    });
  })
);

app.post(
  '/api/claim',
  asyncRoute(async (req, res) => {
    const { code: rawCode, phone: rawPhone, name, socialHandle, occasionNote, referralCode } = req.body || {};
    const code = String(rawCode || '').trim().toUpperCase();
    const phone = normalizePhone(rawPhone);

    if (!code) {
      return res.status(400).json({ error: 'Missing claim code.' });
    }
    if (!phone || phone.length < 7) {
      return res.status(400).json({ error: 'Please enter a valid mobile number.' });
    }

    const db = await readDb();
    const entry = db.claimCodes.find((c) => c.code === code);
    if (!entry) {
      return res.status(404).json({ error: 'Invalid claim code.' });
    }
    if (entry.status !== 'active') {
      return res.status(409).json({ error: 'This claim QR/code has already been used.' });
    }

    let customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      if (!name || !String(name).trim()) {
        return res.json({ needsRegistration: true, phone, code });
      }
      customer = createCustomerRecord(db, {
        phone,
        name,
        socialHandle,
        occasionNote,
        rawReferralCode: referralCode,
      });
      db.customers.unshift(customer);
    } else if (referralCode) {
      attachReferralIfEligible(db, customer, referralCode);
    }

    if (customer.stamps.length >= 6) {
      return res.status(409).json({
        error:
          'Your bouquet is already complete (6/6)! Please redeem your reward voucher with FuzzMade by JY before claiming a new flower.',
        customer,
      });
    }

    const stampsBefore = customer.stamps.length;
    pushStampOrQueue(customer, {
      idPrefix: 'st',
      source: 'qr-claim',
      code: entry.code,
      note: entry.orderNote || 'Online Bouquet Order',
    });

    const referralBonus = processReferralBonus(db, customer, stampsBefore);

    entry.status = 'claimed';
    entry.claimedByPhone = customer.phone;
    entry.claimedAt = new Date().toISOString();

    await writeDb(db);
    res.json({
      customer,
      claimedStampNumber: customer.stamps.length,
      referralBonus,
      settings: publicSettings(db.settings),
    });
  })
);

// Admin Routes
app.post('/api/admin/verify', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

app.get(
  '/api/admin/overview',
  requireAdmin,
  asyncRoute(async (_req, res) => {
    const db = await readDb();
    const totalStampsGiven = db.customers.reduce(
      (sum, c) => sum + c.stamps.length + (c.completedFlowers || 0) * 6,
      0
    );
    const completedBlooms = db.customers.reduce(
      (sum, c) => sum + (c.completedFlowers || 0) + (c.stamps.length >= 6 ? 1 : 0),
      0
    );
    const redeemedRewards = db.customers.reduce(
      (sum, c) => sum + (c.redemptionHistory?.length || 0),
      0
    );
    const totalReferrals = db.customers.reduce((sum, c) => sum + (c.referralCount || 0), 0);

    res.json({
      storageMode: getStorageMode(),
      detectedDbEnvNames: getDetectedDbEnvNames(),
      settings: db.settings,
      customers: db.customers,
      claimCodes: db.claimCodes,
      stats: {
        totalCustomers: db.customers.length,
        activeCodes: db.claimCodes.filter((c) => c.status === 'active').length,
        totalStampsGiven,
        completedBlooms,
        redeemedRewards,
        totalReferrals,
      },
    });
  })
);

app.put(
  '/api/admin/settings',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const db = await readDb();
    const allowed = [
      'shopName',
      'tagline',
      'subTagline',
      'milestone3Reward',
      'final6Reward',
      'minSpendNote',
      'messengerUrl',
      'adminPin',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined && String(req.body[key]).trim() !== '') {
        db.settings[key] = String(req.body[key]).trim();
      }
    }
    if (req.body.referralEnabled !== undefined) {
      db.settings.referralEnabled = Boolean(req.body.referralEnabled);
    }
    await writeDb(db);
    res.json({ settings: db.settings });
  })
);

app.post(
  '/api/admin/codes',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const { orderNote = '', customerHint = '', count = 1 } = req.body || {};
    const batchSize = Math.min(Math.max(Number(count) || 1, 1), 20);
    const db = await readDb();
    const created = [];

    for (let i = 0; i < batchSize; i++) {
      let code = generateCode('JY');
      while (db.claimCodes.some((c) => c.code === code)) {
        code = generateCode('JY');
      }
      const entry = {
        code,
        orderNote: String(orderNote).trim() || 'Online Bouquet Order',
        customerHint: String(customerHint).trim(),
        status: 'active',
        createdAt: new Date().toISOString(),
        claimedByPhone: null,
        claimedAt: null,
      };
      db.claimCodes.unshift(entry);
      created.push(entry);
    }

    await writeDb(db);
    res.json({ created });
  })
);

app.delete(
  '/api/admin/codes/:code',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const db = await readDb();
    db.claimCodes = db.claimCodes.filter((c) => c.code !== code);
    await writeDb(db);
    res.json({ ok: true });
  })
);

app.post(
  '/api/admin/customers/:phone/stamp',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const { note = 'Manual Seller Stamp' } = req.body || {};
    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }
    if (customer.stamps.length >= 6) {
      return res.status(409).json({
        error: 'Flower is already at 6/6. Redeem their reward first to start a new card.',
      });
    }

    const stampsBefore = customer.stamps.length;
    pushStampOrQueue(customer, {
      idPrefix: 'st',
      source: 'manual',
      code: null,
      note: String(note).trim() || 'Online Bouquet Order',
    });

    const referralBonus = processReferralBonus(db, customer, stampsBefore);

    await writeDb(db);
    res.json({ customer, referralBonus });
  })
);

app.post(
  '/api/admin/customers/:phone/undo',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }
    if (customer.stamps.length > 0) {
      customer.stamps.pop();
      if (customer.stamps.length < 6) {
        customer.rewardVoucher = null;
      }
      await writeDb(db);
    }
    res.json({ customer });
  })
);

app.post(
  '/api/admin/customers/:phone/redeem',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }
    if (customer.stamps.length < 6) {
      return res.status(400).json({ error: 'Customer has not completed all 6 petals yet.' });
    }

    customer.redemptionHistory = customer.redemptionHistory || [];
    customer.redemptionHistory.unshift({
      voucher: customer.rewardVoucher || generateCode('BLOOM'),
      reward: db.settings.final6Reward,
      redeemedAt: new Date().toISOString(),
    });
    customer.completedFlowers = (customer.completedFlowers || 0) + 1;
    customer.stamps = [];
    customer.rewardVoucher = null;

    // Apply any pending referral bonus stamps earned while the previous card was full (6/6)
    const pending = customer.pendingReferralStamps || 0;
    if (pending > 0) {
      const toApply = Math.min(pending, 6);
      for (let i = 0; i < toApply; i++) {
        pushStampOrQueue(customer, {
          idPrefix: 'st-ref-carry',
          source: 'referral',
          code: null,
          note: 'Carried-Over Referral Bonus Stamp',
        });
      }
      customer.pendingReferralStamps = pending - toApply;
    }

    await writeDb(db);
    res.json({ customer });
  })
);

app.delete(
  '/api/admin/customers/:phone',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const db = await readDb();
    db.customers = db.customers.filter((c) => c.phone !== phone);
    await writeDb(db);
    res.json({ ok: true });
  })
);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err?.message || 'Internal server error' });
});

export default app;
