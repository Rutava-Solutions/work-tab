import { generateQrMatrix } from './qrcode.js';

function cleanVCardField(str) {
  return String(str || '')
    .replace(/\r?\n/g, '\\n')
    .replace(/([,;])/g, '\\$1')
    .trim();
}

/**
 * Build a standards-compliant vCard 3.0 string combining profile + business info.
 */
export function buildVCardString(state, { compact = false, cardType = 'business' } = {}) {
  const name = (state.profile?.name || 'Work Tab User').trim();
  const parts = name.split(/\s+/);
  const first = parts[0] || '';
  const last = parts.slice(1).join(' ');

  const isPersonal = cardType === 'personal';
  const biz = state.business || {};
  const email = (isPersonal ? state.profile?.email : biz.businessEmail || state.profile?.email || '').trim();
  const phone = (isPersonal ? state.profile?.phone : biz.phone || state.profile?.phone || '').trim();

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${cleanVCardField(last)};${cleanVCardField(first)};;;`,
    `FN:${cleanVCardField(name)}`
  ];

  if (!isPersonal && biz.companyName) lines.push(`ORG:${cleanVCardField(biz.companyName)}`);
  if (!isPersonal && biz.role) lines.push(`TITLE:${cleanVCardField(biz.role)}`);
  if (phone) lines.push(`TEL;TYPE=CELL,VOICE:${phone}`);
  if (email) lines.push(`EMAIL;TYPE=INTERNET:${email}`);
  if (!isPersonal && biz.website) lines.push(`URL:${biz.website.trim()}`);
  if (!isPersonal && biz.address && !compact) lines.push(`ADR;TYPE=WORK:;;${cleanVCardField(biz.address)};;;;`);

  const noteBits = [];
  if (isPersonal && state.profile?.tagline) {
    noteBits.push(state.profile.tagline.trim());
  } else {
    if (biz.bio) noteBits.push(biz.bio.trim());
    if (!compact && Array.isArray(biz.links) && biz.links.length > 0) {
      noteBits.push(biz.links.map((l) => `${l.label}: ${l.url}`).join(' | '));
    }
  }
  if (noteBits.length > 0) {
    lines.push(`NOTE:${cleanVCardField(noteBits.join(' — '))}`);
  }

  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function downloadTextFile(filename, content, mime = 'text/vcard;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildShareBlurb(state) {
  const name = state.profile?.name || 'Me';
  const biz = state.business || {};
  const lines = [];
  lines.push(`${name}${biz.role ? ` — ${biz.role}` : ''}${biz.companyName ? ` @ ${biz.companyName}` : ''}`);
  if (biz.bio) lines.push(biz.bio);
  const email = biz.businessEmail || state.profile?.email;
  if (email) lines.push(`Email: ${email}`);
  if (biz.phone) lines.push(`Phone: ${biz.phone}`);
  if (biz.website) lines.push(`Website: ${biz.website}`);
  if (Array.isArray(biz.links) && biz.links.length > 0) {
    lines.push('');
    lines.push('Links:');
    for (const link of biz.links) {
      lines.push(`• ${link.label}: ${link.url}`);
    }
  }
  return lines.join('\n');
}

const CARD_PALETTES = {
  'funky-m3': {
    bgStart: '#1d3fd1',
    bgEnd: '#4f46e5',
    glow: 'rgba(255, 255, 255, 0.16)',
    text: '#ffffff',
    sub: 'rgba(255,255,255,0.85)',
    pillBg: 'rgba(255,255,255,0.95)',
    pillText: '#1d3fd1',
    rule: 'rgba(255,255,255,0.22)'
  },
  'tonal-light': {
    bgStart: '#ffffff',
    bgEnd: '#edf2fb',
    glow: 'rgba(59, 99, 251, 0.08)',
    text: '#131620',
    sub: '#475569',
    pillBg: '#274dea',
    pillText: '#ffffff',
    rule: 'rgba(19,22,32,0.12)'
  },
  'sleek-dark': {
    bgStart: '#0c0e14',
    bgEnd: '#1a1f2c',
    glow: 'rgba(99, 132, 255, 0.16)',
    text: '#f5f7fc',
    sub: '#a5b0c7',
    pillBg: '#3b63fb',
    pillText: '#ffffff',
    rule: 'rgba(255,255,255,0.14)'
  },
  'pop-lime': {
    bgStart: '#0f3d68',
    bgEnd: '#0d7477',
    glow: 'rgba(255, 255, 255, 0.14)',
    text: '#ffffff',
    sub: 'rgba(255,255,255,0.86)',
    pillBg: 'rgba(255,255,255,0.95)',
    pillText: '#0f3d68',
    rule: 'rgba(255,255,255,0.22)'
  }
};

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function loadImg(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Render Front or Back of a Personal or Business Card onto a 1050x600 high-DPI canvas.
 */
async function renderBusinessCardCanvas(state, { side = 'front', qrPayload = '', cardType = 'business', styleOverride = '' } = {}) {
  const width = 1050;
  const height = 600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const isPersonal = cardType === 'personal';
  const styleId = styleOverride || (isPersonal ? 'sleek-dark' : state.business?.cardStyle || 'funky-m3');
  const pal = CARD_PALETTES[styleId] || CARD_PALETTES['funky-m3'];

  // Background gradient + ambient sheen
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, pal.bgStart);
  grad.addColorStop(1, pal.bgEnd);
  drawRoundRect(ctx, 0, 0, width, height, 48);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  drawRoundRect(ctx, 0, 0, width, height, 48);
  ctx.clip();
  const rad = ctx.createRadialGradient(width * 0.88, height * 0.12, 20, width * 0.88, height * 0.12, 460);
  rad.addColorStop(0, pal.glow || 'rgba(255,255,255,0.14)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = pal.rule || 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width - 90, height - 80, 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const name = state.profile?.name || 'Your Name';
  const biz = state.business || {};
  const email = isPersonal ? state.profile?.email || '' : biz.businessEmail || state.profile?.email || '';

  if (side === 'back') {
    const payload = qrPayload || buildVCardString(state, { compact: true });
    const { size, matrix } = generateQrMatrix(payload);
    const qrBox = 300;
    const cell = Math.floor(qrBox / (size + 4));
    const drawSize = cell * (size + 4);
    const ox = (width - drawSize) / 2;
    const oy = 96;

    drawRoundRect(ctx, ox - 18, oy - 18, drawSize + 36, drawSize + 36, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.fillStyle = '#181622';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c] === 1) {
          ctx.fillRect(ox + (c + 2) * cell, oy + (r + 2) * cell, cell, cell);
        }
      }
    }

    ctx.fillStyle = pal.text;
    ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isPersonal ? name : biz.companyName || name, width / 2, oy + drawSize + 72);

    ctx.fillStyle = pal.sub;
    ctx.font = '500 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Scan QR to connect & save contact', width / 2, oy + drawSize + 112);
  } else {
    // Front face
    const logoShape = !isPersonal && biz.logoShape === 'rectangle' ? 'rectangle' : 'square';
    const imgSrc = isPersonal
      ? state.profile?.avatar?.type === 'upload'
        ? state.profile.avatar.value
        : ''
      : biz.logoDataUrl || (state.profile?.avatar?.type === 'upload' ? state.profile.avatar.value : '');
    const img = await loadImg(imgSrc);

    // Brand / Avatar badge top-left respecting Square vs Rectangle logo size
    if (img) {
      if (logoShape === 'rectangle') {
        const boxH = 96;
        const maxW = 300;
        const pad = 12;
        const ratio = img.width && img.height ? img.width / img.height : 2.2;
        const innerH = boxH - pad * 2;
        const innerW = Math.min(maxW - pad * 2, Math.max(innerH, Math.round(innerH * ratio)));
        const boxW = innerW + pad * 2;

        drawRoundRect(ctx, 64, 58, boxW, boxH, 20);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.save();
        drawRoundRect(ctx, 64 + pad, 58 + pad, innerW, innerH, 10);
        ctx.clip();
        ctx.drawImage(img, 64 + pad, 58 + pad, innerW, innerH);
        ctx.restore();
      } else {
        ctx.save();
        drawRoundRect(ctx, 64, 58, 110, 110, 28);
        ctx.clip();
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 64, 58, 110, 110);
        ctx.restore();
      }
    } else {
      const boxW = logoShape === 'rectangle' ? 180 : 110;
      drawRoundRect(ctx, 64, 58, boxW, 110, 24);
      ctx.fillStyle = pal.pillBg;
      ctx.fill();
      ctx.fillStyle = pal.pillText;
      ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((isPersonal ? name : biz.companyName || name).slice(0, 2).toUpperCase(), 64 + boxW / 2, 115);
    }

    // Top-right badge pill
    const pillText = isPersonal ? 'Personal Card' : biz.companyName;
    if (pillText) {
      ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
      const metrics = ctx.measureText(pillText);
      const pillW = Math.min(440, metrics.width + 48);
      drawRoundRect(ctx, width - 64 - pillW, 64, pillW, 54, 27);
      ctx.fillStyle = pal.pillBg;
      ctx.fill();
      ctx.fillStyle = pal.pillText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillText, width - 64 - pillW / 2, 92, pillW - 28);
    }

    // Name & Subtitle
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.text;
    ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(name, 64, 290, width - 128);

    const subText = isPersonal ? state.profile?.tagline || '' : biz.role || '';
    if (subText) {
      ctx.fillStyle = pal.sub;
      ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(subText, 64, 340, width - 128);
    }

    // Divider + Contact details bottom
    ctx.strokeStyle = pal.rule || 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 396);
    ctx.lineTo(width - 250, 396);
    ctx.stroke();

    ctx.font = '500 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.text;
    let y = 445;
    const contactPhone = isPersonal ? state.profile?.phone : biz.phone || state.profile?.phone;
    if (email) {
      ctx.fillText(`Email  ${email}`, 64, y, 540);
      y += 42;
    }
    if (contactPhone) {
      ctx.fillText(`Phone  ${contactPhone}`, 64, y, 540);
      y += 42;
    }
    if (!isPersonal && biz.website) {
      ctx.fillText(`Web    ${biz.website}`, 64, y, 540);
    }

    // Mini QR bottom-right on front
    const payload = qrPayload || buildVCardString(state, { compact: true });
    const { size, matrix } = generateQrMatrix(payload);
    const cell = Math.max(3, Math.floor(146 / (size + 2)));
    const qSize = cell * (size + 2);
    const qx = width - 64 - qSize;
    const qy = height - 56 - qSize;

    drawRoundRect(ctx, qx - 10, qy - 10, qSize + 20, qSize + 20, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.fillStyle = '#181622';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix[r][c] === 1) {
          ctx.fillRect(qx + (c + 1) * cell, qy + (r + 1) * cell, cell, cell);
        }
      }
    }
  }

  return canvas;
}

/**
 * Download Front or Back of a Personal or Business Card as a high-DPI 1050x600 PNG.
 */
export async function exportBusinessCardPng(state, { side = 'front', qrPayload = '', cardType = 'business' } = {}) {
  const canvas = await renderBusinessCardCanvas(state, { side, qrPayload, cardType });
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const name = state.profile?.name || 'card';
  const safeName = (name || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.href = url;
  a.download = `${safeName}-${cardType}-card-${side}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Render a 2-sided print-ready sheet (Front + Back QR) of the Personal or Business Card and trigger Chrome Print / Save as PDF.
 */
export async function exportBusinessCardPdf(state, { cardType = 'business', qrPayload = '' } = {}) {
  const frontCanvas = await renderBusinessCardCanvas(state, { side: 'front', qrPayload, cardType });
  const backCanvas = await renderBusinessCardCanvas(state, { side: 'back', qrPayload, cardType });
  const frontUrl = frontCanvas.toDataURL('image/png');
  const backUrl = backCanvas.toDataURL('image/png');
  const titleName = cardType === 'personal' ? state.profile?.name || 'Personal Card' : state.business?.companyName || state.profile?.name || 'Business Card';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${titleName.replace(/[<>&"]/g, '')} — Business Card</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #ffffff;
      color: #0f172a;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      max-width: 720px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 28px;
    }
    .card-block {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      page-break-inside: avoid;
    }
    .label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #64748b;
    }
    img {
      width: 3.5in;
      height: 2in;
      border-radius: 12px;
      box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14);
      display: block;
    }
    @media print {
      @page { size: A4; margin: 16mm; }
      body { padding: 0; }
      img { box-shadow: none; border: 1px solid #e2e8f0; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="card-block">
      <div class="label">Front</div>
      <img src="${frontUrl}" alt="Card Front" />
    </div>
    <div class="card-block">
      <div class="label">Back · Scan QR</div>
      <img src="${backUrl}" alt="Card Back" />
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;

  const prevTitle = document.title;
  document.title = `${titleName} — Business Card`;

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        document.title = prevTitle;
        iframe.remove();
      }, 1500);
    }
  };
  document.body.appendChild(iframe);
}
