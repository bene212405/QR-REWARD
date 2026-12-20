import express from 'express';
import cors from 'cors';
import QRCode from 'qrcode';
import {
  readDb,
  writeDb,
  normalizePhone,
  generateCode,
  syncCustomerValidity,
  recordAudit,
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

app.post(
  '/api/customers/lookup',
  asyncRoute(async (req, res) => {
    const { phone: rawPhone, name, socialHandle, occasionNote } = req.body || {};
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
      customer = {
        phone,
        name: String(name).trim(),
        socialHandle: String(socialHandle || '').trim(),
        occasionNote: String(occasionNote || '').trim(),
        createdAt: new Date().toISOString(),
        stamps: [],
        orders: [],
        rewardVoucher: null,
        completedFlowers: 0,
        redemptionHistory: [],
      };
      db.customers.unshift(customer);
      recordAudit(db, {
        action: 'CUSTOMER_REGISTERED',
        actor: 'customer',
        target: customer.phone,
        details: `${customer.name} (${customer.phone}) registered for a loyalty card.`,
      });
      await writeDb(db);
    } else if (name || socialHandle || occasionNote) {
      if (name && String(name).trim()) customer.name = String(name).trim();
      if (socialHandle !== undefined) customer.socialHandle = String(socialHandle).trim();
      if (occasionNote !== undefined) customer.occasionNote = String(occasionNote).trim();
      await writeDb(db);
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
    const { code: rawCode, phone: rawPhone, name, socialHandle, occasionNote } = req.body || {};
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

    let isNewCustomer = false;
    let customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      if (!name || !String(name).trim()) {
        return res.json({ needsRegistration: true, phone, code });
      }
      isNewCustomer = true;
      customer = {
        phone,
        name: String(name).trim(),
        socialHandle: String(socialHandle || '').trim(),
        occasionNote: String(occasionNote || '').trim(),
        createdAt: new Date().toISOString(),
        stamps: [],
        orders: [],
        rewardVoucher: null,
        completedFlowers: 0,
        redemptionHistory: [],
      };
      db.customers.unshift(customer);
    }

    if (customer.stamps.length >= 6) {
      return res.status(409).json({
        error:
          'Your bouquet is already complete (6/6)! Please redeem your reward voucher with FuzzMade by JY before claiming a new flower.',
        customer,
      });
    }

    customer.stamps.push({
      id: `st-${Date.now()}`,
      stampedAt: new Date().toISOString(),
      source: 'qr-claim',
      code: entry.code,
    });
    customer.lastExpiredNotice = null;

    if (customer.stamps.length >= 3 && !customer.miniRewardVoucher && !customer.miniRewardClaimed) {
      customer.miniRewardVoucher = generateCode('MINI');
    }
    if (customer.stamps.length === 6 && !customer.rewardVoucher) {
      customer.rewardVoucher = generateCode('BLOOM');
      customer.rewardEarnedAt = new Date().toISOString();
    }
    syncCustomerValidity(customer, db.settings);

    entry.status = 'claimed';
    entry.claimedByPhone = customer.phone;
    entry.claimedAt = new Date().toISOString();

    if (isNewCustomer) {
      recordAudit(db, {
        action: 'CUSTOMER_REGISTERED',
        actor: 'customer',
        target: customer.phone,
        details: `${customer.name} (${customer.phone}) registered via QR claim ${entry.code}.`,
      });
    }
    recordAudit(db, {
      action: 'QR_STAMP_CLAIMED',
      actor: 'customer',
      target: customer.phone,
      details: `${customer.name} (${customer.phone}) claimed ${entry.code} -> ${customer.stamps.length}/6.${customer.rewardVoucher ? ` Voucher unlocked: ${customer.rewardVoucher}` : ''}`,
    });

    await writeDb(db);
    res.json({
      customer,
      claimedStampNumber: customer.stamps.length,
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
    const pendingOrders = db.customers.reduce(
      (sum, c) => sum + (c.orders || []).filter((o) => !o.done).length,
      0
    );

    res.json({
      storageMode: getStorageMode(),
      detectedDbEnvNames: getDetectedDbEnvNames(),
      settings: db.settings,
      customers: db.customers,
      claimCodes: db.claimCodes,
      auditLogs: db.auditLogs || [],
      stats: {
        totalCustomers: db.customers.length,
        activeCodes: db.claimCodes.filter((c) => c.status === 'active').length,
        totalStampsGiven,
        completedBlooms,
        redeemedRewards,
        pendingOrders,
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
    if (req.body.cardValidityDays !== undefined) {
      const days = Math.max(0, Math.min(3650, Number(req.body.cardValidityDays) || 0));
      db.settings.cardValidityDays = days;
    }
    if (req.body.rewardValidityDays !== undefined) {
      const days = Math.max(0, Math.min(3650, Number(req.body.rewardValidityDays) || 0));
      db.settings.rewardValidityDays = days;
    }
    for (const c of db.customers) {
      syncCustomerValidity(c, db.settings, new Date(), db);
    }
    recordAudit(db, {
      action: 'SETTINGS_UPDATED',
      actor: 'admin',
      target: db.settings.shopName,
      details: `Updated shop/reward settings (Card validity: ${db.settings.cardValidityDays}d, Reward validity: ${db.settings.rewardValidityDays}d).`,
    });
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
        customerHint: String(customerHint).trim(),
        status: 'active',
        createdAt: new Date().toISOString(),
        claimedByPhone: null,
        claimedAt: null,
      };
      db.claimCodes.unshift(entry);
      created.push(entry);
    }

    recordAudit(db, {
      action: 'QR_CODES_GENERATED',
      actor: 'admin',
      target: created.map((c) => c.code).join(', '),
      details: `Generated ${created.length} claim QR code(s)${customerHint ? ` for ${customerHint}` : ''}.`,
    });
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
    const existing = db.claimCodes.find((c) => c.code === code);
    db.claimCodes = db.claimCodes.filter((c) => c.code !== code);
    if (existing) {
      recordAudit(db, {
        action: 'QR_CODE_DELETED',
        actor: 'admin',
        target: code,
        details: `Deleted ${existing.status} claim QR ${code}${existing.customerHint ? ` (${existing.customerHint})` : ''}.`,
      });
    }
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

    customer.stamps.push({
      id: `st-${Date.now()}`,
      stampedAt: new Date().toISOString(),
      source: 'manual',
      code: null,
    });
    customer.lastExpiredNotice = null;

    if (customer.stamps.length >= 3 && !customer.miniRewardVoucher && !customer.miniRewardClaimed) {
      customer.miniRewardVoucher = generateCode('MINI');
    }
    if (customer.stamps.length >= 3 && !customer.miniRewardVoucher && !customer.miniRewardClaimed) {
      customer.miniRewardVoucher = generateCode('MINI');
    }
    if (customer.stamps.length === 6 && !customer.rewardVoucher) {
      customer.rewardVoucher = generateCode('BLOOM');
      customer.rewardEarnedAt = new Date().toISOString();
    }
    syncCustomerValidity(customer, db.settings);
    recordAudit(db, {
      action: 'MANUAL_STAMP_ADDED',
      actor: 'admin',
      target: customer.phone,
      details: `Added +1 manual stamp to ${customer.name} (${customer.phone}) -> ${customer.stamps.length}/6.${note && note !== 'Manual Seller Stamp' ? ` Note: ${note}` : ''}${customer.rewardVoucher ? ` Voucher: ${customer.rewardVoucher}` : ''}`,
    });

    await writeDb(db);
    res.json({ customer });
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
      const removed = customer.stamps.pop();
      if (customer.stamps.length < 3) {
        customer.miniRewardClaimed = false;
        customer.miniRewardClaimedAt = null;
        customer.miniRewardVoucher = null;
      }
      if (customer.stamps.length < 6) {
        customer.rewardVoucher = null;
        customer.rewardEarnedAt = null;
        customer.rewardExpiresAt = null;
      }
      syncCustomerValidity(customer, db.settings);
      recordAudit(db, {
        action: 'STAMP_UNDONE',
        actor: 'admin',
        target: customer.phone,
        details: `Removed last stamp (${removed?.source || 'stamp'}${removed?.code ? ` ${removed.code}` : ''}) from ${customer.name} (${customer.phone}) -> ${customer.stamps.length}/6.`,
      });
      await writeDb(db);
    }
    res.json({ customer });
  })
);

app.post(
  '/api/admin/customers/:phone/claim-mini',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }
    if (customer.stamps.length < 3) {
      return res.status(400).json({ error: 'Customer has not reached 3 stamps yet.' });
    }
    if (customer.miniRewardClaimed) {
      return res.status(409).json({ error: '3rd purchase mini-freebie is already claimed on this card.' });
    }

    const miniVoucher = customer.miniRewardVoucher || generateCode('MINI');
    customer.miniRewardVoucher = miniVoucher;
    customer.miniRewardClaimed = true;
    customer.miniRewardClaimedAt = new Date().toISOString();

    recordAudit(db, {
      action: 'MINI_REWARD_CLAIMED',
      actor: 'admin',
      target: customer.phone,
      details: `${customer.name} (${customer.phone}) claimed 3rd-purchase mini-freebie "${db.settings.milestone3Reward}" (Code: ${miniVoucher}).`,
    });

    await writeDb(db);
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

    const voucher = customer.rewardVoucher || generateCode('BLOOM');
    customer.redemptionHistory = customer.redemptionHistory || [];
    customer.redemptionHistory.unshift({
      voucher,
      reward: db.settings.final6Reward,
      redeemedAt: new Date().toISOString(),
    });
    customer.completedFlowers = (customer.completedFlowers || 0) + 1;
    customer.stamps = [];
    customer.rewardVoucher = null;
    customer.rewardEarnedAt = null;
    customer.rewardExpiresAt = null;
    customer.cardExpiresAt = null;
    customer.lastExpiredNotice = null;
    customer.miniRewardClaimed = false;
    customer.miniRewardClaimedAt = null;
    customer.miniRewardVoucher = null;

    recordAudit(db, {
      action: 'REWARD_REDEEMED',
      actor: 'admin',
      target: customer.phone,
      details: `${customer.name} (${customer.phone}) redeemed 6/6 reward "${db.settings.final6Reward}" (Voucher: ${voucher}). Completed bouquets: ${customer.completedFlowers}.`,
    });

    await writeDb(db);
    res.json({ customer });
  })
);

