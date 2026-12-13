import { formatMoney, parseMoneyValue } from './currency.js';
import { downloadFile } from './export.js';

export const DOC_TEMPLATES = [
  { id: 'simple', label: 'Simple' },
  { id: 'corporate', label: 'Corporate' },
  { id: 'creative', label: 'Creative' },
  { id: 'modern', label: 'Modern' }
];

export const PAPER_SIZES = [
  {
    id: 'a4',
    label: 'A4',
    dimensions: '210 × 297 mm',
    cssPageSize: 'A4',
    aspectRatio: '210 / 297',
    maxWidthPx: 794,
    maxHeightPx: 1123,
    pagePadding: '34px',
    printMargin: '12mm',
    previewWidthPct: '100%',
    previewHeightPx: 1123,
    compact: false
  },
  {
    id: 'a5',
    label: 'A5',
    dimensions: '148 × 210 mm',
    cssPageSize: 'A5',
    aspectRatio: '148 / 210',
    maxWidthPx: 559,
    maxHeightPx: 794,
    pagePadding: '20px',
    printMargin: '9mm',
    previewWidthPct: '74%',
    previewHeightPx: 794,
    compact: true
  },
  {
    id: 'letter',
    label: 'Letter',
    dimensions: '8.5 × 11 in',
    cssPageSize: 'letter',
    aspectRatio: '8.5 / 11',
    maxWidthPx: 816,
    maxHeightPx: 1056,
    pagePadding: '34px',
    printMargin: '12mm',
    previewWidthPct: '100%',
    previewHeightPx: 1056,
    compact: false
  },
  {
    id: 'legal',
    label: 'Legal',
    dimensions: '8.5 × 14 in',
    cssPageSize: 'legal',
    aspectRatio: '8.5 / 14',
    maxWidthPx: 816,
    maxHeightPx: 1344,
    pagePadding: '34px',
    printMargin: '12mm',
    previewWidthPct: '92%',
    previewHeightPx: 1344,
    compact: false
  }
];

export function getPaperSizeSpec(paperSizeId) {
  return PAPER_SIZES.find((p) => p.id === paperSizeId) || PAPER_SIZES[0];
}

export const INVOICE_STATUSES = [
  { id: 'draft', label: 'Draft', variant: 'neutral' },
  { id: 'sent', label: 'Sent', variant: 'informative' },
  { id: 'paid', label: 'Paid', variant: 'positive' },
  { id: 'overdue', label: 'Overdue', variant: 'negative' }
];

export const QUOTE_STATUSES = [
  { id: 'draft', label: 'Draft', variant: 'neutral' },
  { id: 'sent', label: 'Sent', variant: 'informative' },
  { id: 'accepted', label: 'Accepted', variant: 'positive' },
  { id: 'expired', label: 'Expired', variant: 'negative' }
];

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function calculateDocTotals(doc) {
  const items = Array.isArray(doc?.items) ? doc.items : [];
  const subtotal = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = parseMoneyValue(item.rate);
    return sum + qty * rate;
  }, 0);

  const discountVal = Math.max(0, parseMoneyValue(doc?.discount));
  const afterDiscount = Math.max(0, subtotal - discountVal);
  const taxPct = Math.max(0, Number(doc?.taxRate) || 0);
  const taxAmount = (afterDiscount * taxPct) / 100;
  const total = afterDiscount + taxAmount;

  const payments = Array.isArray(doc?.payments) ? doc.payments : [];
  const amountPaid = payments.reduce((sum, p) => sum + Math.max(0, parseMoneyValue(p.amount)), 0);
  const balanceDue = Math.max(0, total - amountPaid);

  return { subtotal, discountAmount: discountVal, taxAmount, total, amountPaid, balanceDue };
}

