export const STORAGE_KEY = 'ronys_new_tab_state';
const THEME_CACHE_KEY = 'rnt_theme_cache';

export const DEFAULT_PROMPT_CATEGORIES = [
  'Coding & Dev',
  'Marketing & Copy',
  'Design & UI',
  'Sales & Outreach',
  'Video & Content',
  'Operations'
];

export const DEFAULT_EMAIL_TEMPLATES = [
  {
    id: 'tpl_intro',
    category: 'introduction',
    name: 'Warm Studio Introduction',
    subject: 'Quick hello from {{company_name}} — {{client_name}}',
    body: 'Hi {{client_name}},\n\nI wanted to reach out and introduce {{company_name}}. We help teams ship crisp design systems, web applications, and digital products quickly.\n\nWould you be open to a brief 15-minute intro call this week?\n\nBest regards,\n{{sender_name}}',
    updatedAt: 1700000000000
  },
  {
    id: 'tpl_quote',
    category: 'quotation',
    name: 'Quotation & Scope Proposal',
    subject: 'Proposal & Quotation ({{amount}}) for {{client_name}}',
    body: 'Hi {{client_name}},\n\nThank you for discussing your upcoming project with us. Attached is our quotation totaling {{amount}}, valid until {{due_date}}.\n\nPlease review the line items and let us know if you have any questions before we kick off.\n\nWarm regards,\n{{sender_name}}\n{{company_name}}',
    updatedAt: 1700000000000
  },
  {
    id: 'tpl_followup',
    category: 'follow-up',
    name: 'Friendly Proposal Follow-Up',
    subject: 'Following up on our proposal — {{client_name}}',
    body: 'Hi {{client_name}},\n\nHope your week is going great! Checking in to see if you had a chance to look over the proposal we sent over.\n\nHappy to jump on a quick call or tweak scope to match your timeline.\n\nBest,\n{{sender_name}}',
    updatedAt: 1700000000000
  },
  {
    id: 'tpl_payment',
    category: 'payment-reminder',
    name: 'Polite Payment Reminder',
    subject: 'Payment Reminder: Invoice due {{due_date}} ({{amount}})',
    body: 'Hi {{client_name}},\n\nJust a gentle reminder that your invoice for {{amount}} is due on {{due_date}}.\n\nPlease let us know once the transfer has been initiated or if you need an updated copy.\n\nThank you,\n{{sender_name}}\n{{company_name}}',
    updatedAt: 1700000000000
  }
];

export const DEFAULT_STATE = {
  schemaVersion: 2,
  onboardingCompleted: false,
  settings: {
    themeMode: 'system', // 'light' | 'dark' | 'system'
    clockFormat: '12h', // '12h' | '24h'
    showSeconds: false,
    searchEngine: 'chrome-default', // 'chrome-default' | 'google' | 'duckduckgo'
    leadsViewMode: 'kanban', // 'kanban' | 'list'
    currency: 'USD', // 'USD' | 'INR' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY'
    activeSection: 'home'
  },
  profile: {
    name: '',
    email: '',
    phone: '',
    tagline: '',
    avatar: {
      type: 'initials', // 'initials' | 'preset' | 'upload'
      value: ''
    }
  },
  business: {
    companyName: '',
    role: '',
    phone: '',
    businessEmail: '',
    website: '',
    address: '',
    bio: '',
    logoDataUrl: '',
    logoShape: 'square', // 'square' | 'rectangle'
    cardStyle: 'funky-m3',
    links: []
  },
  services: [], // { id, name, type: 'service' | 'product', price }
  leads: [], // { id, name, contact, value, serviceId, serviceName, status, comments, createdAt }
  clients: [], // { id, name, company, email, phone, address, notes, communications, createdAt, updatedAt }
  invoices: [], // { id, docType: 'invoice', number, ..., payments: [] }
  quotes: [], // { id, docType: 'quote', number, ... }
  expenses: [], // { id, title, category, amount, date, vendor, notes, createdAt }
  emailTemplates: DEFAULT_EMAIL_TEMPLATES, // { id, category, name, subject, body, updatedAt }
  promptCategories: DEFAULT_PROMPT_CATEGORIES, // custom user categories
  prompts: [], // { id, title, category, body, tags, model, favorite, usageCount, createdAt, updatedAt }
  recurringTasks: [], // { id, text, priority, frequency: 'daily'|'weekly'|'monthly', nextDueDate, active, lastGeneratedAt, createdAt }
  calendarSync: {
    gcalIcalUrl: '',
    lastSyncedAt: 0,
    importedEvents: [] // { id, title, startTs, endTs, location, description }
  },
  vault: {
    isSetup: false,
    saltB64: '',
    verifierIvB64: '',
    verifierCipherB64: '',
    payloadIvB64: '',
    payloadCipherB64: '',
    updatedAt: 0
  },
  todos: [],
  reminders: [],
  notes: []
};

const hasChromeStorage = () =>
  typeof chrome !== 'undefined' && Boolean(chrome.storage && chrome.storage.local);

function mergeDeep(base, incoming) {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return incoming === undefined ? base : incoming;
  }
  const output = { ...base };
  for (const key of Object.keys(incoming)) {
    if (key in base && typeof base[key] === 'object' && base[key] !== null && !Array.isArray(base[key])) {
      output[key] = mergeDeep(base[key], incoming[key]);
    } else {
      output[key] = incoming[key];
    }
  }
  return output;
}

function syncThemeCache(state) {
  try {
    localStorage.setItem(
      THEME_CACHE_KEY,
      JSON.stringify({
        themeMode: state.settings.themeMode
      })
    );
  } catch (_) {
    // Non-fatal.
  }
}

export async function loadState() {
  let raw = null;
  if (hasChromeStorage()) {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    raw = res?.[STORAGE_KEY] || null;
  } else {
    try {
      const str = localStorage.getItem(STORAGE_KEY);
      raw = str ? JSON.parse(str) : null;
    } catch (_) {
      raw = null;
    }
  }
  const merged = mergeDeep(structuredClone(DEFAULT_STATE), raw || {});
  syncThemeCache(merged);
  return merged;
}

export async function saveState(nextState) {
  const normalized = mergeDeep(structuredClone(DEFAULT_STATE), nextState);
  syncThemeCache(normalized);
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [STORAGE_KEY]: normalized });
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  }
  return normalized;
}

export async function updateState(updater) {
  const current = await loadState();
  const draft = structuredClone(current);
  const updated = (await updater(draft)) || draft;
  return saveState(updated);
}

export async function resetState() {
  const fresh = structuredClone(DEFAULT_STATE);
  return saveState(fresh);
}

export function subscribeStateChanges(callback) {
  if (hasChromeStorage() && chrome.storage.onChanged) {
    const listener = (changes, area) => {
      if (area === 'local' && changes[STORAGE_KEY]?.newValue) {
        const merged = mergeDeep(structuredClone(DEFAULT_STATE), changes[STORAGE_KEY].newValue);
        syncThemeCache(merged);
        callback(merged);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }

  const onLocalStorage = (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        const merged = mergeDeep(structuredClone(DEFAULT_STATE), parsed);
        syncThemeCache(merged);
        callback(merged);
      } catch (_) {
        // Ignore malformed payloads
      }
    }
  };
  window.addEventListener('storage', onLocalStorage);
  return () => window.removeEventListener('storage', onLocalStorage);
}

export function makeId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}
