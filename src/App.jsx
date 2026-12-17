import React, { useEffect, useState } from 'react';
import { ArrowLeft, Flower2, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { ShopLogo } from './components/ShopLogo';
import { FlowerLoyaltyCard } from './components/FlowerLoyaltyCard';
import { AdminPanel } from './components/AdminPanel';

export default function App() {
  const [view, setView] = useState('customer'); // 'customer' | 'admin'
  const [settings, setSettings] = useState({
    shopName: 'FuzzMade by J&Y',
    tagline: 'MADE BY HANDS, INSPIRED BY HEARTS.',
    subTagline: 'Handcrafted Happiness in Every Twist',
    milestone3Reward: 'Free Personalized Message Card or Ribbon Upgrade',
    final6Reward: '20% OFF Your Next Bouquet or Free Mini Fuzzy Stem',
    minSpendNote: '1 petal stamp per bouquet order (min. ₱350)',
    messengerUrl: 'https://m.me/',
  });

  // Claim QR state from ?claim=CODE
  const [claimCode, setClaimCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('claim') || '').trim().toUpperCase();
  });
  const [claimInfo, setClaimInfo] = useState(null);
  const [claimError, setClaimError] = useState('');
  const [claimSuccessMsg, setClaimSuccessMsg] = useState('');

  // Customer form & active card state
  const [phone, setPhone] = useState(() => localStorage.getItem('fuzzmade_phone') || '');
  const [name, setName] = useState('');
  const [socialHandle, setSocialHandle] = useState('');
  const [occasionNote, setOccasionNote] = useState('');
  const [needsRegistration, setNeedsRegistration] = useState(false);

  const [customer, setCustomer] = useState(null);
  const [justStampedIndex, setJustStampedIndex] = useState(null);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
      }
    } catch {
      // keep default settings if offline
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  // Load saved customer automatically if not claiming a new code
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlPhone = params.get('phone');
    const savedPhone = urlPhone || localStorage.getItem('fuzzmade_phone');
    if (savedPhone && !claimCode) {
      fetch(`/api/customers/${encodeURIComponent(savedPhone)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.customer) {
            setCustomer(data.customer);
            setPhone(data.customer.phone);
          }
        })
        .catch(() => {});
    }
  }, [claimCode]);

  // Check ?claim=CODE metadata
  useEffect(() => {
    if (!claimCode) {
      setClaimInfo(null);
      return;
    }
    setClaimError('');
    fetch(`/api/claim/${encodeURIComponent(claimCode)}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) {
          setClaimError(data.error || 'Invalid claim code.');
          setClaimInfo(null);
        } else {
          setClaimInfo(data);
          if (data.status !== 'active') {
            setClaimError('This QR / claim code has already been claimed.');
          }
        }
      })
      .catch(() => setClaimError('Unable to verify claim code.'));
  }, [claimCode]);

  const handleLookupOrClaim = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      if (claimCode && claimInfo?.status === 'active') {
        const res = await fetch('/api/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: claimCode,
            phone,
            name: needsRegistration ? name : undefined,
            socialHandle: needsRegistration ? socialHandle : undefined,
            occasionNote: needsRegistration ? occasionNote : undefined,
          }),
        });
        const data = await res.json();

        if (data.needsRegistration) {
          setNeedsRegistration(true);
          setSubmitting(false);
          return;
        }
        if (!res.ok) {
          setFormError(data.error || 'Could not claim stamp.');
          if (data.customer) {
            setCustomer(data.customer);
          }
          setSubmitting(false);
          return;
        }

        localStorage.setItem('fuzzmade_phone', data.customer.phone);
        setCustomer(data.customer);
        setJustStampedIndex(data.claimedStampNumber - 1);
        setClaimSuccessMsg(
          data.claimedStampNumber === 6
            ? 'Center Bloom #6 unlocked! Your full flower reward is ready!'
            : `Petal #${data.claimedStampNumber} added to your flower card!`
        );
        setClaimCode('');
        setClaimInfo(null);
        setNeedsRegistration(false);
        window.history.replaceState({}, '', '/');
      } else {
        const res = await fetch('/api/customers/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone,
            name: needsRegistration ? name : undefined,
            socialHandle: needsRegistration ? socialHandle : undefined,
            occasionNote: needsRegistration ? occasionNote : undefined,
          }),
        });
        const data = await res.json();
        if (data.needsRegistration) {
          setNeedsRegistration(true);
          setSubmitting(false);
          return;
        }
        if (!res.ok) {
          setFormError(data.error || 'Could not load card.');
          setSubmitting(false);
          return;
        }
        localStorage.setItem('fuzzmade_phone', data.customer.phone);
        setCustomer(data.customer);
        setNeedsRegistration(false);
      }
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchAccount = () => {
    localStorage.removeItem('fuzzmade_phone');
    setCustomer(null);
    setNeedsRegistration(false);
    setClaimSuccessMsg('');
    setJustStampedIndex(null);
  };

  const openDemoCustomer = async () => {
    setPhone('09171234567');
    setFormError('');
    const res = await fetch('/api/customers/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '09171234567' }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.customer) {
        localStorage.setItem('fuzzmade_phone', data.customer.phone);
        setCustomer(data.customer);
      }
    }
  };

  return (
    <div style={{ maxWidth: '580px', margin: '0 auto', padding: '18px 16px 48px' }}>
      {/* Top Navigation */}
      <header
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
          gap: '8px',
        }}
      >
        <button
          type="button"
          className={view === 'customer' ? 'btn-primary' : 'btn-outline'}
          style={{ padding: '7px 13px', fontSize: '0.8rem', borderRadius: '999px' }}
          onClick={() => setView('customer')}
        >
          <Flower2 size={14} />
          Loyalty Card
        </button>
        <button
          type="button"
          className={view === 'admin' ? 'btn-primary' : 'btn-outline'}
          style={{ padding: '7px 13px', fontSize: '0.8rem', borderRadius: '999px' }}
          onClick={() => setView('admin')}
        >
          <ShieldCheck size={14} />
          Seller Admin
        </button>
      </header>

      {/* Brand Header */}
      <div className="no-print" style={{ marginBottom: '18px' }}>
        <ShopLogo
          shopName={settings.shopName}
          tagline={settings.tagline}
          subTagline={settings.subTagline}
        />
      </div>

      {view === 'admin' ? (
        <AdminPanel onSettingsUpdated={loadSettings} />
      ) : (
        <main style={{ display: 'grid', gap: '16px' }}>
          {/* Claim Banner when arriving via Order QR */}
          {claimCode && (
            <div
              className="brand-card"
              style={{
                padding: '16px 18px',
                background: claimError ? '#FDF1EF' : 'var(--sage-soft)',
                borderColor: claimError ? '#E0B4AE' : '#A9BD9A',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.95rem' }}>
                <QrCode size={18} color={claimError ? 'var(--danger)' : 'var(--sage)'} />
                {claimError ? 'Claim QR Issue' : `Claim 1 Flower Petal (${claimCode})`}
              </div>
              {claimError ? (
                <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--danger)' }}>{claimError}</p>
              ) : (
                <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--espresso)' }}>
                  Order: <strong>{claimInfo?.orderNote || 'Bouquet Order'}</strong>. Enter your mobile number below to
                  stamp your petal!
                </p>
              )}
            </div>
          )}

          {/* Success Toast after claiming */}
          {claimSuccessMsg && (
            <div
              className="brand-card bloom-pop"
              style={{
                padding: '14px 16px',
                background: 'var(--gold-soft)',
                borderColor: 'var(--gold)',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontWeight: 700,
                fontSize: '0.9rem',
                color: '#734B0B',
              }}
            >
              <Sparkles size={18} />
              <span>{claimSuccessMsg}</span>
            </div>
          )}

          {/* Customer View: Either Active Card or Lookup/Claim Form */}
          {customer && !claimCode ? (
            <>
              <FlowerLoyaltyCard
                customer={customer}
                settings={settings}
                justStampedIndex={justStampedIndex}
              />

              <div style={{ textAlign: 'center' }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ fontSize: '0.8rem' }}
                  onClick={handleSwitchAccount}
                >
                  <ArrowLeft size={14} />
                  Switch Mobile Number / Open Another Card
                </button>
              </div>
            </>
          ) : (
            <div className="brand-card" style={{ padding: '24px 20px' }}>
              <h2 className="font-serif-brand" style={{ margin: '0 0 4px', fontSize: '1.55rem' }}>
                {claimCode && claimInfo?.status === 'active'
                  ? needsRegistration
                    ? 'Create Your Card & Claim Petal'
                    : 'Claim Your Flower Petal'
                  : needsRegistration
                    ? 'Create Your Flower Loyalty Card'
                    : 'Open Your Loyalty Card'}
              </h2>
              <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: 'var(--cocoa)' }}>
                {needsRegistration
                  ? "Looks like it's your first time! Enter your name to start your 6-petal flower card."
                  : 'Enter your mobile number to view your flower petals or claim an order stamp.'}
              </p>

              <form onSubmit={handleLookupOrClaim} style={{ display: 'grid', gap: '12px' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  Mobile Number
                  <input
                    type="tel"
                    className="input-field"
                    style={{ marginTop: '4px' }}
                    placeholder="e.g. 0917 123 4567"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (needsRegistration) setNeedsRegistration(false);
                    }}
                    required
                  />
                </label>

                {needsRegistration && (
                  <>
                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      Your Name *
                      <input
                        className="input-field"
                        style={{ marginTop: '4px' }}
                        placeholder="e.g. Alyssa Cruz"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </label>

                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      FB / IG Handle (optional — helps us match online orders)
                      <input
                        className="input-field"
                        style={{ marginTop: '4px' }}
                        placeholder="e.g. @alyssacruz"
                        value={socialHandle}
                        onChange={(e) => setSocialHandle(e.target.value)}
                      />
                    </label>

                    <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      Special Occasion / Reminder Date (optional)
                      <input
                        className="input-field"
                        style={{ marginTop: '4px' }}
                        placeholder="e.g. Anniversary - Dec 25"
                        value={occasionNote}
                        onChange={(e) => setOccasionNote(e.target.value)}
                      />
                    </label>
                  </>
                )}

                {formError && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 600 }}>{formError}</div>
                )}

                <button type="submit" className="btn-primary" disabled={submitting}>
                  <Sparkles size={16} />
                  {submitting
                    ? 'Please wait...'
                    : claimCode && claimInfo?.status === 'active'
                      ? 'Claim Petal Stamp'
                      : needsRegistration
                        ? 'Create My Flower Card'
                        : 'View My Flower Card'}
                </button>
              </form>

              {!claimCode && (
                <div
                  style={{
                    marginTop: '16px',
                    paddingTop: '14px',
                    borderTop: '1px dashed var(--kraft-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    fontSize: '0.78rem',
                    color: 'var(--cocoa)',
                  }}
                >
                  <span>Preview how it looks:</span>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                      onClick={openDemoCustomer}
                    >
                      Demo Card (3/6)
                    </button>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                      onClick={() => setClaimCode('JY-BLOOM1')}
                    >
                      Test Claim QR
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
