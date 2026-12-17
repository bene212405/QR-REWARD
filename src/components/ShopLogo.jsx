import React from 'react';

export function ShopLogo({
  shopName = 'FuzzMade by J&Y',
  tagline = 'MADE BY HANDS, INSPIRED BY HEARTS.',
  subTagline = 'Handcrafted Happiness in Every Twist',
  compact = false,
}) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: compact ? '9px' : '12px',
          marginBottom: compact ? '2px' : '5px',
        }}
      >
        <svg
          width={compact ? 32 : 44}
          height={compact ? 32 : 44}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="30" fill="#EFE7D6" stroke="#C8B39B" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="26.5" fill="none" stroke="#DFD2BE" strokeWidth="1" strokeDasharray="2 3" />
          <path d="M32 49V27" stroke="#617454" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M32 43C25.5 42 21.5 37 21.5 31.5C27 31.5 31 36 32 43Z" fill="#617454" opacity="0.88" />
          <path d="M32 39.5C38.5 38.5 42.5 33.5 42.5 28C37 28 33 32.5 32 39.5Z" fill="#7B8E6C" opacity="0.88" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="17"
              rx="5.5"
              ry="9.6"
              fill="#FFFFFF"
              stroke="#C5AE96"
              strokeWidth="1.2"
              transform={`rotate(${deg} 32 27)`}
            />
          ))}
          <circle cx="32" cy="27" r="5.7" fill="#E3AA49" stroke="#8B735B" strokeWidth="1.2" />
        </svg>

        <div style={{ textAlign: 'left' }}>
          <div
            className="font-serif-brand"
            style={{
              fontSize: compact ? '1.42rem' : '2rem',
              fontWeight: 700,
              lineHeight: 1.02,
              color: 'var(--espresso)',
              letterSpacing: '-0.01em',
            }}
          >
            {shopName}
          </div>
          {!compact && (
            <div
              style={{
                fontSize: '0.74rem',
                color: 'var(--sage)',
                fontWeight: 600,
                letterSpacing: '0.03em',
                marginTop: '3px',
              }}
            >
              {subTagline}
            </div>
          )}
        </div>
      </div>

      {!compact && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            marginTop: '6px',
          }}
        >
          <span style={{ height: '1px', width: '24px', background: 'var(--kraft-border)' }} />
          <span
            style={{
              fontSize: '0.64rem',
              letterSpacing: '0.2em',
              color: 'var(--taupe)',
              fontWeight: 700,
              textTransform: 'uppercase',
            }}
          >
            {tagline}
          </span>
          <span style={{ height: '1px', width: '24px', background: 'var(--kraft-border)' }} />
        </div>
      )}
    </div>
  );
}