app.post(
  '/api/admin/customers',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const { phone: rawPhone, name, socialHandle = '', occasionNote = '' } = req.body || {};
    const phone = normalizePhone(rawPhone);
    const cleanName = String(name || '').trim();

    if (!cleanName) {
      return res.status(400).json({ error: 'Customer name is required.' });
    }
    if (!phone || phone.length < 7) {
      return res.status(400).json({ error: 'Please enter a valid mobile number.' });
    }

    const db = await readDb();
    if (db.customers.some((c) => c.phone === phone)) {
      return res.status(409).json({ error: 'A customer with this mobile number already exists.' });
    }

    const customer = {
      phone,
      name: cleanName,
      socialHandle: String(socialHandle).trim(),
      occasionNote: String(occasionNote).trim(),
      createdAt: new Date().toISOString(),
      stamps: [],
      orders: [],
      rewardVoucher: null,
      completedFlowers: 0,
      redemptionHistory: [],
    };
    db.customers.unshift(customer);
    recordAudit(db, {
      action: 'CUSTOMER_REGISTERED',
      actor: 'admin',
      target: customer.phone,
      details: `Added customer ${customer.name} (${customer.phone}) from Seller Admin.`,
    });
    await writeDb(db);
    res.json({ customer });
  })
);

app.post(
  '/api/admin/customers/:phone/orders',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const { item, deadline = '' } = req.body || {};
    const cleanItem = String(item || '').trim();
    const cleanDeadline = String(deadline || '').trim();

    if (!cleanItem) {
      return res.status(400).json({ error: 'Please enter the order details.' });
    }

    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    customer.orders = customer.orders || [];
    const order = {
      id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      item: cleanItem,
      deadline: cleanDeadline,
      done: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };
    customer.orders.unshift(order);

    recordAudit(db, {
      action: 'ORDER_ADDED',
      actor: 'admin',
      target: customer.phone,
      details: `Added order "${order.item}"${order.deadline ? ` (Deadline: ${order.deadline})` : ''} for ${customer.name} (${customer.phone}).`,
    });
    await writeDb(db);
    res.json({ customer, order });
  })
);

