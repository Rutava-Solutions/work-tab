import React, { useMemo } from 'react';
import { Avatar as S2Avatar, Badge } from '@react-spectrum/s2';
import DevicePhone from '@react-spectrum/s2/icons/DevicePhone';
import Email from '@react-spectrum/s2/icons/Email';
import GlobeGrid from '@react-spectrum/s2/icons/GlobeGrid';
import { renderQrSvg } from '../utils/qrcode.js';
import { buildVCardString } from '../utils/vcard.js';
import { Avatar } from './Avatar.jsx';

/**
 * Shared visual Business / Personal card front face used in both CardStudioModal
 * and the main dashboard showcase. Automatically adapts logo container between
 * Square (1:1) and Rectangle (wide) dimensions.
 */
export function CardFace({
  state,
  cardType = 'business',
  styleId,
  compact = false,
  qrPayloadOverride = ''
}) {
  const biz = state.business || {};
  const isPersonal = cardType === 'personal';
  const resolvedStyle = styleId || (isPersonal ? 'sleek-dark' : biz.cardStyle || 'funky-m3');
  const logoShape = !isPersonal && biz.logoShape === 'rectangle' ? 'rectangle' : 'square';

  const name = state.profile?.name || 'Your Name';
  const email = isPersonal
    ? state.profile?.email || ''
    : biz.businessEmail || state.profile?.email || '';
  const phone = isPersonal
    ? state.profile?.phone || ''
    : biz.phone || state.profile?.phone || '';

  const payload = useMemo(() => {
    if (qrPayloadOverride) return qrPayloadOverride;
    return buildVCardString(state, { compact: true, cardType });
  }, [qrPayloadOverride, state, cardType]);

  const qrPx = compact ? 52 : 66;
  const miniQrSvg = useMemo(() => renderQrSvg(payload, qrPx), [payload, qrPx]);

  const avatarEl = isPersonal ? (
    <Avatar profile={state.profile} size={compact ? 38 : 44} />
  ) : biz.logoDataUrl ? (
    logoShape === 'rectangle' ? (
      <div
        style={{
          background: 'rgba(255,255,255,0.94)',
          borderRadius: 10,
          padding: compact ? '4px 8px' : '5px 10px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          maxWidth: compact ? 124 : 152,
          height: compact ? 36 : 42,
          flexShrink: 0,
          boxShadow: '0 4px 10px rgba(0,0,0,0.16)'
        }}
      >
        <img
          src={biz.logoDataUrl}
          alt={biz.companyName || 'Business Logo'}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            width: 'auto',
            height: 'auto',
            objectFit: 'contain',
            display: 'block'
          }}
        />
      </div>
    ) : (
      <S2Avatar src={biz.logoDataUrl} alt={biz.companyName || 'Logo'} size={compact ? 38 : 44} />
    )
  ) : (
    <Avatar profile={state.profile} size={compact ? 38 : 44} />
  );

  const badgeText = isPersonal ? 'Personal' : biz.companyName || 'Business';
  const ruleColor = resolvedStyle === 'tonal-light' ? 'rgba(19,22,32,0.1)' : 'rgba(255,255,255,0.16)';

  return (
    <div
      className={`biz-card-face style-${resolvedStyle}`}
      style={
        compact
          ? { position: 'relative', inset: 'auto', width: '100%', height: '100%', padding: '16px 18px', borderRadius: 16 }
          : undefined
      }
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        {avatarEl}
        <Badge variant="neutral" fillStyle="bold" size="S">
          {badgeText}
        </Badge>
      </div>

      <div style={{ minWidth: 0 }}>
        <h3
          style={{
            margin: 0,
            fontSize: compact ? 18 : 22,
            lineHeight: 1.15,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          {name}
        </h3>
        {(isPersonal ? state.profile?.tagline : biz.role) && (
          <p
            style={{
              margin: '3px 0 0',
              opacity: 0.86,
              fontSize: compact ? 12 : 13,
              fontWeight: 500,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {isPersonal ? state.profile.tagline : biz.role}
          </p>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 10,
          paddingTop: compact ? 8 : 10,
          borderTop: `1px solid ${ruleColor}`
        }}
      >
        <div
          style={{
            fontSize: compact ? 11 : 11.5,
            lineHeight: 1.5,
            opacity: 0.94,
            minWidth: 0,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 2
          }}
        >
          {email && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
              <Email />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</span>
            </div>
          )}
          {phone && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
              <DevicePhone />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{phone}</span>
            </div>
          )}
          {!isPersonal && biz.website && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
              <GlobeGrid />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {biz.website.replace(/^https?:\/\//, '')}
              </span>
            </div>
          )}
        </div>
        <div
          className="qr-frame"
          style={{ padding: compact ? 4 : 5, borderRadius: compact ? 8 : 10, flexShrink: 0 }}
          title="Scan QR"
          dangerouslySetInnerHTML={{ __html: miniQrSvg }}
        />
      </div>
    </div>
  );
}
