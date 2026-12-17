import React, { useState } from 'react';
import { Check, Copy, Gift, Sparkles, Calendar, MessageCircle } from 'lucide-react';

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
  const [copiedVoucher, setCopiedVoucher] = useState(false);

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
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="brand-card" style={{ padding: '24px 20px', position: 'relative', overflow: 'hidden' }}>
      {/* Soft corner botanical accent */}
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
              fontSize: '0.72rem',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: 'var(--taupe)',
              fontWeight: 700,
            }}
          >
            Digital Flower Loyalty Card
          </div>
          <h2
            className="font-serif-brand"
            style={{
              margin: '2px 0 0',
              fontSize: '1.65rem',
              fontWeight: 700,
              color: 'var(--espresso)',
            }}
          >
            {customer.name}
          </h2>
          <div style={{ fontSize: '0.82rem', color: 'var(--cocoa)', marginTop: '2px' }}>
            {customer.phone}
            {customer.socialHandle ? ` • ${customer.socialHandle}` : ''}
          </div>
        </div>

        <div
          style={{
            background: isFullBloom ? 'var(--gold-soft)' : 'var(--bg-kraft)',
            border: `1px solid ${isFullBloom ? 'var(--gold)' : 'var(--kraft-border)'}`,
            borderRadius: '999px',
            padding: '6px 14px',
            fontSize: '0.84rem',
            fontWeight: 700,
            color: isFullBloom ? '#8f5f12' : 'var(--espresso)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Sparkles size={15} />
          {count} / 6 {isFullBloom ? 'Full Bloom!' : 'Petals'}
        </div>
      </div>

      {/* Flower Petal SVG Stamp Card */}
      <div
        style={{
          background: 'linear-gradient(180deg, #F8F3EA 0%, #EFE6D6 100%)',
          border: '1px solid var(--kraft-border)',
          borderRadius: '20px',
          padding: '14px 10px 10px',
          margin: '10px 0 14px',
          position: 'relative',
        }}
      >
        <div
          style={{
            textAlign: 'center',
            fontSize: '0.75rem',
            color: 'var(--cocoa)',
            marginBottom: '2px',
          }}
        >
          {isFullBloom
            ? 'All 5 petals & center bloom collected! Your reward is unlocked.'
            : count === 5
              ? '1 more order to bloom the 6th center stamp & unlock your reward!'
              : 'Collect 5 outer petals, then bloom the 6th center stamp for your reward.'}
        </div>

        <svg
          viewBox="0 0 340 326"
          style={{ width: '100%', maxWidth: '330px', display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`Flower loyalty card showing ${count} of 6 stamps`}
        >
          <defs>
            <linearGradient id="petalStamped" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F5E4D3" />
              <stop offset="100%" stopColor="#E4C1A3" />
            </linearGradient>
            <linearGradient id="petalMilestone" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#EBF2E4" />
              <stop offset="100%" stopColor="#C8D7BA" />
            </linearGradient>
            <radialGradient id="centerBloom" cx="45%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#FCE6A6" />
              <stop offset="65%" stopColor="#E6B04F" />
              <stop offset="100%" stopColor="#C8872B" />
            </radialGradient>
            <filter id="softDrop" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#43342C" floodOpacity="0.12" />
            </filter>
          </defs>

          {/* Subtle circular halo behind flower */}
          <circle
            cx="170"
            cy="152"
            r="122"
            fill="none"
            stroke="#D2BFA7"
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.65"
          />

          {/* Fuzzy Wire Stem & Leaves */}
          <path
            d="M170 185 C170 232, 168 272, 170 310"
            stroke="#647657"
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M170 185 C170 232, 168 272, 170 310"
            stroke="#7B8E6C"
            strokeWidth="2.5"
            strokeDasharray="3 4"
            strokeLinecap="round"
            fill="none"
          />
          {/* Left Leaf */}
          <path
            d="M169 266 C142 263, 121 245, 118 228 C141 227, 161 244, 169 266 Z"
            fill="#647657"
            stroke="#4E5E43"
            strokeWidth="1.5"
          />
          <path
            d="M165 262 C148 253, 134 242, 124 232"
            stroke="#B6C6A8"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
          />
          {/* Right Leaf */}
          <path
            d="M170 250 C197 246, 217 229, 221 212 C198 211, 179 228, 170 250 Z"
            fill="#748866"
            stroke="#4E5E43"
            strokeWidth="1.5"
          />
          <path
            d="M174 246 C191 237, 204 226, 215 216"
            stroke="#C7D5BA"
            strokeWidth="1.3"
            strokeLinecap="round"
            fill="none"
          />

          {/* 5 Outer Petals (Stamps 1 to 5) */}
          {PETAL_ANGLES.map((angle, idx) => {
            const stamped = idx < count;
            const isNext = idx === count;
            const isJustStamped = justStampedIndex === idx;
            const isMilestone3 = idx === 2;

            const fill = stamped
              ? isMilestone3
                ? 'url(#petalMilestone)'
                : 'url(#petalStamped)'
              : '#FAF6EE';

            const stroke = stamped
              ? isMilestone3
                ? '#5E724F'
                : '#9E8368'
              : isNext
                ? '#8B735B'
                : '#CBB8A1';

            return (
              <g
                key={idx}
                transform={`translate(170, 152) rotate(${angle})`}
                onClick={() => stamped && setSelectedSlot(idx)}
                style={{ cursor: stamped ? 'pointer' : 'default' }}
                className={`${isNext ? 'petal-next-pulse' : ''} ${isJustStamped ? 'bloom-pop' : ''}`}
              >
                {/* Petal Silhouette */}
                <path
                  d="M0 -24 C-37 -45, -43 -112, 0 -134 C43 -112, 37 -45, 0 -24 Z"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={stamped ? '2.2' : isNext ? '2' : '1.5'}
                  strokeDasharray={stamped ? 'none' : isNext ? '5 4' : '3 4'}
                  filter={stamped ? 'url(#softDrop)' : undefined}
                />

                {/* Inner Fuzzy-Stitch Vein */}
                <path
                  d="M0 -42 C-16 -62, -16 -98, 0 -116 C16 -98, 16 -62, 0 -42 Z"
                  fill="none"
                  stroke={stamped ? (isMilestone3 ? '#647657' : '#C59B76') : '#DFD2C0'}
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  opacity={stamped ? 0.7 : 0.8}
                />

                {/* Upright Badge Inside Petal */}
                <g transform={`translate(0, -84) rotate(${-angle})`}>
                  {stamped ? (
                    <>
                      <circle
                        cx="0"
                        cy="0"
                        r="14"
                        fill={isMilestone3 ? '#647657' : '#8B735B'}
                      />
                      <path
                        d="M-5.5 0.5 L-1.5 4.5 L6 -4"
                        fill="none"
                        stroke="#FAF6EE"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  ) : (
                    <>
                      <circle
                        cx="0"
                        cy="0"
                        r="13"
                        fill={isMilestone3 ? '#EDF2E7' : '#F3ECE0'}
                        stroke={isMilestone3 ? '#8FA180' : '#D2BFA7'}
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="4.5"
                        textAnchor="middle"
                        fontSize="12"
                        fontWeight="700"
                        fill={isMilestone3 ? '#556649' : '#8B735B'}
                      >
                        {idx + 1}
                      </text>
                      {isMilestone3 && (
                        <text
                          x="0"
                          y="23"
                          textAnchor="middle"
                          fontSize="7.5"
                          fontWeight="700"
                          fill="#556649"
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
            transform="translate(170, 152)"
            onClick={() => isFullBloom && setSelectedSlot(5)}
            style={{ cursor: isFullBloom ? 'pointer' : 'default' }}
            className={`${count === 5 ? 'petal-next-pulse' : ''} ${justStampedIndex === 5 ? 'bloom-pop' : ''}`}
          >
            {/* Scalloped / Fuzzy Outer Ring */}
            <circle
              cx="0"
              cy="0"
              r="40"
              fill={isFullBloom ? '#FAF0D7' : '#FAF6EE'}
              stroke={isFullBloom ? '#D99B38' : count === 5 ? '#D99B38' : '#CBB8A1'}
              strokeWidth={isFullBloom ? '2.5' : '1.8'}
              strokeDasharray={isFullBloom ? 'none' : '4 3'}
              filter="url(#softDrop)"
            />

            {/* Main Core Disc */}
            <circle
              cx="0"
              cy="0"
              r="33"
              fill={isFullBloom ? 'url(#centerBloom)' : '#F5EFE4'}
              stroke={isFullBloom ? '#B67721' : '#D2BFA7'}
              strokeWidth="1.6"
            />

            {isFullBloom ? (
              <>
                {/* Golden pollen dots */}
                {[0, 60, 120, 180, 240, 300].map((a) => (
                  <circle
                    key={a}
                    cx={Math.cos((a * Math.PI) / 180) * 23}
                    cy={Math.sin((a * Math.PI) / 180) * 23}
                    r="2"
                    fill="#FFF6D6"
                    opacity="0.9"
                  />
                ))}
                <text
                  x="0"
                  y="-3"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill="#43342C"
                >
                  6 / 6
                </text>
                <text
                  x="0"
                  y="11"
                  textAnchor="middle"
                  fontSize="8"
                  fontWeight="800"
                  fill="#43342C"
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
                  fill={count === 5 ? '#B67721' : '#8B735B'}
                >
                  6
                </text>
                <text
                  x="0"
                  y="10"
                  textAnchor="middle"
                  fontSize="7.3"
                  fontWeight="700"
                  fill={count === 5 ? '#B67721' : '#8B735B'}
                  letterSpacing="0.06em"
                >
                  {count === 5 ? 'NEXT: REWARD' : 'CENTER REWARD'}
                </text>
              </>
            )}
          </g>
        </svg>

        {/* Active Stamp Detail Pill */}
        {activeDetails && (
          <div
            style={{
              marginTop: '6px',
              background: 'rgba(255,255,255,0.75)',
              border: '1px solid var(--kraft-border)',
              borderRadius: '12px',
              padding: '8px 12px',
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
        )}
      </div>

      {/* Completed 6/6 Reward Voucher */}
      {isFullBloom && customer.rewardVoucher && (
        <div
          style={{
            background: 'linear-gradient(135deg, #FDF4DC 0%, #F8E5B8 100%)',
            border: '1.5px solid #D99B38',
            borderRadius: '16px',
            padding: '16px',
            marginBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#784C0C', fontWeight: 700 }}>
            <Gift size={18} />
            <span>Congratulations! Reward Unlocked</span>
          </div>
          <p style={{ margin: '6px 0 10px', fontSize: '0.92rem', color: '#4A3410', fontWeight: 600 }}>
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
              borderRadius: '12px',
              padding: '10px 12px',
              border: '1px dashed #C8872B',
            }}
          >
            <div>
              <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8C6220' }}>
                Your Voucher Code
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--espresso)' }}>
                {customer.rewardVoucher}
              </div>
            </div>
            <button type="button" className="btn-primary" onClick={copyVoucherMessage} style={{ padding: '9px 14px', fontSize: '0.82rem' }}>
              {copiedVoucher ? <Check size={15} /> : <Copy size={15} />}
              {copiedVoucher ? 'Copied for Messenger!' : 'Copy Voucher for Chat'}
            </button>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#78561F', marginTop: '8px' }}>
            Send a screenshot or this voucher code when you place your next online/delivery order to claim!
          </div>
        </div>
      )}

      {/* Reward Tiers Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
        <div
          style={{
            background: hasMilestone3 ? 'var(--sage-soft)' : '#F7F2E8',
            border: `1px solid ${hasMilestone3 ? '#A6BA96' : 'var(--kraft-border)'}`,
            borderRadius: '14px',
            padding: '11px 13px',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--sage)' }}>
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
            borderRadius: '14px',
            padding: '11px 13px',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#9D6A1A' }}>
            6th Center Bloom {isFullBloom ? '• Ready!' : ''}
          </div>
          <div style={{ fontSize: '0.86rem', fontWeight: 600, marginTop: '3px', color: 'var(--espresso)' }}>
            {settings.final6Reward}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: '12px',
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
            Completed Bouquets/Cards: {customer.completedFlowers}
          </span>
        )}
      </div>

      {settings.messengerUrl && settings.messengerUrl !== 'https://m.me/' && (
        <div style={{ marginTop: '12px' }}>
          <a
            href={settings.messengerUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-outline"
            style={{ width: '100%', textDecoration: 'none' }}
          >
            <MessageCircle size={15} />
            Message {settings.shopName} to Order / Redeem
          </a>
        </div>
      )}
    </div>
  );
}