app.patch(
  '/api/admin/customers/:phone/orders/:orderId',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const orderId = String(req.params.orderId || '').trim();
    const { done, item, deadline } = req.body || {};

    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const order = (customer.orders || []).find((o) => o.id === orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order item not found.' });
    }

    const prevDone = Boolean(order.done);
    if (item !== undefined && String(item).trim()) {
      order.item = String(item).trim();
    }
    if (deadline !== undefined) {
      order.deadline = String(deadline || '').trim();
    }
    if (done !== undefined) {
      order.done = Boolean(done);
      order.completedAt = order.done ? new Date().toISOString() : null;
      if (order.done !== prevDone) {
        recordAudit(db, {
          action: order.done ? 'ORDER_DONE' : 'ORDER_REOPENED',
          actor: 'admin',
          target: customer.phone,
          details: `${order.done ? 'Completed' : 'Reopened'} order "${order.item}" for ${customer.name} (${customer.phone}).`,
        });
      }
    }

    await writeDb(db);
    res.json({ customer, order });
  })
);

app.delete(
  '/api/admin/customers/:phone/orders/:orderId',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const phone = normalizePhone(req.params.phone);
    const orderId = String(req.params.orderId || '').trim();

    const db = await readDb();
    const customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const existing = (customer.orders || []).find((o) => o.id === orderId);
    customer.orders = (customer.orders || []).filter((o) => o.id !== orderId);
    if (existing) {
      recordAudit(db, {
        action: 'ORDER_DELETED',
        actor: 'admin',
        target: customer.phone,
        details: `Deleted order "${existing.item}" from ${customer.name} (${customer.phone}).`,
      });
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
    const existing = db.customers.find((c) => c.phone === phone);
    db.customers = db.customers.filter((c) => c.phone !== phone);
    if (existing) {
      recordAudit(db, {
        action: 'CUSTOMER_DELETED',
        actor: 'admin',
        target: existing.phone,
        details: `Deleted customer ${existing.name} (${existing.phone}) who had ${existing.stamps?.length || 0}/6 stamps.`,
      });
    }
    await writeDb(db);
    res.json({ ok: true });
  })
);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err?.message || 'Internal server error' });
});

export default app;
