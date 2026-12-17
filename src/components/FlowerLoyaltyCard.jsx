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

// 5 outer sculpted flowers in a balanced bouquet dome + 6th hero centerpiece flower
const BOUQUET_FLOWERS = [
  { id: 0, x: 96, y: 162, r: 27, rot: -20, variant: 'blush', stemPath: 'M96 162 Q122 212 175 256' },
  { id: 1, x: 126, y: 98, r: 27, rot: -10, variant: 'ivory', stemPath: 'M126 98 Q144 178 177 256' },
  {
    id: 2,
    x: 180,
    y: 72,
    r: 28,
    rot: 0,
    variant: 'sage',
    stemPath: 'M180 72 Q179 162 180 256',
    isMilestone3: true,
  },
  { id: 3, x: 234, y: 98, r: 27, rot: 10, variant: 'ivory', stemPath: 'M234 98 Q216 178 183 256' },
  { id: 4, x: 264, y: 162, r: 27, rot: 20, variant: 'blush', stemPath: 'M264 162 Q238 212 185 256' },
];

const HERO_FLOWER = { id: 5, x: 180, y: 150, r: 35, stemPath: 'M180 150 L180 256' };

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
  const { id, x, y, r, rot = 0, variant, isMilestone3 } = flower;
  const fillGrad =
    variant === 'sage'
      ? 'url(#flowerMilestone)'
      : variant === 'blush'
        ? 'url(#flowerBlush)'
        : 'url(#flowerStamped)';

  const strokeColor = isSelected
    ? '#3F3028'
    : stamped
      ? isMilestone3
        ? '#556949'
        : '#9A7D62'
      : isNext
        ? '#876D54'
        : '#CBB8A1';

  const petalLen = r * 1.12;
  const petalWid = r * 0.48;
  const petalPath = `M0 0 C${-petalWid} ${-petalLen * 0.28}, ${-petalWid * 0.92} ${-petalLen * 0.8}, 0 ${-petalLen} C${petalWid * 0.92} ${-petalLen * 0.8}, ${petalWid} ${-petalLen * 0.28}, 0 0 Z`;

  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={() => stamped && onSelect(id)}
      style={{ cursor: stamped ? 'pointer' : 'default' }}
      className={`${isNext ? 'petal-next-pulse' : ''} ${isJustStamped ? 'bloom-pop' : ''}`}
    >
      {/* Subtle sepal tips between petals when stamped */}
      {stamped &&
        [36, 108, 180, 252, 324].map((deg) => (
          <path
            key={deg}
            d={`M0 0 L-3 ${-r * 0.54} L0 ${-r * 0.68} L3 ${-r * 0.54} Z`}
            fill="#7D926D"
            opacity="0.7"
            transform={`rotate(${deg + rot})`}
          />
        ))}

      {/* 5 Sculpted Lily-style Petals */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <g key={deg} transform={`rotate(${deg + rot})`}>
          <path
            d={petalPath}
            fill={stamped ? fillGrad : '#FCF9F3'}
            stroke={strokeColor}
            strokeWidth={isSelected ? '2.1' : stamped ? '1.55' : isNext ? '1.55' : '1.2'}
            strokeDasharray={stamped ? 'none' : isNext ? '4 3' : '2.5 3'}
            filter={stamped ? 'url(#softDrop)' : undefined}
          />
          {stamped && (
            <path
              d={`M0 ${-r * 0.2} Q1.2 ${-petalLen * 0.54} 0 ${-petalLen * 0.82}`}
              stroke={isMilestone3 ? '#617454' : '#C99B74'}
              strokeWidth="1"
              strokeDasharray="2 2"
              fill="none"
              opacity="0.65"
            />
          )}
        </g>
      ))}

      {/* Flower Center Core */}
      <circle
        cx="0"
        cy="0"
        r={r * 0.42}
        fill={stamped ? (isMilestone3 ? '#617454' : '#E3A746') : isMilestone3 ? '#EEF3E9' : '#F4EDE1'}
        stroke={stamped ? (isMilestone3 ? '#46573C' : '#9E681E') : isMilestone3 ? '#8DA07D' : '#D4C1A8'}
        strokeWidth="1.4"
      />

      {stamped ? (
        <path
          d="M-4.3 0.4 L-1.1 3.6 L4.7 -3.1"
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
        <g transform={`translate(0, ${-r - 11})`}>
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
          viewBox="0 0 360 370"
          style={{ width: '100%', maxWidth: '352px', display: 'block', margin: '0 auto' }}
          role="img"
          aria-label={`Bouquet loyalty card showing ${count} of 6 flowers`}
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
            <linearGradient id="flowerStamped" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#FAF0E4" />
              <stop offset="100%" stopColor="#E6CBAE" />
            </linearGradient>
            <linearGradient id="flowerBlush" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F9E8DF" />
              <stop offset="100%" stopColor="#E6BFA9" />
            </linearGradient>
            <linearGradient id="flowerMilestone" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="58%" stopColor="#ECF4E5" />
              <stop offset="100%" stopColor="#C4D6B5" />
            </linearGradient>
            <linearGradient id="heroPetalOuter" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="60%" stopColor="#FBF0D3" />
              <stop offset="100%" stopColor="#E8C276" />
            </linearGradient>
            <linearGradient id="heroPetalInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#F5DDA4" />
            </linearGradient>
            <radialGradient id="centerGold" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFF4C8" />
              <stop offset="55%" stopColor="#E6B04F" />
              <stop offset="100%" stopColor="#B8771E" />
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
          {BOUQUET_FLOWERS.map((f, idx) => (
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
            d={HERO_FLOWER.stemPath}
            stroke={isFullBloom ? '#516544' : '#C9C0B1'}
            strokeWidth="4.8"
            strokeLinecap="round"
            fill="none"
          />

          {/* Flowers 1 to 5 (Bouquet Dome) */}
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

          {/* Flower #6: Double-Layered Hero Center Flower (Grand Reward) */}
          <g
            transform={`translate(${HERO_FLOWER.x}, ${HERO_FLOWER.y})`}
            onClick={() => isFullBloom && setSelectedSlot(5)}
            style={{ cursor: isFullBloom ? 'pointer' : 'default' }}
            className={`${count === 5 ? 'petal-next-pulse' : ''} ${justStampedIndex === 5 ? 'bloom-pop' : ''}`}
          >
            {/* Golden Aura when Full Bouquet */}
            <circle
              cx="0"
              cy="0"
              r="42"
              fill={isFullBloom ? 'rgba(253, 243, 220, 0.78)' : 'none'}
              stroke={isFullBloom ? '#D79734' : 'none'}
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />

            {/* Outer 6 Sculpted Hero Petals */}
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <path
                  d="M0 0 C-15 -11, -14 -32, 0 -39 C14 -32, 15 -11, 0 0 Z"
                  fill={isFullBloom ? 'url(#heroPetalOuter)' : '#FCF9F3'}
                  stroke={
                    selectedSlot === 5
                      ? '#3F3028'
                      : isFullBloom
                        ? '#C58628'
                        : count === 5
                          ? '#D79734'
                          : '#CBB8A1'
                  }
                  strokeWidth={isFullBloom ? '1.75' : count === 5 ? '1.7' : '1.3'}
                  strokeDasharray={isFullBloom ? 'none' : count === 5 ? '4 3' : '2.5 3'}
                  filter={isFullBloom ? 'url(#softDrop)' : undefined}
                />
              </g>
            ))}

            {/* Inner Staggered 6 Petals (gives lush 3D floral depth) */}
            {[30, 90, 150, 210, 270, 330].map((deg) => (
              <g key={deg} transform={`rotate(${deg})`}>
                <path
                  d="M0 0 C-10 -8, -10 -24, 0 -29 C10 -24, 10 -8, 0 0 Z"
                  fill={isFullBloom ? 'url(#heroPetalInner)' : '#FAF6EE'}
                  stroke={isFullBloom ? '#D49A3B' : '#D4C1A8'}
                  strokeWidth="1.2"
                  strokeDasharray={isFullBloom ? 'none' : '2 2.5'}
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
                {[0, 60, 120, 180, 240, 300].map((a) => (
                  <circle
                    key={a}
                    cx={Math.cos((a * Math.PI) / 180) * 14}
                    cy={Math.sin((a * Math.PI) / 180) * 14}
                    r="1.4"
                    fill="#FFF7DC"
                  />
                ))}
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
                  fontSize="12.5"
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
