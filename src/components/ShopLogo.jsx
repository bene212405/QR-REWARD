import React from 'react';

export function ShopLogo({ shopName = 'FuzzMade by J&Y', tagline = 'MADE BY HANDS, INSPIRED BY HEARTS.', subTagline = 'Handcrafted Happiness in Every Twist', compact = false }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: compact ? '2px' : '4px',
        }}
      >
        <svg
          width={compact ? 30 : 38}
          height={compact ? 30 : 38}
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="30" fill="#EFE7D6" stroke="#C8B39B" strokeWidth="1.5" />
          <path
            d="M32 48V28"
            stroke="#647657"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M32 42C26 41 22 36 22 31C27 31 31 35 32 42Z"
            fill="#647657"
            opacity="0.85"
          />
          <path
            d="M32 39C38 38 42 33 42 28C37 28 33 32 32 39Z"
            fill="#7B8E6C"
            opacity="0.85"
          />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="17"
              rx="5.4"
              ry="9.5"
              fill="#FFFFFF"
              stroke="#C5AE96"
              strokeWidth="1.2"
              transform={`rotate(${deg} 32 27)`}
            />
          ))}
          <circle cx="32" cy="27" r="5.5" fill="#DDA448" stroke="#8B735B" strokeWidth="1.2" />
        </svg>
        <div style={{ textAlign: 'left' }}>
          <div
            className="font-serif-brand"
            style={{
              fontSize: compact ? '1.45rem' : '1.9rem',
              fontWeight: 700,
              lineHeight: 1.05,
              color: 'var(--espresso)',
              letterSpacing: '-0.01em',
            }}
          >
            {shopName}
          </div>
          {!compact && (
            <div
              style={{
                fontSize: '0.72rem',
                color: 'var(--sage)',
                fontWeight: 600,
                letterSpacing: '0.03em',
                marginTop: '2px',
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
            fontSize: '0.66rem',
            letterSpacing: '0.2em',
            color: 'var(--taupe)',
            fontWeight: 600,
            marginTop: '6px',
            textTransform: 'uppercase',
          }}
        >
          {tagline}
        </div>
      )}
    </div>
  );
}
