import React, { useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Gift,
  Link2,
  MessageCircle,
  Sparkles,
} from 'lucide-react';

// 5 spiral roses arranged around + 6th giant golden sunflower centerpiece
const BOUQUET_ROSES = [
  { id: 0, x: 95, y: 164, r: 26, rot: -16, variant: 'blush', stemPath: 'M95 164 Q122 214 175 256' },
  { id: 1, x: 124, y: 98, r: 26, rot: -8, variant: 'cream', stemPath: 'M124 98 Q144 178 177 256' },
  {
    id: 2,
    x: 180,
    y: 71,
    r: 27,
    rot: 0,
    variant: 'sage',
    stemPath: 'M180 71 Q179 162 180 256',
    isMilestone3: true,
  },
  { id: 3, x: 236, y: 98, r: 26, rot: 8, variant: 'cream', stemPath: 'M236 98 Q216 178 183 256' },
  { id: 4, x: 265, y: 164, r: 26, rot: 16, variant: 'blush', stemPath: 'M265 164 Q238 214 185 256' },
];

const CENTER_SUNFLOWER = { id: 5, x: 180, y: 150, r: 41, stemPath: 'M180 150 L180 256' };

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

function getDaysLeft(iso) {
  if (!iso) return null;
  const diff = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

function formatValidityPeriod(days) {
  const n = Number(days || 0);
  if (n <= 0) return null;
  if (n === 365) return '1 year';
  if (n === 730) return '2 years';
  if (n === 180) return '6 months';
  if (n === 90) return '90 days';
  return `${n} days`;
}

function SpiralRose({ flower, stamped, isNext, isSelected, isJustStamped, onSelect }) {
  const { id, x, y, r, rot = 0, variant, isMilestone3 } = flower;

  const outerGrad =
    variant === 'sage'
      ? 'url(#roseSageOuter)'
      : variant === 'blush'
        ? 'url(#roseBlushOuter)'
        : 'url(#roseCreamOuter)';

  const innerGrad =
    variant === 'sage'
      ? 'url(#roseSageInner)'
      : variant === 'blush'
        ? 'url(#roseBlushInner)'
        : 'url(#roseCreamInner)';

  const strokeColor = isSelected
    ? '#3F3028'
    : stamped
      ? isMilestone3
        ? '#556949'
        : variant === 'blush'
          ? '#AD6A5D'
          : '#A28162'
      : isNext
        ? '#876D54'
        : '#CBB8A1';

  const coreFill = stamped
    ? isMilestone3
      ? '#617454'
      : variant === 'blush'
        ? '#C57064'
        : '#C99B6B'
    : isMilestone3
      ? '#EEF3E9'
      : '#F4EDE1';

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={() => stamped && onSelect(id)}
      style={{ cursor: stamped ? 'pointer' : 'default' }}
      className={`${isNext ? 'petal-next-pulse' : ''} ${isJustStamped ? 'bloom-pop' : ''}`}
    >
      {/* Green calyx sepals peeking behind rose */}
      {stamped &&
        [18, 90, 162, 234, 306].map((deg) => (
          <path
            key={deg}
            d={`M0 0 L-3.5 ${-r * 0.78} L0 ${-r * 1.06} L3.5 ${-r * 0.78} Z`}
            fill="#6E845F"
            stroke="#4A5C3F"
            strokeWidth="0.7"
            opacity="0.88"
            transform={`rotate(${deg + rot})`}
          />
        ))}

      {/* Outer Ring: 5 Rounded Cupped Rose Petals */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg + rot})`}>
          <path
            d={`M0 ${-r * 0.15} C${-r * 0.62} ${-r * 0.25}, ${-r * 0.68} ${-r * 0.94}, 0 ${-r * 0.98} C${r * 0.68} ${-r * 0.94}, ${r * 0.62} ${-r * 0.25}, 0 ${-r * 0.15} Z`}
            fill={stamped ? outerGrad : '#FCF9F3'}
            stroke={strokeColor}
            strokeWidth={isSelected ? '2' : stamped ? '1.35' : isNext ? '1.45' : '1.15'}
            strokeDasharray={stamped ? 'none' : isNext ? '4 3' : '2.5 3'}
            filter={stamped ? 'url(#softDrop)' : undefined}
          />
        </g>
      ))}

      {/* Middle Ring: 4 Overlapping Inner Rose Petals */}
      {[25, 115, 205, 295].map((deg) => (
        <g key={deg} transform={`rotate(${deg + rot})`}>
          <path
            d={`M0 ${-r * 0.08} C${-r * 0.44} ${-r * 0.18}, ${-r * 0.46} ${-r * 0.68}, 0 ${-r * 0.72} C${r * 0.46} ${-r * 0.68}, ${r * 0.44} ${-r * 0.18}, 0 ${-r * 0.08} Z`}
            fill={stamped ? innerGrad : '#FAF6EE'}
            stroke={strokeColor}
            strokeWidth={stamped ? '1.15' : '1'}
            strokeDasharray={stamped ? 'none' : '2 2.5'}
          />
        </g>
      ))}

      {/* Inner Rose Swirl Disc */}
      <circle
        cx="0"
        cy="0"
        r={r * 0.42}
        fill={coreFill}
        stroke={stamped ? (isMilestone3 ? '#44553A' : '#8D5248') : isMilestone3 ? '#8DA07D' : '#D4C1A8'}
        strokeWidth="1.3"
      />

      {/* Delicate Rose Spiral Accent when stamped */}
      {stamped && (
        <circle
          cx="0"
          cy="0"
          r={r * 0.31}
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1"
          strokeDasharray="7 3"
        />
      )}

      {stamped ? (
        <path
          d="M-4.1 0.4 L-1.1 3.5 L4.6 -3.1"
          fill="none"
          stroke="#FCF9F3"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <text
          x="0"
          y="3.8"
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="800"
          fill={isMilestone3 ? '#4B5D40' : '#8A7058'}
        >
          {id + 1}
        </text>
      )}

      {isMilestone3 && !stamped && (
        <g transform={`translate(0, ${-r - 10})`}>
          <rect x="-18" y="-8" width="36" height="13.5" rx="6.75" fill="#E6EDE0" stroke="#8DA07D" strokeWidth="1" />
          <text x="0" y="1" textAnchor="middle" fontSize="6.8" fontWeight="800" fill="#46573C" letterSpacing="0.06em">
            PERK
          </text>
        </g>
      )}
    </g>
  );
}

export function FlowerLoyaltyCard({ customer, settings, justStampedIndex = null }) {
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);
  const [copiedMini, setCopiedMini] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const stamps = customer?.stamps || [];
  const count = stamps.length;
  const isFullBloom = count >= 6;
  const hasMilestone3 = count >= 3;

  const activeExpiryIso = isFullBloom ? customer.rewardExpiresAt : customer.cardExpiresAt;
  const daysLeft = getDaysLeft(activeExpiryIso);
  const isExpiringSoon = daysLeft !== null && daysLeft <= 30;
  const cardValidityLabel = formatValidityPeriod(settings?.cardValidityDays ?? 365);
  const rewardValidityLabel = formatValidityPeriod(settings?.rewardValidityDays ?? 90);

  const activeDetails =
    selectedSlot !== null && stamps[selectedSlot]
      ? { index: selectedSlot, ...stamps[selectedSlot] }
      : count > 0
        ? { index: count - 1, ...stamps[count - 1] }
        : null;

  const copyVoucherMessage = async () => {
    if (!customer?.rewardVoucher) return;
    const validLine = customer.rewardExpiresAt ? `\nValid Until: ${formatDate(customer.rewardExpiresAt)}` : '';
    const text = `Hi ${settings.shopName}! I completed my 6/6 Bouquet Loyalty Card! 💐\nName: ${customer.name}\nMobile: ${customer.phone}\nVoucher Code: ${customer.rewardVoucher}\nReward: ${settings.final6Reward}${validLine}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedVoucher(true);
      setTimeout(() => setCopiedVoucher(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const copyMiniPerkMessage = async () => {
    const codeLine = customer?.miniRewardVoucher ? `\nMini Code: ${customer.miniRewardVoucher}` : '';
    const text = `Hi ${settings.shopName}! I reached my 3rd Flower Milestone! 🌸\nName: ${customer.name}\nMobile: ${customer.phone}${codeLine}\nMilestone Reward: ${settings.milestone3Reward}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMini(true);
      setTimeout(() => setCopiedMini(false), 2200);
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
            Handcrafted Bouquet Card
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
            {count} / 6 {isFullBloom ? 'Full Bouquet!' : 'Flowers'}
          </div>

          {/* Mini 6-flower progress bar */}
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

      {/* Validity / Expiry Strip */}
      {activeExpiryIso ? (
        <div
          style={{
            marginBottom: '12px',
            padding: '8px 12px',
            borderRadius: '12px',
            background: isExpiringSoon ? '#FDF1EF' : '#F4EDE1',
            border: `1px solid ${isExpiringSoon ? '#E0B4AE' : 'var(--kraft-border)'}`,
            color: isExpiringSoon ? '#8B2E24' : 'var(--cocoa)',
            fontSize: '0.78rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Clock size={14} />
            {isFullBloom ? (
              <>
                Reward valid until <strong style={{ color: 'var(--espresso)' }}>{formatDate(activeExpiryIso)}</strong>
              </>
            ) : (
              <>
                Card valid until <strong style={{ color: 'var(--espresso)' }}>{formatDate(activeExpiryIso)}</strong>
              </>
            )}
          </span>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              color: isExpiringSoon ? 'var(--danger)' : 'var(--sage)',
            }}
          >
            {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left{!isFullBloom ? ' • Order extends validity' : ''}
          </span>
        </div>
      ) : count === 0 && customer.lastExpiredNotice ? (
        <div
          style={{
            marginBottom: '12px',
            padding: '9px 12px',
            borderRadius: '12px',
            background: '#FDF1EF',
            border: '1px solid #E0B4AE',
            color: '#7E2E26',
            fontSize: '0.78rem',
            fontWeight: 600,
          }}
        >
          {customer.lastExpiredNotice.type === 'reward'
            ? `Your previous reward voucher expired on ${formatDate(customer.lastExpiredNotice.expiredAt)}. Place a new order to start blooming again!`
            : `Your previous ${customer.lastExpiredNotice.expiredCount || ''}-flower card expired on ${formatDate(customer.lastExpiredNotice.expiredAt)}. Place a new order to start fresh!`}
        </div>
      ) : count === 0 && cardValidityLabel ? (
        <div
          style={{
            marginBottom: '12px',
            padding: '7px 12px',
            borderRadius: '12px',
            background: '#F4EDE1',
            border: '1px solid var(--kraft-border)',
            color: 'var(--cocoa)',
            fontSize: '0.76rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <Clock size={13} />
          <span>Valid for {cardValidityLabel} from your first bouquet stamp</span>
        </div>
      ) : null}

      {/* Bouquet with 6 Flowers SVG Canvas */}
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
            marginBottom: '2px',
          }}
        >
          {isFullBloom
            ? '5 roses & your center sunflower bloomed — bouquet reward unlocked!'
            : count === 5
              ? '1 more order to bloom the 6th center sunflower & unlock your reward!'
              : 'Collect 5 roses around, then bloom the 6th center sunflower.'}
        </div>

        <svg
          viewBox="0 0 360 370"
          style={{ width: '100%', maxWidth: '352px', display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`Mixed rose and sunflower bouquet loyalty card showing ${count} of 6 flowers`}
        >
          <defs>
            <linearGradient id="kraftBack" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#DFC6A7" />
              <stop offset="100%" stopColor="#BE9C76" />
            </linearGradient>
            <linearGradient id="kraftFlapLeft" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EFE0CB" />
              <stop offset="65%" stopColor="#D8BC9B" />
              <stop offset="100%" stopColor="#BD9A75" />
            </linearGradient>
            <linearGradient id="kraftFlapRight" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#EAD7BE" />
              <stop offset="65%" stopColor="#CFAF8B" />
              <stop offset="100%" stopColor="#B38F6A" />
            </linearGradient>

            {/* Rose Gradients */}
            <linearGradient id="roseBlushOuter" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF6F3" />
              <stop offset="55%" stopColor="#F4C7BC" />
              <stop offset="100%" stopColor="#D99082" />
            </linearGradient>
            <linearGradient id="roseBlushInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFEAE3" />
              <stop offset="100%" stopColor="#CF7E70" />
            </linearGradient>
            <linearGradient id="roseCreamOuter" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#FAF0E3" />
              <stop offset="100%" stopColor="#E4C6A6" />
            </linearGradient>
            <linearGradient id="roseCreamInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF9" />
              <stop offset="100%" stopColor="#D8B38F" />
            </linearGradient>
            <linearGradient id="roseSageOuter" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#E9F2E1" />
              <stop offset="100%" stopColor="#BACFA9" />
            </linearGradient>
            <linearGradient id="roseSageInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F3F8EE" />
              <stop offset="100%" stopColor="#9AB685" />
            </linearGradient>

            {/* Center Sunflower Gradients */}
            <linearGradient id="sunflowerOuter" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFE873" />
              <stop offset="55%" stopColor="#F5BA32" />
              <stop offset="100%" stopColor="#D68615" />
            </linearGradient>
            <linearGradient id="sunflowerInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF199" />
              <stop offset="100%" stopColor="#EA9F1E" />
            </linearGradient>
            <radialGradient id="sunflowerSeedCore" cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#6D4B3A" />
              <stop offset="65%" stopColor="#462E22" />
              <stop offset="100%" stopColor="#2C1B13" />
            </radialGradient>

            <filter id="softDrop" x="-18%" y="-18%" width="136%" height="136%">
              <feDropShadow dx="0" dy="2.8" stdDeviation="2.8" floodColor="#3F3028" floodOpacity="0.15" />
            </filter>
          </defs>

          {/* Soft circular boutique halo */}
          <circle
            cx="180"
            cy="152"
            r="134"
            fill="none"
            stroke="#D4C1A8"
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.65"
          />

          {/* Outer Pleated Kraft Paper Wings (Left & Right) */}
          <path
            d="M180 348 L52 174 Q64 134 106 116 L180 264 Z"
            fill="#C9A882"
            stroke="#9D7D5C"
            strokeWidth="1.4"
          />
          <path
            d="M180 348 L308 174 Q296 134 254 116 L180 264 Z"
            fill="#C9A882"
            stroke="#9D7D5C"
            strokeWidth="1.4"
          />

          {/* Main Back Kraft Paper Fan */}
          <path
            d="M180 348 L66 168 Q102 106 180 96 Q258 106 294 168 Z"
            fill="url(#kraftBack)"
            stroke="#9D7D5C"
            strokeWidth="1.6"
            filter="url(#softDrop)"
          />

          {/* Scalloped Soft Ivory Tissue Paper Lining */}
          <path
            d="M180 320 L82 172 Q96 142 118 134 Q134 112 158 112 Q180 96 202 112 Q226 112 242 134 Q264 142 278 172 Z"
            fill="#FAF5EC"
            stroke="#D9C8B2"
            strokeWidth="1.3"
          />

          {/* Multi-Leaf Eucalyptus Sprigs & Baby's Breath Sprays */}
          <g opacity={count >= 1 ? 0.96 : 0.68}>
            {/* Left Eucalyptus Stem & Leaves */}
            <path d="M128 214 Q96 168 68 122" stroke="#556949" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <ellipse cx="76" cy="134" rx="10" ry="6.5" transform="rotate(-35 76 134)" fill="#788F69" stroke="#4D5F42" strokeWidth="1.1" />
            <ellipse cx="94" cy="148" rx="11" ry="7" transform="rotate(20 94 148)" fill="#647956" stroke="#4D5F42" strokeWidth="1.1" />
            <ellipse cx="86" cy="170" rx="11.5" ry="7.2" transform="rotate(-30 86 170)" fill="#788F69" stroke="#4D5F42" strokeWidth="1.1" />
            <ellipse cx="110" cy="184" rx="10.5" ry="6.8" transform="rotate(22 110 184)" fill="#647956" stroke="#4D5F42" strokeWidth="1.1" />

            {/* Right Eucalyptus Stem & Leaves */}
            <path d="M232 214 Q264 168 292 122" stroke="#556949" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            <ellipse cx="284" cy="134" rx="10" ry="6.5" transform="rotate(35 284 134)" fill="#788F69" stroke="#4D5F42" strokeWidth="1.1" />
            <ellipse cx="266" cy="148" rx="11" ry="7" transform="rotate(-20 266 148)" fill="#647956" stroke="#4D5F42" strokeWidth="1.1" />
            <ellipse cx="274" cy="170" rx="11.5" ry="7.2" transform="rotate(30 274 170)" fill="#788F69" stroke="#4D5F42" strokeWidth="1.1" />
            <ellipse cx="250" cy="184" rx="10.5" ry="6.8" transform="rotate(-22 250 184)" fill="#647956" stroke="#4D5F42" strokeWidth="1.1" />

            {/* Top Foliage Crown Leaves */}
            <path d="M148 112 C136 90, 138 66, 152 54 C162 70, 158 94, 148 112 Z" fill="#7D936E" stroke="#4D5F42" strokeWidth="1.1" />
            <path d="M212 112 C224 90, 222 66, 208 54 C198 70, 202 94, 212 112 Z" fill="#7D936E" stroke="#4D5F42" strokeWidth="1.1" />

            {/* Baby's Breath (Gypsophila) Clusters */}
            {[
              { x: 96, y: 112 },
              { x: 148, y: 66 },
              { x: 212, y: 66 },
              { x: 264, y: 112 },
              { x: 136, y: 142 },
              { x: 224, y: 142 },
            ].map((cluster, idx) => (
              <g key={idx} transform={`translate(${cluster.x}, ${cluster.y})`}>
                <circle cx="-4" cy="2" r="3" fill="#FFFFFF" stroke="#CBB8A1" strokeWidth="0.9" />
                <circle cx="3.5" cy="-2.5" r="2.8" fill="#FFFFFF" stroke="#CBB8A1" strokeWidth="0.9" />
                <circle cx="2" cy="4.5" r="2.5" fill="#FFFDF8" stroke="#CBB8A1" strokeWidth="0.9" />
              </g>
            ))}
          </g>

          {/* 6 Fuzzy-Wire Stems */}
          {BOUQUET_ROSES.map((f, idx) => (
            <path
              key={f.id}
              d={f.stemPath}
              stroke={idx < count ? '#617454' : '#C9C0B1'}
              strokeWidth="4.2"
              strokeLinecap="round"
              fill="none"
            />
          ))}
          <path
            d={CENTER_SUNFLOWER.stemPath}
            stroke={isFullBloom ? '#516544' : '#C9C0B1'}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Roses 1 to 5 (Bouquet Dome) */}
          {BOUQUET_ROSES.map((flower, idx) => (
            <SpiralRose
              key={flower.id}
              flower={flower}
              stamped={idx < count}
              isNext={idx === count}
              isSelected={selectedSlot === idx}
              isJustStamped={justStampedIndex === idx}
              onSelect={setSelectedSlot}
            />
          ))}

          {/* Flower #6: Giant Centerpiece Sunflower (Grand Reward) */}
          <g
            transform={`translate(${CENTER_SUNFLOWER.x}, ${CENTER_SUNFLOWER.y})`}
            onClick={() => isFullBloom && setSelectedSlot(5)}
            style={{ cursor: isFullBloom ? 'pointer' : 'default' }}
            className={`${count === 5 ? 'petal-next-pulse' : ''} ${justStampedIndex === 5 ? 'bloom-pop' : ''}`}
          >
            {/* Golden Aura when Full Bouquet */}
            <circle
              cx="0"
              cy="0"
              r="47"
              fill={isFullBloom ? 'rgba(255, 241, 184, 0.55)' : 'none'}
              stroke={isFullBloom ? '#D79734' : 'none'}
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />

            {/* Outer 16 Sunflower Ray Petals */}
            {Array.from({ length: 16 }, (_, i) => i * 22.5).map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <path
                  d="M0 -14 C-5.8 -24, -4.8 -39, 0 -44 C4.8 -39, 5.8 -24, 0 -14 Z"
                  fill={isFullBloom ? 'url(#sunflowerOuter)' : '#FCF9F3'}
                  stroke={
                    selectedSlot === 5
                      ? '#3F3028'
                      : isFullBloom
                        ? '#BD7612'
                        : count === 5
                          ? '#D79734'
                          : '#CBB8A1'
                  }
                  strokeWidth={isFullBloom ? '1.25' : count === 5 ? '1.35' : '1.05'}
                  strokeDasharray={isFullBloom ? 'none' : count === 5 ? '3.5 2.5' : '2 2.5'}
                  filter={isFullBloom ? 'url(#softDrop)' : undefined}
                />
              </g>
            ))}

            {/* Inner 16 Sunflower Ray Petals (staggered) */}
            {Array.from({ length: 16 }, (_, i) => i * 22.5 + 11.25).map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <path
                  d="M0 -12 C-4.8 -20, -4 -33, 0 -37.5 C4 -33, 4.8 -20, 0 -12 Z"
                  fill={isFullBloom ? 'url(#sunflowerInner)' : '#FAF5EB'}
                  stroke={isFullBloom ? '#CA8318' : '#D4C1A8'}
                  strokeWidth="1"
                  strokeDasharray={isFullBloom ? 'none' : '2 2.5'}
                />
              </g>
            ))}

            {/* Sunflower Seed Core */}
            <circle
              cx="0"
              cy="0"
              r="20.5"
              fill={isFullBloom ? 'url(#sunflowerSeedCore)' : '#F5EFE3'}
              stroke={isFullBloom ? '#2B1A12' : count === 5 ? '#D79734' : '#D4C1A8'}
              strokeWidth="1.8"
            />

            {isFullBloom ? (
              <>
                {/* Golden seed ring dots */}
                {Array.from({ length: 12 }, (_, i) => i * 30).map((a) => (
                  <circle
                    key={a}
                    cx={Math.cos((a * Math.PI) / 180) * 16.5}
                    cy={Math.sin((a * Math.PI) / 180) * 16.5}
                    r="1.35"
                    fill="#F7CA52"
                    opacity="0.92"
                  />
                ))}
                <text x="0" y="-1" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFE78C">
                  6 / 6
                </text>
                <text x="0" y="9" textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#FFE78C" letterSpacing="0.06em">
                  REWARD
                </text>
              </>
            ) : (
              <>
                <text
                  x="0"
                  y="1"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill={count === 5 ? '#B2721D' : '#8A7058'}
                >
                  6
                </text>
                <text
                  x="0"
                  y="10.5"
                  textAnchor="middle"
                  fontSize="5.4"
                  fontWeight="800"
                  fill={count === 5 ? '#B2721D' : '#8A7058'}
                  letterSpacing="0.05em"
                >
                  {count === 5 ? 'NEXT!' : 'FREE Bouquet!!!'}
                </text>
              </>
            )}
          </g>

          {/* Layered Front Kraft Paper Wrap (Left + Overlapping Right Fold) */}
          <path
            d="M180 352 L82 204 Q130 226 196 232 L180 352 Z"
            fill="url(#kraftFlapLeft)"
            stroke="#9D7D5C"
            strokeWidth="1.5"
            filter="url(#softDrop)"
          />
          <path
            d="M180 352 L278 204 Q226 226 156 236 L180 352 Z"
            fill="url(#kraftFlapRight)"
            stroke="#9D7D5C"
            strokeWidth="1.5"
            filter="url(#softDrop)"
          />
          {/* Bottom Wrap Cuff */}
          <path
            d="M161 276 L180 354 L199 276 Q180 284 161 276 Z"
            fill="#C7A681"
            stroke="#9D7D5C"
            strokeWidth="1.3"
          />

          {/* Sage Satin Ribbon Collar & Double-Loop Bow */}
          <path
            d="M132 252 Q180 264 228 252 L223 266 Q180 278 137 266 Z"
            fill="#5D7150"
            stroke="#445439"
            strokeWidth="1.3"
          />
          {/* Ribbon Tails */}
          <path d="M174 265 L150 310 L163 305 L178 269 Z" fill="#5D7150" stroke="#445439" strokeWidth="1.15" />
          <path d="M186 265 L210 310 L197 305 L182 269 Z" fill="#5D7150" stroke="#445439" strokeWidth="1.15" />
          {/* Outer Bow Loops */}
          <path
            d="M180 260 C150 238, 132 252, 144 270 C154 280, 171 268, 180 260 Z"
            fill="#758B67"
            stroke="#445439"
            strokeWidth="1.3"
          />
          <path
            d="M180 260 C210 238, 228 252, 216 270 C206 280, 189 268, 180 260 Z"
            fill="#758B67"
            stroke="#445439"
            strokeWidth="1.3"
          />
          {/* Inner Bow Folds */}
          <path d="M177 259 C161 250, 151 257, 158 265" fill="none" stroke="#445439" strokeWidth="1" opacity="0.65" />
          <path d="M183 259 C199 250, 209 257, 202 265" fill="none" stroke="#445439" strokeWidth="1" opacity="0.65" />
          {/* Bow Knot */}
          <rect x="173" y="253" width="14" height="13" rx="5" fill="#4E6042" stroke="#3B4931" strokeWidth="1.3" />

          {/* Hanging Cream J&Y Keepsake Tag with Twine */}
          <path d="M183 266 Q198 274 202 280" stroke="#9A7E63" strokeWidth="1.1" fill="none" />
          <g transform="translate(195, 276) rotate(14)">
            <rect x="0" y="0" width="32" height="19" rx="4.5" fill="#FCF9F3" stroke="#A58565" strokeWidth="1.15" filter="url(#softDrop)" />
            <circle cx="5" cy="9.5" r="1.4" fill="#A58565" />
            <text x="18.5" y="12.2" textAnchor="middle" fontSize="7.4" fontWeight="800" fill="#43342C" letterSpacing="0.04em">
              J&amp;Y
            </text>
          </g>

          {/* Celebratory sparkles when bouquet is 6/6 */}
          {isFullBloom && (
            <g className="float-sparkle" fill="#D79734" opacity="0.94">
              <path d="M44 68 L47 59 L50 68 L59 71 L50 74 L47 83 L44 74 L35 71 Z" />
              <path d="M312 72 L314 65 L316 72 L323 74 L316 76 L314 83 L312 76 L305 74 Z" />
              <path d="M306 232 L308 227 L310 232 L315 234 L310 236 L308 241 L306 236 L301 234 Z" />
            </g>
          )}
        </svg>

        {/* Active Stamp Detail Pill + History Toggle */}
        {activeDetails && (
          <div style={{ marginTop: '6px' }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.85)',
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
                  {activeDetails.index === 5 ? 'Center Sunflower #6' : `Rose #${activeDetails.index + 1}`}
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
                {showHistory ? 'Hide all stamped orders' : `View all ${count} stamped flowers`}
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
                      <strong>{idx === 5 ? 'Center Sunflower #6' : `Rose #${idx + 1}`}</strong> •{' '}
                      {st.note || 'Bouquet Order'}
                    </span>
                    <span style={{ color: 'var(--cocoa)' }}>{formatDate(st.stampedAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3rd Purchase Milestone Banner */}
      {hasMilestone3 && !isFullBloom && (
        customer.miniRewardClaimed ? (
          <div
            style={{
              background: '#F4F7F1',
              border: '1px solid #B8C9AC',
              borderRadius: '18px',
              padding: '12px 16px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#3F5234', fontWeight: 700, fontSize: '0.86rem' }}>
              <Check size={16} />
              <span>3rd Purchase Mini-Freebie Claimed</span>
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--cocoa)', fontWeight: 600 }}>
              {settings.milestone3Reward}
              {customer.miniRewardClaimedAt ? ` • ${formatDate(customer.miniRewardClaimedAt)}` : ''}
            </div>
          </div>
        ) : (
          <div
            className="bloom-pop"
            style={{
              background: 'linear-gradient(135deg, #EDF3E8 0%, #DCE7D3 100%)',
              border: '1.5px solid #8DA37D',
              borderRadius: '18px',
              padding: '14px 16px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#3F5234', fontWeight: 700, fontSize: '0.86rem' }}>
                <Gift size={16} />
                <span>3rd Purchase Milestone Unlocked!</span>
              </div>
              <div style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--espresso)', marginTop: '3px' }}>
                {settings.milestone3Reward}
              </div>
              {customer.miniRewardVoucher && (
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#4B603E', marginTop: '2px' }}>
                  Mini Code: {customer.miniRewardVoucher}
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn-sage"
              onClick={copyMiniPerkMessage}
              style={{ padding: '8px 13px', fontSize: '0.8rem' }}
            >
              {copiedMini ? <Check size={14} /> : <Copy size={14} />}
              {copiedMini ? 'Copied for Chat!' : 'Claim Mini Freebie'}
            </button>
          </div>
        )
      )}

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
            <span>Bouquet Complete! Reward Unlocked</span>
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
            {customer.rewardExpiresAt ? (
              <>
                {' '}
                <strong>Valid until {formatDate(customer.rewardExpiresAt)}</strong> ({daysLeft}{' '}
                {daysLeft === 1 ? 'day' : 'days'} left).
              </>
            ) : null}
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
            3rd Flower Milestone {customer.miniRewardClaimed ? '• Claimed' : hasMilestone3 ? '• Unlocked' : ''}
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
            6th Center Flower {isFullBloom ? '• Ready!' : ''}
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
        <span>
          {settings.minSpendNote}
          {cardValidityLabel ? ` • Card valid for ${cardValidityLabel}` : ''}
          {rewardValidityLabel ? ` • Reward valid ${rewardValidityLabel}` : ''}
        </span>
        {customer.completedFlowers > 0 && (
          <span style={{ fontWeight: 700, color: 'var(--sage)' }}>
            Completed Bouquets: {customer.completedFlowers}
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
