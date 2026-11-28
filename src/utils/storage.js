export const STORAGE_KEY = 'ronys_new_tab_state';
const THEME_CACHE_KEY = 'rnt_theme_cache';

export const DEFAULT_STATE = {
  schemaVersion: 1,
  onboardingCompleted: false,
  settings: {
    themeMode: 'system', // 'light' | 'dark' | 'system'
    clockFormat: '12h', // '12h' | '24h'
    showSeconds: false,
    searchEngine: 'chrome-default', // 'chrome-default' | 'google' | 'duckduckgo'
    leadsViewMode: 'kanban', // 'kanban' | 'list'
    currency: 'USD', // 'USD' | 'INR' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY'
    activeSection: 'home' // 'home' | 'leads' | 'todos' | 'reminders' | 'notes'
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
  invoices: [], // { id, docType: 'invoice', number, ... }
  quotes: [], // { id, docType: 'quote', number, ... }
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
