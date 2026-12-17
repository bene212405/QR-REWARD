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

// 5 outer flowers arranged in a lush dome + 6th hero flower in the center of the bouquet
const BOUQUET_FLOWERS = [
  { id: 0, x: 104, y: 158, r: 25, rot: -18, stemPath: 'M104 158 Q128 206 176 248' },
  { id: 1, x: 130, y: 96, r: 25, rot: -8, stemPath: 'M130 96 Q148 176 178 248' },
  { id: 2, x: 180, y: 72, r: 26, rot: 0, stemPath: 'M180 72 Q178 160 180 248', isMilestone3: true },
  { id: 3, x: 230, y: 96, r: 25, rot: 8, stemPath: 'M230 96 Q212 176 182 248' },
  { id: 4, x: 256, y: 158, r: 25, rot: 18, stemPath: 'M256 158 Q232 206 184 248' },
];

const HERO_FLOWER = { id: 5, x: 180, y: 146, r: 32, stemPath: 'M180 146 L180 248' };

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

function MiniBloom({ flower, stamped, isNext, isSelected, isJustStamped, onSelect }) {
  const { id, x, y, r, rot = 0, isMilestone3 } = flower;
  const fillGrad = isMilestone3 ? 'url(#flowerMilestone)' : 'url(#flowerStamped)';
  const strokeColor = isSelected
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
      transform={`translate(${x}, ${y})`}
      onClick={() => stamped && onSelect(id)}
      style={{ cursor: stamped ? 'pointer' : 'default' }}
      className={`${isNext ? 'petal-next-pulse' : ''} ${isJustStamped ? 'bloom-pop' : ''}`}
    >
      {/* 5 Flower Petals around center */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg + rot})`}>
          <ellipse
            cx="0"
            cy={-r * 0.56}
            rx={r * 0.38}
            ry={r * 0.52}
            fill={stamped ? fillGrad : '#FCF9F3'}
            stroke={strokeColor}
            strokeWidth={isSelected ? '2.2' : stamped ? '1.7' : isNext ? '1.6' : '1.25'}
            strokeDasharray={stamped ? 'none' : isNext ? '4 3' : '2.5 3'}
            filter={stamped ? 'url(#softDrop)' : undefined}
          />
          {stamped && (
            <path
              d={`M0 ${-r * 0.25} L0 ${-r * 0.78}`}
              stroke={isMilestone3 ? '#617454' : '#C59A74'}
              strokeWidth="1"
              strokeDasharray="2 2"
              opacity="0.65"
            />
          )}
        </g>
      ))}

      {/* Flower Center Disc */}
      <circle
        cx="0"
        cy="0"
        r={r * 0.43}
        fill={stamped ? (isMilestone3 ? '#617454' : '#E2A647') : isMilestone3 ? '#EEF3E9' : '#F4EDE1'}
        stroke={stamped ? (isMilestone3 ? '#46573C' : '#9E6A20') : isMilestone3 ? '#8DA07D' : '#D4C1A8'}
        strokeWidth="1.4"
      />

      {stamped ? (
        <path
          d="M-4.2 0.4 L-1.1 3.5 L4.6 -3.1"
          fill="none"
          stroke={isMilestone3 ? '#FCF9F3' : '#3F3028'}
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
        <g transform={`translate(0, ${-r - 9})`}>
          <rect x="-17" y="-8" width="34" height="13" rx="6.5" fill="#E6EDE0" stroke="#8DA07D" strokeWidth="1" />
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
    const text = `Hi ${settings.shopName}! I completed my 6/6 Bouquet Loyalty Card! 💐\nName: ${customer.name}\nMobile: ${customer.phone}\nVoucher Code: ${customer.rewardVoucher}\nReward: ${settings.final6Reward}`;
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
            ? 'All 6 handcrafted flowers bloomed in your bouquet — reward unlocked!'
            : count === 5
              ? '1 more order to bloom the 6th center flower & complete your bouquet!'
              : 'Collect 5 flowers around, then bloom the 6th center flower.'}
        </div>

        <svg
          viewBox="0 0 360 355"
          style={{ width: '100%', maxWidth: '345px', display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`Bouquet loyalty card showing ${count} of 6 flowers`}
        >
          <defs>
            <linearGradient id="kraftBack" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#DEC7AB" />
              <stop offset="100%" stopColor="#C1A17E" />
            </linearGradient>
            <linearGradient id="kraftFront" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EBD9C1" />
              <stop offset="60%" stopColor="#D6BA99" />
              <stop offset="100%" stopColor="#BC9A76" />
            </linearGradient>
            <linearGradient id="flowerStamped" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#F6E5D6" />
              <stop offset="100%" stopColor="#E4C1A3" />
            </linearGradient>
            <linearGradient id="flowerMilestone" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#ECF3E5" />
              <stop offset="100%" stopColor="#C6D7B7" />
            </linearGradient>
            <linearGradient id="heroPetal" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF7" />
              <stop offset="65%" stopColor="#FBECC8" />
              <stop offset="100%" stopColor="#E9C375" />
            </linearGradient>
            <radialGradient id="centerGold" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFF3C4" />
              <stop offset="55%" stopColor="#E6B04F" />
              <stop offset="100%" stopColor="#C28124" />
            </radialGradient>
            <filter id="softDrop" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" floodColor="#3F3028" floodOpacity="0.14" />
            </filter>
          </defs>

          {/* Soft circular halo behind bouquet */}
          <circle
            cx="180"
            cy="150"
            r="130"
            fill="none"
            stroke="#D4C1A8"
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.65"
          />

          {/* Kraft Paper Wrapper (Back Fan) */}
          <path
            d="M180 340 L68 172 Q96 122 180 108 Q264 122 292 172 Z"
            fill="url(#kraftBack)"
            stroke="#A58565"
            strokeWidth="1.6"
            filter="url(#softDrop)"
          />
          {/* Inner Cream Tissue Lining */}
          <path
            d="M180 315 L84 174 Q112 132 180 120 Q248 132 276 174 Z"
            fill="#F9F4EA"
            stroke="#DCCCB6"
            strokeWidth="1.2"
          />

          {/* Eucalyptus / Filler Foliage */}
          <g opacity={count >= 1 ? 0.92 : 0.65}>
            <path d="M98 182 C76 164, 70 142, 82 126 C98 138, 102 162, 98 182 Z" fill="#6D825E" stroke="#4D5F42" strokeWidth="1.2" />
            <path d="M262 182 C284 164, 290 142, 278 126 C262 138, 258 162, 262 182 Z" fill="#6D825E" stroke="#4D5F42" strokeWidth="1.2" />
            <path d="M124 148 C102 128, 96 102, 108 86 C122 102, 126 126, 124 148 Z" fill="#7D936E" stroke="#4D5F42" strokeWidth="1.1" />
            <path d="M236 148 C258 128, 264 102, 252 86 C238 102, 234 126, 236 148 Z" fill="#7D936E" stroke="#4D5F42" strokeWidth="1.1" />
            {/* Tiny baby's breath filler buds */}
            {[
              [92, 114],
              [154, 62],
              [206, 62],
              [268, 114],
            ].map(([bx, by], i) => (
              <circle key={i} cx={bx} cy={by} r="3.2" fill="#FFFFFF" stroke="#CBB8A1" strokeWidth="1" />
            ))}
          </g>

          {/* 6 Flower Stems (drawn before front kraft wrap) */}
          {BOUQUET_FLOWERS.map((f, idx) => (
            <path
              key={f.id}
              d={f.stemPath}
              stroke={idx < count ? '#617454' : '#C9C0B1'}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          ))}
          <path
            d={HERO_FLOWER.stemPath}
            stroke={isFullBloom ? '#536746' : '#C9C0B1'}
            strokeWidth="4.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* Flowers 1 to 5 (Outer Arc) */}
          {BOUQUET_FLOWERS.map((flower, idx) => (
            <MiniBloom
              key={flower.id}
              flower={flower}
              stamped={idx < count}
              isNext={idx === count}
              isSelected={selectedSlot === idx}
              isJustStamped={justStampedIndex === idx}
              onSelect={setSelectedSlot}
            />
          ))}

          {/* Flower #6: Hero Center Bloom (Reward) */}
          <g
            transform={`translate(${HERO_FLOWER.x}, ${HERO_FLOWER.y})`}
            onClick={() => isFullBloom && setSelectedSlot(5)}
            style={{ cursor: isFullBloom ? 'pointer' : 'default' }}
            className={`${count === 5 ? 'petal-next-pulse' : ''} ${justStampedIndex === 5 ? 'bloom-pop' : ''}`}
          >
            {/* Outer soft halo */}
            <circle
              cx="0"
              cy="0"
              r="38"
              fill={isFullBloom ? 'rgba(253, 243, 220, 0.7)' : 'none'}
              stroke={isFullBloom ? '#D79734' : 'none'}
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />

            {/* 6 Lush Hero Petals */}
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <ellipse
                  cx="0"
                  cy="-20"
                  rx="11.5"
                  ry="16.5"
                  fill={isFullBloom ? 'url(#heroPetal)' : '#FCF9F3'}
                  stroke={
                    selectedSlot === 5
                      ? '#3F3028'
                      : isFullBloom
                        ? '#C88B2B'
                        : count === 5
                          ? '#D79734'
                          : '#CBB8A1'
                  }
                  strokeWidth={isFullBloom ? '1.9' : count === 5 ? '1.8' : '1.35'}
                  strokeDasharray={isFullBloom ? 'none' : count === 5 ? '4 3' : '2.5 3'}
                  filter={isFullBloom ? 'url(#softDrop)' : undefined}
                />
              </g>
            ))}

            {/* Center Gold Core */}
            <circle
              cx="0"
              cy="0"
              r="18"
              fill={isFullBloom ? 'url(#centerGold)' : '#F5EFE3'}
              stroke={isFullBloom ? '#9E6418' : count === 5 ? '#D79734' : '#D4C1A8'}
              strokeWidth="1.7"
            />

            {isFullBloom ? (
              <>
                <text x="0" y="-1" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#3F3028">
                  6 / 6
                </text>
                <text x="0" y="8.5" textAnchor="middle" fontSize="5.8" fontWeight="800" fill="#3F3028" letterSpacing="0.06em">
                  REWARD
                </text>
              </>
            ) : (
              <>
                <text
                  x="0"
                  y="1"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="800"
                  fill={count === 5 ? '#B2721D' : '#8A7058'}
                >
                  6
                </text>
                <text
                  x="0"
                  y="10"
                  textAnchor="middle"
                  fontSize="5.5"
                  fontWeight="800"
                  fill={count === 5 ? '#B2721D' : '#8A7058'}
                  letterSpacing="0.05em"
                >
                  {count === 5 ? 'NEXT!' : 'REWARD'}
                </text>
              </>
            )}
          </g>

          {/* Front Kraft Paper Cone Wrap */}
          <path
            d="M180 342 L92 198 Q140 226 180 214 Q220 226 268 198 Z"
            fill="url(#kraftFront)"
            stroke="#9E7E5D"
            strokeWidth="1.6"
            filter="url(#softDrop)"
          />
          {/* Overlap kraft fold line */}
          <path d="M180 342 L134 218" stroke="#B69470" strokeWidth="1.2" opacity="0.7" />
          <path d="M180 342 L226 218" stroke="#B69470" strokeWidth="1.2" opacity="0.7" />

          {/* Sage Ribbon Band & Bow */}
          <path d="M132 246 Q180 258 228 246 L223 260 Q180 272 137 260 Z" fill="#617454" stroke="#47583C" strokeWidth="1.3" />
          {/* Left Bow Loop */}
          <path
            d="M180 254 C156 238, 140 248, 148 263 C156 271, 172 262, 180 254 Z"
            fill="#738865"
            stroke="#47583C"
            strokeWidth="1.3"
          />
          {/* Right Bow Loop */}
          <path
            d="M180 254 C204 238, 220 248, 212 263 C204 271, 188 262, 180 254 Z"
            fill="#738865"
            stroke="#47583C"
            strokeWidth="1.3"
          />
          {/* Ribbon Tails */}
          <path d="M175 258 L156 294 L167 291 L178 262 Z" fill="#617454" stroke="#47583C" strokeWidth="1.1" />
          <path d="M185 258 L204 294 L193 291 L182 262 Z" fill="#617454" stroke="#47583C" strokeWidth="1.1" />
          {/* Bow Knot */}
          <circle cx="180" cy="254" r="6" fill="#546648" stroke="#3F4E35" strokeWidth="1.3" />

          {/* Mini J&Y Kraft Gift Tag */}
          <g transform="translate(194, 270) rotate(12)">
            <rect x="0" y="0" width="28" height="17" rx="4" fill="#FCF9F3" stroke="#A58565" strokeWidth="1.1" />
            <text x="14" y="11" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#43342C">
              J&amp;Y
            </text>
          </g>

          {/* Celebratory sparkles when bouquet is 6/6 */}
          {isFullBloom && (
            <g className="float-sparkle" fill="#D79734" opacity="0.92">
              <path d="M48 64 L51 56 L54 64 L62 67 L54 70 L51 78 L48 70 L40 67 Z" />
              <path d="M308 72 L310 66 L312 72 L318 74 L312 76 L310 82 L308 76 L302 74 Z" />
              <path d="M302 220 L304 215 L306 220 L311 222 L306 224 L304 229 L302 224 L297 222 Z" />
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
                  {activeDetails.index === 5 ? 'Center Flower #6' : `Flower #${activeDetails.index + 1}`}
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
                      <strong>{idx === 5 ? 'Center Flower #6' : `Flower #${idx + 1}`}</strong> •{' '}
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
            3rd Flower Milestone {hasMilestone3 ? '• Unlocked' : ''}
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
        <span>{settings.minSpendNote}</span>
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
