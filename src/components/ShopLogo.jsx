import React from 'react';

export function ShopLogo({
  shopName = 'FuzzMade by J&Y',
  tagline = 'MADE BY HANDS, INSPIRED BY HEARTS.',
  subTagline = 'Handcrafted Happiness in Every Twist',
  compact = false,
}) {
  const logoSize = compact ? 52 : 76;

  return (
    <div style={{ textAlign: 'center' }}>
      <div
        style={{
          display: 'inline-flex',
          flexDirection: compact ? 'row' : 'column',
          alignItems: 'center',
          gap: compact ? '10px' : '8px',
          marginBottom: compact ? '2px' : '4px',
        }}
      >
        <div
          style={{
            width: `${logoSize}px`,
            height: `${logoSize}px`,
            borderRadius: '50%',
            overflow: 'hidden',
            backgroundColor: '#EDE4D3',
            border: '2px solid var(--kraft-border)',
            boxShadow: '0 8px 20px -10px rgba(63, 48, 40, 0.35), inset 0 0 0 2px rgba(255,255,255,0.45)',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src="/logo.jpg"
            alt={`${shopName} logo`}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
            }}
          />
        </div>

        <div style={{ textAlign: compact ? 'left' : 'center' }}>
          <div
            className="font-serif-brand"
            style={{
              fontSize: compact ? '1.42rem' : '2.05rem',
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
                fontSize: '0.75rem',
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