export function nextDocumentNumber(existingDocs = [], docType = 'invoice') {
  const prefix = docType === 'quote' ? 'QUO' : 'INV';
  let maxNum = 1000;
  for (const d of existingDocs) {
    const m = String(d.number || '').match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export function todayIsoDate(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const TEMPLATE_STYLES = {
  simple: `
    body { background: #ffffff; color: #18181b; }
    .doc { border-top: 3px solid #18181b; padding-top: 28px; }
    .doc-header { border-bottom: 1px solid #e4e4e7; padding-bottom: 24px; }
    .doc-badge { border: 1px solid #d4d4d8; color: #3f3f46; background: #fafafa; }
    th { border-bottom: 2px solid #18181b; color: #52525b; }
    td { border-bottom: 1px solid #f4f4f5; }
    .totals-box { border-top: 2px solid #18181b; background: #fafafa; }
  `,
  corporate: `
    body { background: #ffffff; color: #0f172a; }
    .doc-header { background: #0f172a; color: #ffffff; padding: 28px 32px; border-radius: 10px; }
    .doc-header .muted { color: #cbd5e1; }
    .doc-badge { background: rgba(255,255,255,0.14); color: #ffffff; border: 1px solid rgba(255,255,255,0.22); }
    .meta-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; }
    th { background: #f1f5f9; color: #334155; border-bottom: 2px solid #cbd5e1; }
    td { border-bottom: 1px solid #e2e8f0; }
    .totals-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; }
    .grand-row { color: #0f172a; }
  `,
  creative: `
    body { background: #ffffff; color: #111827; }
    .doc-header { background: linear-gradient(135deg, #1d3fd1 0%, #4f46e5 100%); color: #ffffff; padding: 30px 32px; border-radius: 16px; }
    .doc-header .muted { color: rgba(255,255,255,0.85); }
    .doc-badge { background: #ffffff; color: #1d3fd1; font-weight: 700; }
    .meta-card { background: #f5f7ff; border: 1px solid #e0e7ff; border-radius: 12px; padding: 16px; }
    th { color: #1d3fd1; border-bottom: 2px solid #c7d2fe; background: #f5f7ff; }
    td { border-bottom: 1px solid #eef2ff; }
    .totals-box { background: #f5f7ff; border: 1px solid #c7d2fe; border-radius: 12px; }
    .grand-row { color: #1d3fd1; }
  `,
  modern: `
    body { background: #ffffff; color: #111318; }
    .doc { border-left: 6px solid #274dea; padding-left: 26px; }
    .doc-header { padding-bottom: 22px; border-bottom: 1px solid #e5e7eb; }
    .doc-badge { background: #111318; color: #ffffff; }
    .meta-card { background: #f8fafc; border-radius: 10px; padding: 16px; }
    th { text-transform: uppercase; font-size: 11px; letter-spacing: 0.08em; color: #6b7280; border-bottom: 1px solid #d1d5db; }
    td { border-bottom: 1px solid #f3f4f6; }
    .totals-box { background: #111318; color: #ffffff; border-radius: 10px; }
    .totals-box .muted { color: #9ca3af; }
    .grand-row { color: #ffffff; border-top-color: rgba(255,255,255,0.2) !important; }
  `
};

/**
 * Render a standalone, print/PDF-ready HTML Invoice or Quotation document in one of 4 designs.
 */
export function buildDocumentHtml(doc, state) {
  const biz = state?.business || {};
  const profile = state?.profile || {};
  const currency = state?.settings?.currency || 'USD';
  const templateId = TEMPLATE_STYLES[doc.template] ? doc.template : 'modern';
  const paper = getPaperSizeSpec(doc.paperSize);
  const isQuote = doc.docType === 'quote';
  const docLabel = isQuote ? 'QUOTATION' : 'INVOICE';
  const dateLabel = isQuote ? 'Valid Until' : 'Due Date';

  const fromName = biz.companyName || profile.name || 'Your Studio';
  const fromEmail = biz.businessEmail || profile.email || '';
  const fromPhone = biz.phone || profile.phone || '';
  const fromAddress = biz.address || '';
  const fromWebsite = biz.website || '';
  const logoUrl = biz.logoDataUrl || '';
  const isRectLogo = biz.logoShape === 'rectangle';

  const { subtotal, discountAmount, taxAmount, total, amountPaid, balanceDue } = calculateDocTotals(doc);
  const items = Array.isArray(doc.items) ? doc.items : [];

  const logoMarkup = logoUrl
    ? `<img src="${logoUrl}" alt="${escapeHtml(fromName)} logo" style="height:${isRectLogo ? '44px' : '52px'};width:${isRectLogo ? 'auto' : '52px'};max-width:${isRectLogo ? '170px' : '52px'};object-fit:${isRectLogo ? 'contain' : 'cover'};border-radius:8px;background:#fff;padding:${isRectLogo ? '4px 8px' : '0'};display:block;" />`
    : `<div style="width:44px;height:44px;border-radius:10px;background:#274dea;color:#fff;font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;">${escapeHtml(fromName.slice(0, 2).toUpperCase())}</div>`;

  const rowsMarkup =
    items.length === 0
      ? `<tr><td colspan="4" style="text-align:center;padding:24px;color:#6b7280;">No line items added yet.</td></tr>`
      : items
          .map((item) => {
            const qty = Math.max(0, Number(item.qty) || 0);
            const rate = parseMoneyValue(item.rate);
            const lineTotal = qty * rate;
            return `
              <tr>
                <td style="font-weight:500;">${escapeHtml(item.description || 'Service item')}</td>
                <td class="num">${qty}</td>
                <td class="num">${escapeHtml(formatMoney(rate, currency))}</td>
                <td class="num" style="font-weight:600;">${escapeHtml(formatMoney(lineTotal, currency))}</td>
              </tr>`;
          })
          .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(doc.number || docLabel)}</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      min-height: 100%;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 0;
      padding: ${paper.pagePadding};
      line-height: ${paper.compact ? '1.42' : '1.5'};
      font-size: ${paper.compact ? '12px' : '14px'};
      -webkit-font-smoothing: antialiased;
    }
    .doc { max-width: ${paper.maxWidthPx}px; margin: 0 auto; }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; gap: ${paper.compact ? '14px' : '24px'}; flex-wrap: wrap; }
    .brand-row { display: flex; align-items: center; gap: ${paper.compact ? '10px' : '14px'}; }
    .brand-name { font-size: ${paper.compact ? '16px' : '20px'}; font-weight: 800; margin: 0; letter-spacing: -0.02em; }
    .muted { color: #64748b; font-size: ${paper.compact ? '11.5px' : '13px'}; }
    .doc-title-block { text-align: right; }
    .doc-type { font-size: ${paper.compact ? '21px' : '28px'}; font-weight: 800; letter-spacing: 0.04em; margin: 0; line-height: 1.1; }
    .doc-number { font-size: ${paper.compact ? '12.5px' : '14px'}; font-weight: 600; margin-top: 4px; opacity: 0.9; }
    .doc-badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 8px; }
    .meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: ${paper.compact ? '12px' : '18px'}; margin: ${paper.compact ? '16px 0' : '26px 0'}; }
    .meta-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin-bottom: 6px; }
    .meta-val { font-size: ${paper.compact ? '13px' : '14px'}; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { padding: ${paper.compact ? '8px 10px' : '12px 14px'}; text-align: left; font-size: ${paper.compact ? '12px' : '13.5px'}; }
    th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .summary-wrap { display: flex; justify-content: space-between; align-items: flex-start; gap: ${paper.compact ? '14px' : '24px'}; margin-top: ${paper.compact ? '18px' : '28px'}; flex-wrap: wrap; }
    .notes-box { flex: 1; min-width: ${paper.compact ? '160px' : '240px'}; font-size: ${paper.compact ? '11.5px' : '13px'}; }
    .totals-box { width: ${paper.compact ? '210px' : '290px'}; padding: ${paper.compact ? '12px 14px' : '16px 20px'}; margin-left: auto; }
    .total-row { display: flex; justify-content: space-between; padding: ${paper.compact ? '4px 0' : '6px 0'}; font-size: ${paper.compact ? '12px' : '13.5px'}; font-variant-numeric: tabular-nums; }
    .grand-row { display: flex; justify-content: space-between; padding-top: 10px; margin-top: 8px; border-top: 1px solid #cbd5e1; font-size: ${paper.compact ? '15px' : '18px'}; font-weight: 800; font-variant-numeric: tabular-nums; }
    @media print {
      @page { size: ${paper.cssPageSize}; margin: ${paper.printMargin}; }
      body { padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
    ${TEMPLATE_STYLES[templateId]}
  </style>
</head>
<body>
  <div class="doc">
    <div class="doc-header">
      <div>
        <div class="brand-row">
          ${logoMarkup}
          <div>
            <h1 class="brand-name">${escapeHtml(fromName)}</h1>
            ${fromWebsite ? `<div class="muted">${escapeHtml(fromWebsite.replace(/^https?:\/\//, ''))}</div>` : ''}
          </div>
        </div>
        <div class="muted" style="margin-top:10px;">
          ${[fromEmail, fromPhone, fromAddress].filter(Boolean).map(escapeHtml).join(' · ')}
        </div>
      </div>

      <div class="doc-title-block">
        <div class="doc-type">${docLabel}</div>
        <div class="doc-number">#${escapeHtml(doc.number || 'DRAFT')}</div>
        <div class="doc-badge">${escapeHtml(doc.status || 'draft')}</div>
      </div>
    </div>

    <div class="meta-grid">
      <div class="meta-card">
        <div class="meta-label">Prepared For</div>
        <div class="meta-val">${escapeHtml(doc.clientName || 'Client Name')}</div>
        ${doc.clientCompany ? `<div class="muted">${escapeHtml(doc.clientCompany)}</div>` : ''}
        ${doc.clientEmail ? `<div class="muted">${escapeHtml(doc.clientEmail)}</div>` : ''}
        ${doc.clientAddress ? `<div class="muted">${escapeHtml(doc.clientAddress)}</div>` : ''}
      </div>
      <div class="meta-card">
        <div class="meta-label">Document Details</div>
        <div class="total-row" style="padding:2px 0;"><span class="muted">Issue Date</span><strong>${escapeHtml(doc.issueDate || todayIsoDate(0))}</strong></div>
        <div class="total-row" style="padding:2px 0;"><span class="muted">${dateLabel}</span><strong>${escapeHtml(doc.dueDate || todayIsoDate(14))}</strong></div>
        <div class="total-row" style="padding:2px 0;"><span class="muted">Currency</span><strong>${escapeHtml(currency)}</strong></div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="num">Qty</th>
          <th class="num">Rate</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rowsMarkup}
      </tbody>
    </table>

    <div class="summary-wrap">
      <div class="notes-box">
        ${doc.notes ? `<div class="meta-label">Notes &amp; Terms</div><div class="muted" style="white-space:pre-line;">${escapeHtml(doc.notes)}</div>` : ''}
      </div>

      <div class="totals-box">
        <div class="total-row"><span class="muted">Subtotal</span><span>${escapeHtml(formatMoney(subtotal, currency))}</span></div>
        ${discountAmount > 0 ? `<div class="total-row"><span class="muted">Discount</span><span>-${escapeHtml(formatMoney(discountAmount, currency))}</span></div>` : ''}
        ${Number(doc.taxRate) > 0 ? `<div class="total-row"><span class="muted">Tax (${Number(doc.taxRate)}%)</span><span>${escapeHtml(formatMoney(taxAmount, currency))}</span></div>` : ''}
        <div class="grand-row"><span>Total</span><span>${escapeHtml(formatMoney(total, currency))}</span></div>
        ${!isQuote && amountPaid > 0 ? `<div class="total-row" style="margin-top:8px;"><span class="muted">Amount Paid</span><span>-${escapeHtml(formatMoney(amountPaid, currency))}</span></div><div class="total-row" style="font-weight:700;"><span>Balance Due</span><span>${escapeHtml(formatMoney(balanceDue, currency))}</span></div>` : ''}
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function exportDocumentHtml(doc, state) {
  const html = buildDocumentHtml(doc, state);
  const safeNum = (doc.number || doc.docType || 'document').toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  downloadFile(`${safeNum}.html`, html, 'text/html;charset=utf-8');
}

export function exportDocumentPdf(doc, state) {
  const html = buildDocumentHtml(doc, state);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;

  const prevTitle = document.title;
  document.title = doc.number || (doc.docType === 'quote' ? 'Quotation' : 'Invoice');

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
