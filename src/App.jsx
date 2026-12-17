import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Flower2,
  Gift,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ShopLogo } from './components/ShopLogo';
import { FlowerLoyaltyCard } from './components/FlowerLoyaltyCard';
import { AdminPanel } from './components/AdminPanel';

function checkIsAdminPath() {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(checkIsAdminPath);
  const [settings, setSettings] = useState({
    shopName: 'FuzzMade by JY',
    tagline: 'MADE BY HANDS, INSPIRED BY HEARTS.',
    subTagline: 'Handcrafted Happiness in Every Twist',
    milestone3Reward: 'Free 1 Mini Bouquet',
    final6Reward: 'Free 1 Flower Bouquet',
    minSpendNote: '1 flower stamp per bouquet order (min. ₱270)',
    messengerUrl: 'https://www.facebook.com/profile.php?id=61582810424688',
  });

  // Claim QR state from ?claim=CODE
  const [claimCode, setClaimCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('claim') || '').trim().toUpperCase();
  });
  const [claimInfo, setClaimInfo] = useState(null);
  const [claimError, setClaimError] = useState('');
  const [claimSuccessMsg, setClaimSuccessMsg] = useState('');

  // Referral invite state from ?ref=CODE
  const [referralCode, setReferralCode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = (params.get('ref') || '').trim().toUpperCase();
    if (fromUrl) {
      localStorage.setItem('fuzzmade_ref', fromUrl);
      return fromUrl;
    }
    return (localStorage.getItem('fuzzmade_ref') || '').trim().toUpperCase();
  });
  const [referralInfo, setReferralInfo] = useState(null);

  // Customer form & active card state
  const [phone, setPhone] = useState(() => localStorage.getItem('fuzzmade_phone') || '');
  const [name, setName] = useState('');
  const [socialHandle, setSocialHandle] = useState('');
  const [occasionNote, setOccasionNote] = useState('');
  const [needsRegistration, setNeedsRegistration] = useState(false);

  const [customer, setCustomer] = useState(null);
  const [savedProfile, setSavedProfile] = useState(null);
  const [useDifferentPhone, setUseDifferentPhone] = useState(false);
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
    const onPopState = () => setIsAdminRoute(checkIsAdminPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load saved customer automatically
  useEffect(() => {
    if (isAdminRoute) return;
    const params = new URLSearchParams(window.location.search);
    const urlPhone = params.get('phone');
    const savedPhone = urlPhone || localStorage.getItem('fuzzmade_phone');
    if (savedPhone) {
      fetch(`/api/customers/${encodeURIComponent(savedPhone)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.customer) {
            setSavedProfile(data.customer);
            setPhone(data.customer.phone);
            if (!claimCode) {
              setCustomer(data.customer);
            }
          }
        })
        .catch(() => {});
    }
  }, [claimCode, isAdminRoute]);

  // Verify ?ref=CODE metadata
  useEffect(() => {
    if (isAdminRoute || !referralCode) {
      setReferralInfo(null);
      return;
    }
    fetch(`/api/referrals/${encodeURIComponent(referralCode)}`)
      .then(async (r) => {
        if (!r.ok) {
          localStorage.removeItem('fuzzmade_ref');
          setReferralInfo(null);
          return;
        }
        const data = await r.json();
        setReferralInfo(data);
      })
      .catch(() => setReferralInfo(null));
  }, [referralCode, isAdminRoute]);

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

  const submitClaim = async (targetPhone) => {
    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: claimCode,
          phone: targetPhone,
          name: needsRegistration ? name : undefined,
          socialHandle: needsRegistration ? socialHandle : undefined,
          occasionNote: needsRegistration ? occasionNote : undefined,
          referralCode: referralInfo?.referralCode || referralCode || undefined,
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
          setSavedProfile(data.customer);
        }
        setSubmitting(false);
        return;
      }

      localStorage.setItem('fuzzmade_phone', data.customer.phone);
      setCustomer(data.customer);
      setSavedProfile(data.customer);
      setJustStampedIndex(data.claimedStampNumber - 1);
      if (data.referralBonus?.awarded) {
        localStorage.removeItem('fuzzmade_ref');
        setReferralCode('');
        setReferralInfo(null);
        setClaimSuccessMsg(
          data.claimedStampNumber === 6
            ? `Bouquet complete + Referral Bonus! You & ${data.referralBonus.referrerName} both earned +1 stamp!`
            : `Order stamped + Referral Bonus! You & ${data.referralBonus.referrerName} both earned +1 stamp (Now ${data.claimedStampNumber}/6)!`
        );
      } else {
        setClaimSuccessMsg(
          data.claimedStampNumber === 6
            ? 'Center Flower #6 bloomed! Your full bouquet reward is ready!'
            : `Flower #${data.claimedStampNumber} added to your bouquet card!`
        );
      }
      setClaimCode('');
      setClaimInfo(null);
      setNeedsRegistration(false);
      setUseDifferentPhone(false);
      window.history.replaceState({}, '', '/');
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupOrClaim = async (e) => {
    e.preventDefault();
    if (claimCode && claimInfo?.status === 'active') {
      await submitClaim(phone);
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/customers/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          name: needsRegistration ? name : undefined,
          socialHandle: needsRegistration ? socialHandle : undefined,
          occasionNote: needsRegistration ? occasionNote : undefined,
          referralCode: referralInfo?.referralCode || referralCode || undefined,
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
      setSavedProfile(data.customer);
      setNeedsRegistration(false);
      if (data.customer?.referralRewarded) {
        localStorage.removeItem('fuzzmade_ref');
        setReferralCode('');
        setReferralInfo(null);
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
    setSavedProfile(null);
    setPhone('');
    setNeedsRegistration(false);
    setClaimSuccessMsg('');
    setJustStampedIndex(null);
  };

  const showQuickOneTapClaim =
    Boolean(claimCode) &&
    claimInfo?.status === 'active' &&
    Boolean(savedProfile) &&
    !useDifferentPhone &&
    !needsRegistration;

  return (
    <div style={{ maxWidth: '580px', margin: '0 auto', padding: '18px 16px 52px' }}>
      {/* Seller-only header when visiting /admin */}
      {isAdminRoute && (
        <header
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span
            className="pill-badge"
            style={{
              background: 'var(--bg-kraft)',
              border: '1px solid var(--kraft-border)',
              color: 'var(--espresso)',
            }}
          >
            <ShieldCheck size={14} />
            Seller Admin Portal
          </span>
         
        </header>
      )}

      {/* Brand Header */}
      <div className="no-print" style={{ marginBottom: '20px', paddingTop: isAdminRoute ? '0' : '8px' }}>
        <ShopLogo
          shopName={settings.shopName}
          tagline={settings.tagline}
          subTagline={settings.subTagline}
        />
      </div>

      {isAdminRoute ? (
        <AdminPanel onSettingsUpdated={loadSettings} />
      ) : (
        <main style={{ display: 'grid', gap: '16px' }}>
          {/* Referral Invite Banner when arriving via ?ref=CODE */}
          {referralInfo?.valid && (!customer || claimCode) && (
            <div
              className="brand-card bloom-pop"
              style={{
                padding: '14px 18px',
                background: 'linear-gradient(135deg, #FBF5E8 0%, #F2E5CF 100%)',
                borderColor: 'var(--taupe)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.92rem' }}>
                <Gift size={17} color="var(--sage)" />
                <span>Invited by {referralInfo.referrerName}!</span>
              </div>
              <p style={{ margin: '5px 0 0', fontSize: '0.82rem', color: 'var(--cocoa)', lineHeight: 1.45 }}>
                Register your loyalty card below. On your <strong>1st bouquet order stamp</strong>, you &amp;{' '}
                <strong>{referralInfo.referrerName}</strong> will both receive <strong>+1 bonus stamp</strong>!
              </p>
            </div>
          )}

          {/* Claim Banner when arriving via Order QR */}
          {claimCode && (
            <div
              className="brand-card bloom-pop"
              style={{
                padding: '16px 18px',
                background: claimError ? '#FDF1EF' : 'var(--sage-soft)',
                borderColor: claimError ? '#E0B4AE' : '#A9BD9A',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.96rem' }}>
                <QrCode size={18} color={claimError ? 'var(--danger)' : 'var(--sage)'} />
                {claimError ? 'Claim QR Notice' : `1 Bouquet Flower Ready to Claim (${claimCode})`}
              </div>
              {claimError ? (
                <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--danger)' }}>{claimError}</p>
              ) : (
                <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: 'var(--espresso)' }}>
                  Order: <strong>{claimInfo?.orderNote || 'Bouquet Order'}</strong>.{' '}
                  {showQuickOneTapClaim
                    ? 'Tap the button below to add this flower to your bouquet card!'
                    : 'Enter your mobile number below to stamp your bouquet.'}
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
              <CheckCircle2 size={18} />
              <span>{claimSuccessMsg}</span>
            </div>
          )}

          {/* Active Customer Flower Card */}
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
          ) : showQuickOneTapClaim ? (
            /* 1-Tap Claim for Returning Customer */
            <div className="brand-card keepsake-frame" style={{ padding: '24px 20px', textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '0.72rem',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: 'var(--taupe)',
                  fontWeight: 700,
                }}
              >
                Welcome Back
              </div>
              <h2 className="font-serif-brand" style={{ margin: '4px 0 4px', fontSize: '1.7rem' }}>
                {savedProfile.name}
              </h2>
              <div style={{ fontSize: '0.84rem', color: 'var(--cocoa)', marginBottom: '16px' }}>
                {savedProfile.phone} • Current Progress: <strong>{savedProfile.stamps.length} / 6</strong>
              </div>

              {formError && (
                <div style={{ fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 600, marginBottom: '12px' }}>
                  {formError}
                </div>
              )}

              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%' }}
                disabled={submitting}
                onClick={() => submitClaim(savedProfile.phone)}
              >
                <Sparkles size={16} />
                {submitting
                  ? 'Stamping...'
                  : savedProfile.stamps.length === 5
                    ? 'Bloom Center Flower #6 & Unlock Reward!'
                    : `Add Flower #${savedProfile.stamps.length + 1} to My Bouquet`}
              </button>

              <button
                type="button"
                onClick={() => {
                  setUseDifferentPhone(true);
                  setPhone('');
                }}
                style={{
                  marginTop: '12px',
                  background: 'none',
                  border: 'none',
                  color: 'var(--cocoa)',
                  fontSize: '0.78rem',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                }}
              >
                Not {savedProfile.name}? Use another mobile number
              </button>
            </div>
          ) : (
            /* Lookup / Registration Card */
            <>
              <div className="brand-card keepsake-frame" style={{ padding: '24px 20px' }}>
                <h2 className="font-serif-brand" style={{ margin: '0 0 4px', fontSize: '1.65rem' }}>
                  {claimCode && claimInfo?.status === 'active'
                    ? needsRegistration
                      ? 'Create Your Bouquet & Claim Flower'
                      : 'Claim Your Bouquet Flower'
                    : needsRegistration
                      ? 'Create Your Bouquet Loyalty Card'
                      : 'Open Your Loyalty Card'}
                </h2>
                <p style={{ margin: '0 0 16px', fontSize: '0.85rem', color: 'var(--cocoa)' }}>
                  {needsRegistration
                    ? "Welcome! Enter your details once to start collecting your 6 bouquet flowers."
                    : 'Enter your mobile number to view your bouquet or claim an order stamp.'}
                </p>

                <form onSubmit={handleLookupOrClaim} style={{ display: 'grid', gap: '12px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                    Mobile Number
                    <input
                      type="tel"
                      className="input-field"
                      style={{ marginTop: '4px' }}
                      placeholder="Enter Your Mobile Number"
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
                          placeholder="Enter Your Name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </label>

                      <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        FB / IG Handle (optional — helps match delivery orders)
                        <input
                          className="input-field"
                          style={{ marginTop: '4px' }}
                          placeholder="Enter Your FB / IG Handle"
                          value={socialHandle}
                          onChange={(e) => setSocialHandle(e.target.value)}
                        />
                      </label>

                      <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                        Special Occasion / Reminder Date (optional)
                        <input
                          className="input-field"
                          style={{ marginTop: '4px' }}
                          placeholder="Enter Special Occasion / Reminder Date"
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
                        ? 'Claim Flower Stamp'
                        : needsRegistration
                          ? 'Create My Bouquet Card'
                          : 'View My Bouquet Card'}
                  </button>
                </form>
              </div>

              {/* 3-Step Visual Guide */}
              {!needsRegistration && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '8px',
                  }}
                >
                  {[
                    { icon: Flower2, title: '1. Order', desc: 'Any handcrafted bouquet' },
                    { icon: QrCode, title: '2. Scan QR', desc: 'On your delivery slip' },
                    { icon: Gift, title: '3. Bloom 6/6', desc: 'Unlock center reward' },
                  ].map((step) => {
                    const Icon = step.icon;
                    return (
                      <div
                        key={step.title}
                        className="brand-card"
                        style={{
                          padding: '12px 10px',
                          borderRadius: '18px',
                          textAlign: 'center',
                        }}
                      >
                        <div
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '10px',
                            background: 'var(--bg-kraft)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: '6px',
                            color: 'var(--espresso)',
                          }}
                        >
                          <Icon size={15} />
                        </div>
                        <div style={{ fontSize: '0.76rem', fontWeight: 700 }}>{step.title}</div>
                        <div style={{ fontSize: '0.68rem', color: 'var(--cocoa)', marginTop: '2px' }}>{step.desc}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </main>
      )}
    </div>
  );
}
