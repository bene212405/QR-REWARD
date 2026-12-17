import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Gift,
  Lock,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { ShopLogo } from './ShopLogo';

export function AdminPanel({ onSettingsUpdated }) {
  const [pinInput, setPinInput] = useState('');
  const [adminPin, setAdminPin] = useState(() => sessionStorage.getItem('fuzzmade_admin_pin') || '');
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState('codes');

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);

  // Order QR generator state
  const [orderNote, setOrderNote] = useState('');
  const [customerHint, setCustomerHint] = useState('');
  const [batchCount, setBatchCount] = useState(1);
  const [codeFilter, setCodeFilter] = useState('all'); // 'all' | 'active' | 'claimed'
  const [selectedCode, setSelectedCode] = useState(null);
  const [selectedQrUrl, setSelectedQrUrl] = useState('');
  const [shopQrUrl, setShopQrUrl] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [toast, setToast] = useState(null); // { type: 'ok' | 'err', text: string }

  // Customer management state
  const [searchQuery, setSearchQuery] = useState('');
  const [manualNoteByPhone, setManualNoteByPhone] = useState({});

  const showToast = (text, type = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 2800);
  };

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(null);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const fetchOverview = async (pin) => {
    setLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { 'x-admin-pin': pin },
      });
      if (res.status === 401) {
        sessionStorage.removeItem('fuzzmade_admin_pin');
        setAdminPin('');
        setAuthError('Invalid PIN!!!.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || `Server error (${res.status}). Check database setup.`);
        return;
      }
      setOverview(data);
      setSettingsForm(data.settings);
      sessionStorage.setItem('fuzzmade_admin_pin', pin);
      setAdminPin(pin);

      // Select first active code if none selected
      if (!selectedCode && data.claimCodes?.length) {
        const firstActive = data.claimCodes.find((c) => c.status === 'active') || data.claimCodes[0];
        setSelectedCode(firstActive);
      }
    } catch {
      setAuthError('Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminPin) {
      fetchOverview(adminPin);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedCode || !originUrl) return;
    const url = `${originUrl}/?claim=${encodeURIComponent(selectedCode.code)}`;
    fetch(`/api/qr?text=${encodeURIComponent(url)}`)
      .then((r) => r.json())
      .then((d) => setSelectedQrUrl(d.dataUrl || ''))
      .catch(() => {});
  }, [selectedCode, originUrl]);

  useEffect(() => {
    if (!originUrl || !adminPin) return;
    fetch(`/api/qr?text=${encodeURIComponent(originUrl)}`)
      .then((r) => r.json())
      .then((d) => setShopQrUrl(d.dataUrl || ''))
      .catch(() => {});
  }, [originUrl, adminPin]);

  const handleLogin = (e) => {
    e.preventDefault();
    fetchOverview(pinInput.trim());
  };

  const handleGenerateCode = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/codes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({ orderNote, customerHint, count: batchCount }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrderNote('');
      setCustomerHint('');
      if (data.created?.[0]) {
        setSelectedCode(data.created[0]);
      }
      showToast(`Generated ${data.created?.length || 1} claim QR code(s).`);
      fetchOverview(adminPin);
    }
  };

  const handleDeleteCode = async (code) => {
    await fetch(`/api/admin/codes/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': adminPin },
    });
    if (selectedCode?.code === code) setSelectedCode(null);
    showToast(`Deleted code ${code}.`);
    fetchOverview(adminPin);
  };

  const handleManualStamp = async (phone) => {
    const note = manualNoteByPhone[phone] || 'Online Bouquet Order';
    const res = await fetch(`/api/admin/customers/${encodeURIComponent(phone)}/stamp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({ note }),
    });
    if (res.ok) {
      const data = await res.json();
      setManualNoteByPhone((prev) => ({ ...prev, [phone]: '' }));
      showToast(
        data.referralBonus?.awarded
          ? `Added +1 stamp + Referral Bonus (+1 each with ${data.referralBonus.referrerName})!`
          : 'Added +1 flower stamp!'
      );
      fetchOverview(adminPin);
    } else {
      const err = await res.json();
      showToast(err.error || 'Could not add stamp.', 'err');
    }
  };

  const handleUndoStamp = async (phone) => {
    await fetch(`/api/admin/customers/${encodeURIComponent(phone)}/undo`, {
      method: 'POST',
      headers: { 'x-admin-pin': adminPin },
    });
    showToast('Removed last flower stamp.');
    fetchOverview(adminPin);
  };

  const handleRedeem = async (phone) => {
    if (!window.confirm('Mark this 6/6 Flower Reward as redeemed and start a fresh flower card?')) return;
    await fetch(`/api/admin/customers/${encodeURIComponent(phone)}/redeem`, {
      method: 'POST',
      headers: { 'x-admin-pin': adminPin },
    });
    showToast('Reward redeemed! Customer started a fresh flower card.');
    fetchOverview(adminPin);
  };

  const handleDeleteCustomer = async (customer) => {
    if (!window.confirm(`Remove ${customer.name} (${customer.phone}) from your loyalty list?`)) return;
    await fetch(`/api/admin/customers/${encodeURIComponent(customer.phone)}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': adminPin },
    });
    showToast(`Removed ${customer.name}.`);
    fetchOverview(adminPin);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      const data = await res.json();
      sessionStorage.setItem('fuzzmade_admin_pin', data.settings.adminPin);
      setAdminPin(data.settings.adminPin);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
      onSettingsUpdated?.();
      fetchOverview(data.settings.adminPin);
    }
  };

  const copyText = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      // ignore
    }
  };

  const downloadDataUrl = (dataUrl, filename) => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  if (!adminPin || !overview) {
    return (
      <div className="brand-card" style={{ padding: '28px 22px', maxWidth: '420px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              background: 'var(--bg-kraft)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '10px',
            }}
          >
            <Lock size={22} color="var(--espresso)" />
          </div>
          <h2 className="font-serif-brand" style={{ margin: 0, fontSize: '1.6rem' }}>
            Seller Admin Access
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--cocoa)' }}>
            Generate delivery claim QRs, stamp orders, & manage rewards.
          </p>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'grid', gap: '12px' }}>
          <input
            type="password"
            inputMode="numeric"
            placeholder="Enter Secret PIN"
            className="input-field"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            required
          />
          {authError && (
            <div style={{ fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 600 }}>{authError}</div>
          )}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Checking...' : 'Unlock Seller Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  const filteredCustomers = (overview.customers || []).filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.socialHandle || '').toLowerCase().includes(q)
    );
  });

  const claimUrl = selectedCode ? `${originUrl}/?claim=${encodeURIComponent(selectedCode.code)}` : '';
  const messengerMsg = selectedCode
    ? `Thank you for ordering from ${overview.settings.shopName}! 💐\n\nCollect your Bouquet Flower Stamp here (no app needed!):\n${claimUrl}\n\nClaim Code: ${selectedCode.code}\nCollect 5 flowers + the 6th center bloom to unlock: ${overview.settings.final6Reward}`
    : '';

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      {toast && (
        <div
          className="brand-card no-print bloom-pop"
          style={{
            padding: '11px 15px',
            background: toast.type === 'err' ? '#FDF1EF' : 'var(--sage-soft)',
            borderColor: toast.type === 'err' ? '#E0B4AE' : '#A6BA96',
            color: toast.type === 'err' ? 'var(--danger)' : '#394A2F',
            fontSize: '0.84rem',
            fontWeight: 700,
          }}
        >
          {toast.text}
        </div>
      )}

      {overview.storageMode === 'ephemeral-tmp' ? (
        <div
          className="brand-card no-print"
          style={{
            padding: '13px 16px',
            background: '#FDF1EF',
            borderColor: '#E0B4AE',
            fontSize: '0.82rem',
            color: '#7E2E26',
          }}
        >
          <strong>Temporary Storage Mode:</strong> No cloud database connected yet, so QR codes &amp; stamps cannot sync
          across requests. Add both Supabase URL &amp; Key in Vercel &rarr; <em>Settings &rarr; Environment Variables</em>,
          then click <strong>Redeploy</strong>.
          <div style={{ marginTop: '6px', fontSize: '0.76rem', opacity: 0.9 }}>
            Detected DB env vars in this build:{' '}
            <code>
              {overview.detectedDbEnvNames?.length
                ? overview.detectedDbEnvNames.join(', ')
                : 'None (Redeploy needed after saving variables)'}
            </code>
          </div>
        </div>
      ) : (
        <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <span
            className="pill-badge"
            style={{
              background: overview.storageMode !== 'local-file' ? 'var(--sage-soft)' : '#EFE7D8',
              border: '1px solid var(--kraft-border)',
              color: overview.storageMode !== 'local-file' ? 'var(--sage)' : 'var(--cocoa)',
              fontSize: '0.72rem',
            }}
          >
            {overview.storageMode === 'postgres'
              ? 'Cloud Synced (Supabase / Postgres)'
              : overview.storageMode === 'supabase-rest'
                ? 'Cloud Synced (Supabase)'
                : overview.storageMode === 'redis'
                  ? 'Cloud Synced (Redis)'
                  : 'Local File Storage (PC)'}
          </span>
        </div>
      )}

      {/* Stats Row */}
      <div
        className="no-print"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
          gap: '10px',
        }}
      >
        {[
          { label: 'Customers', value: overview.stats.totalCustomers },
          { label: 'Active Claim QRs', value: overview.stats.activeCodes },
          { label: 'Flowers Stamped', value: overview.stats.totalStampsGiven },
          { label: 'Full Bouquets (6/6)', value: overview.stats.completedBlooms },
          { label: 'Referrals', value: overview.stats.totalReferrals || 0 },
        ].map((stat) => (
          <div
            key={stat.label}
            className="brand-card"
            style={{ padding: '12px 14px', borderRadius: '16px', textAlign: 'center' }}
          >
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--espresso)' }}>{stat.value}</div>
            <div style={{ fontSize: '0.73rem', color: 'var(--cocoa)', fontWeight: 600 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Admin Sub-tabs */}
      <div className="no-print" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={tab === 'codes' ? 'btn-primary' : 'btn-outline'}
          onClick={() => setTab('codes')}
        >
          <QrCode size={16} />
          Order Claim QRs
        </button>
        <button
          type="button"
          className={tab === 'customers' ? 'btn-primary' : 'btn-outline'}
          onClick={() => setTab('customers')}
        >
          <Users size={16} />
          Customers ({overview.customers.length})
        </button>
        <button
          type="button"
          className={tab === 'settings' ? 'btn-primary' : 'btn-outline'}
          onClick={() => setTab('settings')}
        >
          <Settings size={16} />
          Shop QR & Rewards
        </button>
      </div>

      {/* TAB 1: ORDER CLAIM QRS */}
      {tab === 'codes' && (
        <div style={{ display: 'grid', gap: '16px' }}>
          <div className="brand-card no-print" style={{ padding: '20px' }}>
            <h3 className="font-serif-brand" style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
              Create One-Time Delivery Claim QR
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--cocoa)' }}>
              Generate a unique single-use QR / link per bouquet delivery so customers can claim 1 flower without cheating.
            </p>
            <form onSubmit={handleGenerateCode} style={{ display: 'grid', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                <input
                  className="input-field"
                  placeholder="Order Note (e.g. Lily Fuzzy Bouquet)"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                />
                <input
                  className="input-field"
                  placeholder="Buyer Name / IG (optional)"
                  value={customerHint}
                  onChange={(e) => setCustomerHint(e.target.value)}
                />
                <select
                  className="input-field"
                  value={batchCount}
                  onChange={(e) => setBatchCount(Number(e.target.value))}
                  aria-label="How many QR codes to generate"
                >
                  <option value={1}>1 Claim QR</option>
                  <option value={3}>3 Claim QRs (Batch)</option>
                  <option value={5}>5 Claim QRs (Batch)</option>
                  <option value={10}>10 Claim QRs (Batch)</option>
                </select>
              </div>
              <button type="submit" className="btn-sage">
                <Plus size={16} />
                Generate {batchCount > 1 ? `${batchCount} One-Time Claim QRs` : 'One-Time Claim QR'}
              </button>
            </form>
          </div>

          {/* Selected Claim QR & Printable Thank-You Slip */}
          {selectedCode && (
            <div className="brand-card print-only-slip" style={{ padding: '22px' }}>
              <div style={{ textAlign: 'center', maxWidth: '340px', margin: '0 auto' }}>
                <ShopLogo
                  shopName={overview.settings.shopName || 'FuzzMade by JY'}
                  tagline={overview.settings.tagline}
                  subTagline={overview.settings.subTagline}
                  compact
                />
                <div
                  style={{
                    margin: '12px 0 8px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: 'var(--sage)',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  Thank You for Your Order!
                </div>
                <p style={{ margin: '0 0 12px', fontSize: '0.83rem', color: 'var(--cocoa)' }}>
                  Scan this QR code to add <strong>1 Bouquet Flower Stamp</strong> to your digital loyalty card.
                </p>

                {selectedQrUrl && (
                  <img
                    src={selectedQrUrl}
                    alt={`QR code for ${selectedCode.code}`}
                    style={{
                      width: '190px',
                      height: '190px',
                      borderRadius: '16px',
                      border: '2px solid var(--kraft-border)',
                      padding: '6px',
                      background: '#FAF6EE',
                    }}
                  />
                )}

                <div style={{ marginTop: '10px', fontSize: '0.95rem', fontWeight: 800, letterSpacing: '0.08em' }}>
                  {selectedCode.code}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--cocoa)', marginTop: '3px' }}>
                  {selectedCode.orderNote}
                  {selectedCode.customerHint ? ` • For ${selectedCode.customerHint}` : ''}
                </div>
                <div
                  style={{
                    marginTop: '10px',
                    paddingTop: '10px',
                    borderTop: '1px dashed var(--kraft-border)',
                    fontSize: '0.74rem',
                    color: 'var(--cocoa)',
                  }}
                >
                  Collect 5 flowers + 6th center bloom for: <strong>{overview.settings.final6Reward}</strong>
                </div>
              </div>

              <div
                className="no-print"
                style={{
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  marginTop: '16px',
                }}
              >
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => copyText(messengerMsg, 'msg')}
                >
                  {copiedId === 'msg' ? <Check size={15} /> : <Copy size={15} />}
                  {copiedId === 'msg' ? 'Copied Message!' : 'Copy Messenger Invite'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => downloadDataUrl(selectedQrUrl, `fuzzmade-claim-${selectedCode.code}.png`)}
                >
                  <Download size={15} />
                  Download QR PNG
                </button>
                <button type="button" className="btn-outline" onClick={() => window.print()}>
                  <Printer size={15} />
                  Print Thank-You Slip
                </button>
              </div>
            </div>
          )}

          {/* Claim Codes History */}
          <div className="brand-card no-print" style={{ padding: '18px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                marginBottom: '12px',
              }}
            >
              <h4 style={{ margin: 0, fontSize: '0.96rem' }}>Recent Order Claim Codes</h4>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'Active' },
                  { id: 'claimed', label: 'Claimed' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={codeFilter === f.id ? 'btn-primary' : 'btn-outline'}
                    style={{ padding: '4px 10px', fontSize: '0.74rem', borderRadius: '999px' }}
                    onClick={() => setCodeFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gap: '8px' }}>
              {overview.claimCodes
                .filter((entry) => codeFilter === 'all' || entry.status === codeFilter)
                .map((entry) => {
                const isActive = entry.status === 'active';
                return (
                  <div
                    key={entry.code}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      background: selectedCode?.code === entry.code ? 'var(--bg-kraft)' : '#F8F4EC',
                      border: '1px solid var(--kraft-border)',
                    }}
                  >
                    <div style={{ cursor: 'pointer', flex: 1 }} onClick={() => setSelectedCode(entry)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong style={{ letterSpacing: '0.05em' }}>{entry.code}</strong>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: isActive ? 'var(--sage-soft)' : '#EAE3D8',
                            color: isActive ? 'var(--sage)' : 'var(--cocoa)',
                          }}
                        >
                          {isActive ? 'ACTIVE' : `CLAIMED (${entry.claimedByPhone})`}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--cocoa)', marginTop: '2px' }}>
                        {entry.orderNote}
                        {entry.customerHint ? ` • ${entry.customerHint}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                        onClick={() => setSelectedCode(entry)}
                      >
                        View QR
                      </button>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '6px 9px', color: 'var(--danger)' }}
                        onClick={() => handleDeleteCode(entry.code)}
                        title="Delete code"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMERS */}
      {tab === 'customers' && (
        <div className="brand-card no-print" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--taupe)' }}
              />
              <input
                className="input-field"
                style={{ paddingLeft: '36px' }}
                placeholder="Search customer name, phone, or @handle..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gap: '12px' }}>
            {filteredCustomers.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--cocoa)', padding: '18px' }}>
                No customers found.
              </div>
            )}

            {filteredCustomers.map((c) => {
              const count = c.stamps.length;
              const isFull = count >= 6;
              return (
                <div
                  key={c.phone}
                  style={{
                    background: '#F9F5ED',
                    border: `1px solid ${isFull ? 'var(--gold)' : 'var(--kraft-border)'}`,
                    borderRadius: '16px',
                    padding: '14px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1rem' }}>{c.name}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--cocoa)' }}>
                        {c.phone}
                        {c.socialHandle ? ` • ${c.socialHandle}` : ''}
                      </div>
                      {c.occasionNote && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--sage)', marginTop: '3px', fontWeight: 600 }}>
                          Note: {c.occasionNote}
                        </div>
                      )}
                      <div
                        style={{
                          display: 'flex',
                          gap: '6px',
                          flexWrap: 'wrap',
                          marginTop: '6px',
                          fontSize: '0.72rem',
                        }}
                      >
                        {c.referralCode && (
                          <span
                            style={{
                              background: '#EFE7D8',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontWeight: 600,
                              color: 'var(--cocoa)',
                            }}
                          >
                            Ref: {c.referralCode} • Invited: {c.referralCount || 0}
                          </span>
                        )}
                        {c.referredByCode && (
                          <span
                            style={{
                              background: c.referralRewarded ? 'var(--sage-soft)' : 'var(--gold-soft)',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontWeight: 600,
                              color: c.referralRewarded ? 'var(--sage)' : '#87570E',
                            }}
                          >
                            {c.referralRewarded
                              ? `Referred by ${c.referredByName || c.referredByCode} (Bonus Given)`
                              : `Referred by ${c.referredByName || c.referredByCode} (Pending 1st Order)`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          background: isFull ? 'var(--gold-soft)' : 'var(--bg-kraft)',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                        }}
                      >
                        <Sparkles size={13} />
                        {count} / 6
                      </div>
                      {c.rewardVoucher && (
                        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#9D6A1A', marginTop: '4px' }}>
                          Voucher: {c.rewardVoucher}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Stamp Controls */}
                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginTop: '12px',
                      alignItems: 'center',
                    }}
                  >
                    {!isFull ? (
                      <>
                        <input
                          className="input-field"
                          style={{ flex: '1 1 160px', padding: '8px 11px', fontSize: '0.83rem' }}
                          placeholder="Order note (optional)"
                          value={manualNoteByPhone[c.phone] || ''}
                          onChange={(e) =>
                            setManualNoteByPhone((prev) => ({ ...prev, [c.phone]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn-sage"
                          style={{ padding: '8px 13px', fontSize: '0.82rem' }}
                          onClick={() => handleManualStamp(c.phone)}
                        >
                          <Plus size={14} />
                          +1 Flower Stamp
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '9px 14px', fontSize: '0.84rem', background: '#B67721' }}
                        onClick={() => handleRedeem(c.phone)}
                      >
                        <Gift size={15} />
                        Redeem 6/6 Reward & Start New Flower
                      </button>
                    )}

                    {count > 0 && (
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '8px 11px', fontSize: '0.8rem' }}
                        onClick={() => handleUndoStamp(c.phone)}
                      >
                        <RotateCcw size={13} />
                        Undo Last
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '8px 10px', fontSize: '0.8rem', color: 'var(--danger)' }}
                      onClick={() => handleDeleteCustomer(c)}
                      title="Delete customer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SHOP QR & SETTINGS */}
      {tab === 'settings' && settingsForm && (
        <div style={{ display: 'grid', gap: '16px' }}>
          <div className="brand-card no-print" style={{ padding: '20px', textAlign: 'center' }}>
            <h3 className="font-serif-brand" style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
              General Shop Loyalty QR (For IG/FB Bio & Packaging)
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.83rem', color: 'var(--cocoa)' }}>
              Customers scan this anytime to check their Flower Loyalty Card or register with their mobile number.
            </p>
            {shopQrUrl && (
              <img
                src={shopQrUrl}
                alt="General Shop QR"
                style={{
                  width: '180px',
                  height: '180px',
                  borderRadius: '16px',
                  border: '2px solid var(--kraft-border)',
                  padding: '6px',
                  background: '#FAF6EE',
                }}
              />
            )}
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              
              <button
                type="button"
                className="btn-primary"
                onClick={() => downloadDataUrl(shopQrUrl, 'fuzzmade-shop-loyalty-qr.png')}
              >
                <Download size={15} />
                Download Shop QR PNG
              </button>
            </div>
          </div>

          <div className="brand-card no-print" style={{ padding: '20px' }}>
            <h3 className="font-serif-brand" style={{ margin: '0 0 12px', fontSize: '1.35rem' }}>
              Customize Rewards & Shop Details
            </h3>
            <form onSubmit={handleSaveSettings} style={{ display: 'grid', gap: '12px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Shop / Page Name
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.shopName || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, shopName: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                3rd Flower Mini-Perk
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.milestone3Reward}
                  onChange={(e) => setSettingsForm({ ...settingsForm, milestone3Reward: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                6th Center Bloom Reward (Grand Prize)
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.final6Reward}
                  onChange={(e) => setSettingsForm({ ...settingsForm, final6Reward: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Minimum Spend / Stamp Rule
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.minSpendNote}
                  onChange={(e) => setSettingsForm({ ...settingsForm, minSpendNote: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Facebook / Messenger Order Link (e.g. https://m.me/yourpage)
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.messengerUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, messengerUrl: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Admin PIN
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.adminPin}
                  onChange={(e) => setSettingsForm({ ...settingsForm, adminPin: e.target.value })}
                />
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  background: '#F7F2E8',
                  border: '1px solid var(--kraft-border)',
                  borderRadius: '12px',
                  padding: '10px 12px',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={settingsForm.referralEnabled !== false}
                  onChange={(e) => setSettingsForm({ ...settingsForm, referralEnabled: e.target.checked })}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--sage)' }}
                />
                <span>Enable Referral Bonus (+1 stamp each when an invited friend places their 1st order)</span>
              </label>

              <button type="submit" className="btn-primary">
                {settingsSaved ? <Check size={16} /> : null}
                {settingsSaved ? 'Settings Saved!' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
