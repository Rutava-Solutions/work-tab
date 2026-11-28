export const CURRENCIES = [
  { id: 'USD', label: 'USD ($ — US Dollar)', symbol: '$' },
  { id: 'INR', label: 'INR (₹ — Indian Rupee)', symbol: '₹' },
  { id: 'EUR', label: 'EUR (€ — Euro)', symbol: '€' },
  { id: 'GBP', label: 'GBP (£ — British Pound)', symbol: '£' },
  { id: 'CAD', label: 'CAD (C$ — Canadian Dollar)', symbol: 'C$' },
  { id: 'AUD', label: 'AUD (A$ — Australian Dollar)', symbol: 'A$' },
  { id: 'JPY', label: 'JPY (¥ — Japanese Yen)', symbol: '¥' }
];

const CURRENCY_LOCALES = {
  USD: 'en-US',
  INR: 'en-IN',
  EUR: 'de-DE',
  GBP: 'en-GB',
  CAD: 'en-CA',
  AUD: 'en-AU',
  JPY: 'ja-JP'
};

export function parseMoneyValue(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const cleaned = String(raw || '').replace(/[^0-9.-]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function formatMoney(amount, currencyCode = 'USD') {
  const num = parseMoneyValue(amount);
  const code = CURRENCY_LOCALES[currencyCode] ? currencyCode : 'USD';
  try {
    return new Intl.NumberFormat(CURRENCY_LOCALES[code], {
      style: 'currency',
      currency: code,
      maximumFractionDigits: code === 'JPY' || Number.isInteger(num) ? 0 : 2
    }).format(num);
  } catch {
    return `$${num.toLocaleString()}`;
  }
}
