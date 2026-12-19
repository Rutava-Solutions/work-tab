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

export const DEFAULT_EXPENSE_CATEGORIES = [
  { id: 'software', label: 'Software & SaaS' },
  { id: 'hosting', label: 'Hosting & Domains' },
  { id: 'contractors', label: 'Contractors' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'travel', label: 'Travel & Meals' },
  { id: 'office', label: 'Office & Gear' },
  { id: 'other', label: 'Other' }
];

export const DEFAULT_EMAIL_CATEGORIES = [
  { id: 'quotation', label: 'Quotation' },
  { id: 'follow-up', label: 'Follow-Up' },
  { id: 'payment-reminder', label: 'Payment Reminder' },
  { id: 'introduction', label: 'Introduction' },
  { id: 'custom', label: 'Custom' }
];

export const DEFAULT_LINK_CATEGORIES = [
  { id: 'website', label: 'Website' },
  { id: 'social', label: 'Social' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'booking', label: 'Booking' },
  { id: 'payment', label: 'Payment' },
  { id: 'other', label: 'Custom' }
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
    uiTheme: 'stock', // 'stock' | 'material' | 'fluent'
    menuMode: 'horizontal', // 'horizontal' | 'sidebar'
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
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES, // [{ id, label }]
  emailTemplates: DEFAULT_EMAIL_TEMPLATES, // { id, category, name, subject, body, updatedAt }
  emailCategories: DEFAULT_EMAIL_CATEGORIES, // [{ id, label }]
  linkCategories: DEFAULT_LINK_CATEGORIES, // [{ id, label }]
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
  driveSync: {
    enabled: false,
    autoSync: true,
    folderScope: 'appdata', // 'appdata' | 'drive-file'
    customClientId: '',
    accountEmail: '',
    accountName: '',
    driveFileId: '',
    deviceId: '',
    localUpdatedAt: 0,
    lastSyncedAt: 0,
    lastRemoteModifiedAt: 0,
    pendingChanges: false,
    lastError: ''
  },
  deletedIds: [], // [{ id, deletedAt }] for tombstone deletion sync (trimmed after 30 days)
  todos: [],
  reminders: [],
  notes: []
};

const SYNCED_ENTITY_LIST_KEYS = [
  'services',
  'leads',
  'clients',
  'invoices',
  'quotes',
  'expenses',
  'emailTemplates',
  'prompts',
  'recurringTasks',
  'todos',
  'reminders',
  'notes'
];

const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function collectEntityIds(stateObj) {
  const ids = new Set();
  if (!stateObj || typeof stateObj !== 'object') return ids;
  for (const key of SYNCED_ENTITY_LIST_KEYS) {
    const arr = stateObj[key];
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (item?.id) ids.add(String(item.id));
      }
    }
  }
  const links = stateObj.business?.links;
  if (Array.isArray(links)) {
    for (const item of links) {
      if (item?.id) ids.add(String(item.id));
    }
  }
  return ids;
}

function appendDeletionTombstones(prevState, nextState, now = Date.now()) {
  const prevIds = collectEntityIds(prevState);
  const nextIds = collectEntityIds(nextState);
  const cutoff = now - TOMBSTONE_TTL_MS;

  const existing = Array.isArray(nextState.deletedIds)
    ? nextState.deletedIds.filter((t) => t?.id && (t.deletedAt || 0) >= cutoff && !nextIds.has(String(t.id)))
    : [];
  const seen = new Set(existing.map((t) => String(t.id)));

  for (const id of prevIds) {
    if (!nextIds.has(id) && !seen.has(id)) {
      existing.push({ id, deletedAt: now });
      seen.add(id);
    }
  }

  return existing.slice(-500);
}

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
        themeMode: state.settings.themeMode,
        uiTheme: state.settings.uiTheme || 'stock'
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

export async function saveState(nextState, { markDirty = true, trackDeletions = true } = {}) {
  const previous = markDirty || trackDeletions ? await loadRawStateQuietly() : null;
  const normalized = mergeDeep(structuredClone(DEFAULT_STATE), nextState);

  if (!normalized.driveSync.deviceId) {
    normalized.driveSync.deviceId = makeId('dev');
  }

  if (trackDeletions && previous) {
    normalized.deletedIds = appendDeletionTombstones(previous, normalized);
  }

  if (markDirty) {
    const now = Date.now();
    normalized.driveSync.localUpdatedAt = now;
    if (normalized.driveSync.enabled && normalized.driveSync.autoSync) {
      normalized.driveSync.pendingChanges = true;
    }
  }

  syncThemeCache(normalized);
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [STORAGE_KEY]: normalized });
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  }
  return normalized;
}

async function loadRawStateQuietly() {
  try {
    if (hasChromeStorage()) {
      const res = await chrome.storage.local.get(STORAGE_KEY);
      return res?.[STORAGE_KEY] || null;
    }
    const str = localStorage.getItem(STORAGE_KEY);
    return str ? JSON.parse(str) : null;
  } catch {
    return null;
  }
}

export async function updateState(updater, options = {}) {
  const current = await loadState();
  const draft = structuredClone(current);
  const updated = (await updater(draft)) || draft;
  return saveState(updated, options);
}

export async function resetState() {
  const fresh = structuredClone(DEFAULT_STATE);
  return saveState(fresh, { markDirty: false, trackDeletions: false });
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
