import React, { useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Gift,
  Link2,
  MessageCircle,
  Sparkles,
} from 'lucide-react';

const PETAL_ANGLES = [0, 72, 144, 216, 288];

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function FlowerLoyaltyCard({ customer, settings, justStampedIndex = null }) {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const stamps = customer?.stamps || [];
  const count = stamps.length;
  const isFullBloom = count >= 6;
  const hasMilestone3 = count >= 3;

  const activeDetails =
    selectedSlot !== null && stamps[selectedSlot]
      ? { index: selectedSlot, ...stamps[selectedSlot] }
      : count > 0
        ? { index: count - 1, ...stamps[count - 1] }
        : null;

  const copyVoucherMessage = async () => {
    if (!customer?.rewardVoucher) return;
    const text = `Hi ${settings.shopName}! I completed my 6/6 Flower Loyalty Card! 🌸\nName: ${customer.name}\nMobile: ${customer.phone}\nVoucher Code: ${customer.rewardVoucher}\nReward: ${settings.final6Reward}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedVoucher(true);
      setTimeout(() => setCopiedVoucher(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const copyPersonalCardLink = async () => {
    if (!customer?.phone) return;
    const url = `${window.location.origin}/?phone=${encodeURIComponent(customer.phone)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="brand-card keepsake-frame"
      style={{ padding: '24px 20px', position: 'relative', overflow: 'hidden' }}
    >
      {/* Header: Customer Name & Progress Pill */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          marginBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.68rem',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'var(--taupe)',
              fontWeight: 700,
            }}
          >
            Handcrafted Loyalty Card
          </div>
          <h2
            className="font-serif-brand"
            style={{
              margin: '2px 0 0',
              fontSize: '1.75rem',
              fontWeight: 700,
              lineHeight: 1.08,
              color: 'var(--espresso)',
            }}
          >
            {customer.name}
          </h2>
          <div style={{ fontSize: '0.81rem', color: 'var(--cocoa)', marginTop: '3px' }}>
            {customer.phone}
            {customer.socialHandle ? ` • ${customer.socialHandle}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
          <div
            className="pill-badge"
            style={{
              background: isFullBloom ? 'var(--gold-soft)' : 'var(--bg-kraft)',
              border: `1px solid ${isFullBloom ? 'var(--gold)' : 'var(--kraft-border)'}`,
              color: isFullBloom ? '#87570E' : 'var(--espresso)',
            }}
          >
            <Sparkles size={14} />
            {count} / 6 {isFullBloom ? 'Full Bloom!' : 'Petals'}
          </div>

          {/* Mini 6-dot progress bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <span
                key={i}
                style={{
                  width: '10px',
                  height: '6px',
                  borderRadius: '999px',
                  background: i < count ? (i === 2 ? 'var(--sage)' : 'var(--taupe)') : '#E2D6C5',
                  transition: 'background-color 0.25s ease',
                }}
              />
            ))}
            <span
              style={{
                width: '9px',
                height: '9px',
                borderRadius: '50%',
                background: isFullBloom ? 'var(--gold)' : '#E2D6C5',
                border: isFullBloom ? '1px solid #9D6A1A' : '1px solid var(--kraft-border)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Flower Petal SVG Stamp Canvas */}
      <div
        style={{
          background: 'linear-gradient(180deg, #F9F5EC 0%, #EFE6D5 100%)',
          border: '1px solid var(--kraft-border)',
          borderRadius: '20px',
          padding: '14px 12px 12px',
          margin: '10px 0 14px',
          position: 'relative',
        }}
      >
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.77rem',
            color: 'var(--cocoa)',
            fontWeight: 500,
            marginBottom: '4px',
          }}
        >
          {isFullBloom
            ? 'All 5 petals & center bloom collected — your reward is ready!'
            : count === 5
              ? '1 more bouquet order to bloom the 6th center stamp!'
              : 'Collect 5 petals around, then bloom the 6th center stamp.'}
        </div>

        <svg
          viewBox="0 0 340 330"
          style={{ width: '100%', maxWidth: '332px', display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`Flower loyalty card showing ${count} of 6 stamps`}
        >
          <defs>
            <linearGradient id="petalStamped" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="58%" stopColor="#F5E3D2" />
              <stop offset="100%" stopColor="#E1BC9C" />
            </linearGradient>
            <linearGradient id="petalMilestone" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="58%" stopColor="#EAF2E2" />
              <stop offset="100%" stopColor="#C4D6B4" />
            </linearGradient>
            <radialGradient id="centerBloom" cx="42%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFF0BA" />
              <stop offset="55%" stopColor="#E6B04F" />
              <stop offset="100%" stopColor="#C28124" />
            </radialGradient>
            <filter id="softDrop" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#3F3028" floodOpacity="0.13" />
            </filter>
          </defs>

          {/* Subtle botanical frame ring */}
          <circle
            cx="170"
            cy="154"
            r="125"
            fill="none"
            stroke="#D4C1A8"
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.7"
          />

          {/* Decorative Sepals between Petals */}
          {[36, 108, 180, 252, 324].map((deg) => (
            <path
              key={deg}
              d="M0 -34 C-9 -44, -8 -58, 0 -64 C8 -58, 9 -44, 0 -34 Z"
              fill="#8DA07D"
              opacity={count >= 1 ? 0.55 : 0.28}
              transform={`translate(170, 154) rotate(${deg})`}
            />
          ))}

          {/* Fuzzy Wire Stem & Leaves */}
          <path
            d="M170 188 C170 235, 168 275, 170 314"
            stroke="#617454"
            strokeWidth="6.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M170 188 C170 235, 168 275, 170 314"
            stroke="#7F9370"
            strokeWidth="2.4"
            strokeDasharray="3 4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M169 270 C141 267, 120 249, 117 231 C141 230, 161 247, 169 270 Z"
            fill="#617454"
            stroke="#4C5D41"
            strokeWidth="1.5"
          />
          <path
            d="M165 266 C148 257, 134 246, 123 235"
            stroke="#BCCBB0"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M170 253 C198 249, 218 232, 222 214 C199 213, 179 230, 170 253 Z"
            fill="#738765"
            stroke="#4C5D41"
            strokeWidth="1.5"
          />
          <path
            d="M174 249 C191 240, 205 229, 216 218"
            stroke="#CBD8C0"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
          />

          {/* 5 Outer Petals (Stamps 1 to 5) */}
          {PETAL_ANGLES.map((angle, idx) => {
            const stamped = idx < count;
            const isNext = idx === count;
            const isSelected = selectedSlot === idx;
            const isJustStamped = justStampedIndex === idx;
            const isMilestone3 = idx === 2;

            const fill = stamped
              ? isMilestone3
                ? 'url(#petalMilestone)'
                : 'url(#petalStamped)'
              : '#FCF9F3';

            const stroke = isSelected
              ? '#3F3028'
              : stamped
                ? isMilestone3
                  ? '#586B4C'
                  : '#9A7E63'
                : isNext
                  ? '#876D54'
                  : '#CBB8A1';

            return (
              <g
                key={idx}
                transform={`translate(170, 154) rotate(${angle})`}
                onClick={() => stamped && setSelectedSlot(idx)}
                style={{ cursor: stamped ? 'pointer' : 'default' }}
                className={`${isNext ? 'petal-next-pulse' : ''} ${isJustStamped ? 'bloom-pop' : ''}`}
              >
                <path
                  d="M0 -24 C-39 -46, -45 -114, 0 -136 C45 -114, 39 -46, 0 -24 Z"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? '2.8' : stamped ? '2.2' : isNext ? '2' : '1.5'}
                  strokeDasharray={stamped ? 'none' : isNext ? '5 4' : '3 4'}
                  filter={stamped ? 'url(#softDrop)' : undefined}
                />

                {/* Fuzzy-wire inner rib */}
                <path
                  d="M0 -42 C-17 -62, -17 -99, 0 -118 C17 -99, 17 -62, 0 -42 Z"
                  fill="none"
                  stroke={stamped ? (isMilestone3 ? '#617454' : '#C19670') : '#E1D5C3'}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  opacity={stamped ? 0.78 : 0.85}
                />

                {/* Upright Badge Inside Petal */}
                <g transform={`translate(0, -85) rotate(${-angle})`}>
                  {stamped ? (
                    <>
                      <circle cx="0" cy="0" r="14.5" fill={isMilestone3 ? '#617454' : '#8A7058'} />
                      <path
                        d="M-5.5 0.5 L-1.5 4.5 L6 -4"
                        fill="none"
                        stroke="#FCF9F3"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  ) : (
                    <>
                      <circle
                        cx="0"
                        cy="0"
                        r="13.5"
                        fill={isMilestone3 ? '#EEF3E9' : '#F4EDE1'}
                        stroke={isMilestone3 ? '#8DA07D' : '#D4C1A8'}
                        strokeWidth="1.3"
                      />
                      <text
                        x="0"
                        y="4.5"
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill={isMilestone3 ? '#506244' : '#8A7058'}
                      >
                        {idx + 1}
                      </text>
                      {isMilestone3 && (
                        <text
                          x="0"
                          y="23"
                          textAnchor="middle"
                          fontSize="7.4"
                          fontWeight="800"
                          fill="#506244"
                          letterSpacing="0.06em"
                        >
                          PERK
                        </text>
                      )}
                    </>
                  )}
                </g>
              </g>
            );
          })}

          {/* 6th Stamp: Center Bloom */}
          <g
            transform="translate(170, 154)"
            onClick={() => isFullBloom && setSelectedSlot(5)}
            style={{ cursor: isFullBloom ? 'pointer' : 'default' }}
            className={`${count === 5 ? 'petal-next-pulse' : ''} ${justStampedIndex === 5 ? 'bloom-pop' : ''}`}
          >
            {/* Outer Fuzzy Halo */}
            <circle
              cx="0"
              cy="0"
              r="42"
              fill={isFullBloom ? '#FBF1D9' : '#FCF9F3'}
              stroke={isFullBloom ? '#D79734' : count === 5 ? '#D79734' : '#CBB8A1'}
              strokeWidth={isFullBloom ? '2.6' : '1.8'}
              strokeDasharray={isFullBloom ? 'none' : '4 3'}
              filter="url(#softDrop)"
            />

            <circle
              cx="0"
              cy="0"
              r="34"
              fill={isFullBloom ? 'url(#centerBloom)' : '#F5EFE3'}
              stroke={isFullBloom ? '#B2721D' : '#D4C1A8'}
              strokeWidth="1.6"
            />

            {isFullBloom ? (
              <>
                {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
                  <circle
                    key={a}
                    cx={Math.cos((a * Math.PI) / 180) * 24}
                    cy={Math.sin((a * Math.PI) / 180) * 24}
                    r="2"
                    fill="#FFF7DC"
                    opacity="0.92"
                  />
                ))}
                <text x="0" y="-2" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#3F3028">
                  6 / 6
                </text>
                <text
                  x="0"
                  y="11.5"
                  textAnchor="middle"
                  fontSize="7.8"
                  fontWeight="800"
                  fill="#3F3028"
                  letterSpacing="0.08em"
                >
                  BLOOMED!
                </text>
              </>
            ) : (
              <>
                <text
                  x="0"
                  y="-4"
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="800"
                  fill={count === 5 ? '#B2721D' : '#8A7058'}
                >
                  6
                </text>
                <text
                  x="0"
                  y="10"
                  textAnchor="middle"
                  fontSize="7.1"
                  fontWeight="700"
                  fill={count === 5 ? '#B2721D' : '#8A7058'}
                  letterSpacing="0.06em"
                >
                  {count === 5 ? 'NEXT: REWARD' : 'CENTER REWARD'}
                </text>
              </>
            )}
          </g>

          {/* Celebratory sparkles around Full Bloom */}
          {isFullBloom && (
            <g className="float-sparkle" fill="#D79734" opacity="0.9">
              <path d="M52 56 L55 48 L58 56 L66 59 L58 62 L55 70 L52 62 L44 59 Z" />
              <path d="M284 68 L286 62 L288 68 L294 70 L288 72 L286 78 L284 72 L278 70 Z" />
              <path d="M274 226 L276 221 L278 226 L283 228 L278 230 L276 235 L274 230 L269 228 Z" />
            </g>
          )}
        </svg>

        {/* Active Stamp Detail Pill + History Toggle */}
        {activeDetails && (
          <div style={{ marginTop: '8px' }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.82)',
                border: '1px solid var(--kraft-border)',
                borderRadius: '13px',
                padding: '9px 12px',
                fontSize: '0.8rem',
                color: 'var(--cocoa)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <span>
                <strong style={{ color: 'var(--espresso)' }}>
                  {activeDetails.index === 5 ? 'Center Bloom #6' : `Petal #${activeDetails.index + 1}`}
                </strong>{' '}
                — {activeDetails.note || 'Bouquet Order'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem' }}>
                <Calendar size={13} />
                {formatDate(activeDetails.stampedAt)}
              </span>
            </div>

            {count > 1 && (
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--taupe)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  marginTop: '6px',
                  padding: '2px 4px',
                }}
              >
                {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {showHistory ? 'Hide all stamped orders' : `View all ${count} stamped orders`}
              </button>
            )}

            {showHistory && (
              <div style={{ display: 'grid', gap: '6px', marginTop: '6px' }}>
                {stamps.map((st, idx) => (
                  <div
                    key={st.id || idx}
                    onClick={() => setSelectedSlot(idx)}
                    style={{
                      cursor: 'pointer',
                      padding: '7px 11px',
                      borderRadius: '10px',
                      background: selectedSlot === idx ? '#FFFFFF' : 'rgba(255,255,255,0.55)',
                      border: `1px solid ${selectedSlot === idx ? 'var(--taupe)' : 'var(--kraft-hairline)'}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.77rem',
                    }}
                  >
                    <span>
                      <strong>{idx === 5 ? 'Center #6' : `Petal #${idx + 1}`}</strong> • {st.note || 'Bouquet Order'}
                    </span>
                    <span style={{ color: 'var(--cocoa)' }}>{formatDate(st.stampedAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Completed 6/6 Reward Voucher */}
      {isFullBloom && customer.rewardVoucher && (
        <div
          className="bloom-pop"
          style={{
            background: 'linear-gradient(135deg, #FEF6DF 0%, #F8E4B5 100%)',
            border: '1.5px solid #D79734',
            borderRadius: '18px',
            padding: '16px',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#784C0C', fontWeight: 700 }}>
            <Gift size={18} />
            <span>Congratulations! Reward Unlocked</span>
          </div>
          <p style={{ margin: '6px 0 11px', fontSize: '0.93rem', color: '#4A3410', fontWeight: 700 }}>
            {settings.final6Reward}
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
              background: '#FFFFFF',
              borderRadius: '13px',
              padding: '10px 12px',
              border: '1px dashed #C28124',
            }}
          >
            <div>
              <div style={{ fontSize: '0.66rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8C6220' }}>
                Your Voucher Code
              </div>
              <div style={{ fontSize: '1.18rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--espresso)' }}>
                {customer.rewardVoucher}
              </div>
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={copyVoucherMessage}
              style={{ padding: '9px 14px', fontSize: '0.82rem' }}
            >
              {copiedVoucher ? <Check size={15} /> : <Copy size={15} />}
              {copiedVoucher ? 'Copied for Chat!' : 'Copy Voucher'}
            </button>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#78561F', marginTop: '8px' }}>
            Send this voucher code or a screenshot when you place your next online order to redeem!
          </div>
        </div>
      )}

      {/* Reward Tiers */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '10px' }}>
        <div
          style={{
            background: hasMilestone3 ? 'var(--sage-soft)' : '#F7F2E8',
            border: `1px solid ${hasMilestone3 ? '#A6BA96' : 'var(--kraft-border)'}`,
            borderRadius: '15px',
            padding: '11px 13px',
          }}
        >
          <div
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--sage)',
            }}
          >
            3rd Petal Milestone {hasMilestone3 ? '• Unlocked' : ''}
          </div>
          <div style={{ fontSize: '0.86rem', fontWeight: 600, marginTop: '3px', color: 'var(--espresso)' }}>
            {settings.milestone3Reward}
          </div>
        </div>

        <div
          style={{
            background: isFullBloom ? 'var(--gold-soft)' : '#F7F2E8',
            border: `1px solid ${isFullBloom ? 'var(--gold)' : 'var(--kraft-border)'}`,
            borderRadius: '15px',
            padding: '11px 13px',
          }}
        >
          <div
            style={{
              fontSize: '0.7rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#9D6A1A',
            }}
          >
            6th Center Bloom {isFullBloom ? '• Ready!' : ''}
          </div>
          <div style={{ fontSize: '0.86rem', fontWeight: 600, marginTop: '3px', color: 'var(--espresso)' }}>
            {settings.final6Reward}
          </div>
        </div>
      </div>

      {/* Footer Actions & Meta */}
      <div
        style={{
          marginTop: '14px',
          paddingTop: '12px',
          borderTop: '1px dashed var(--kraft-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          fontSize: '0.76rem',
          color: 'var(--cocoa)',
        }}
      >
        <span>{settings.minSpendNote}</span>
        {customer.completedFlowers > 0 && (
          <span style={{ fontWeight: 700, color: 'var(--sage)' }}>
            Completed Cards: {customer.completedFlowers}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
        <button
          type="button"
          className="btn-outline"
          style={{ flex: '1 1 160px', fontSize: '0.82rem' }}
          onClick={copyPersonalCardLink}
        >
          {copiedLink ? <Check size={14} /> : <Link2 size={14} />}
          {copiedLink ? 'Personal Link Copied!' : 'Save / Copy My Card Link'}
        </button>

        {settings.messengerUrl && settings.messengerUrl !== 'https://m.me/' && (
          <a
            href={settings.messengerUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-sage"
            style={{ flex: '1 1 160px', textDecoration: 'none', fontSize: '0.82rem' }}
          >
            <MessageCircle size={14} />
            Message to Order
          </a>
        )}
      </div>
    </div>
  );
}
