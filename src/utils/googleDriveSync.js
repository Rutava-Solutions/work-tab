import {
  DEFAULT_EMAIL_CATEGORIES,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_LINK_CATEGORIES,
  DEFAULT_PROMPT_CATEGORIES,
  DEFAULT_STATE,
  loadState,
  saveState
} from './storage.js';

export const SYNC_FILENAME = 'work-tab-sync.json';
export const SYNC_FOLDER_NAME = 'Work Tab Sync';
const TOKEN_STORAGE_KEY = 'rnt_drive_token_session';
const TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const COLLECTION_KEYS = [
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

let inFlightSync = null;

export function getExtensionRedirectUrl() {
  try {
    if (typeof chrome !== 'undefined' && chrome.identity?.getRedirectURL) {
      return chrome.identity.getRedirectURL();
    }
  } catch {
    // Not in Chrome extension runtime.
  }
  return '';
}

export function isDriveSyncRuntimeAvailable() {
  return typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id && chrome.identity);
}

function getScopesForMode(folderScope = 'appdata') {
  const driveScope =
    folderScope === 'drive-file'
      ? 'https://www.googleapis.com/auth/drive.file'
      : 'https://www.googleapis.com/auth/drive.appdata';
  return [
    driveScope,
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile'
  ];
}

function getBundledOAuthClientId() {
  try {
    const manifest = chrome?.runtime?.getManifest?.();
    const manifestCid = manifest?.oauth2?.client_id;
    if (typeof manifestCid === 'string' && manifestCid.trim()) {
      return { kind: 'manifest', clientId: manifestCid.trim() };
    }
  } catch {
    // Ignore if manifest unavailable
  }
  const envCid = (import.meta?.env?.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envCid) {
    return { kind: 'env', clientId: envCid };
  }
  return { kind: 'none', clientId: '' };
}

async function getStoredSessionToken() {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.session) {
      const res = await chrome.storage.session.get(TOKEN_STORAGE_KEY);
      return res?.[TOKEN_STORAGE_KEY] || null;
    }
    const raw = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function setStoredSessionToken(tokenObj) {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.session) {
      if (tokenObj) await chrome.storage.session.set({ [TOKEN_STORAGE_KEY]: tokenObj });
      else await chrome.storage.session.remove(TOKEN_STORAGE_KEY);
      return;
    }
    if (tokenObj) sessionStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(tokenObj));
    else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Non-fatal fallback
  }
}

function parseOAuthRedirectToken(redirectUrl) {
  const parsed = new URL(redirectUrl);
  const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ''));
  const accessToken = hashParams.get('access_token');
  const expiresIn = Number(hashParams.get('expires_in') || 3500);
  const err = hashParams.get('error') || parsed.searchParams.get('error');
  if (err) {
    throw new Error(`Google Sign-In failed: ${err}`);
  }
  if (!accessToken) {
    throw new Error('Google Sign-In did not return an access token.');
  }
  return {
    accessToken,
    expiresAt: Date.now() + Math.max(60, expiresIn - 60) * 1000
  };
}

async function acquireTokenViaWebAuthFlow({ clientId, folderScope, interactive }) {
  if (!chrome.identity?.launchWebAuthFlow) {
    throw new Error('Chrome Identity WebAuthFlow API is unavailable in this browser.');
  }
  const redirectUri = getExtensionRedirectUrl();
  if (!redirectUri) {
    throw new Error('Could not resolve Chrome Extension Redirect URI.');
  }

  const scopes = getScopesForMode(folderScope).join(' ');
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('response_type', 'token');
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', scopes);
  authUrl.searchParams.set('include_granted_scopes', 'true');
  authUrl.searchParams.set('prompt', interactive ? 'consent select_account' : 'none');

  const responseUrl = await chrome.identity.launchWebAuthFlow({
    url: authUrl.toString(),
    interactive: Boolean(interactive)
  });

  if (!responseUrl) {
    throw new Error('Google Sign-In was cancelled.');
  }
  const tokenObj = parseOAuthRedirectToken(responseUrl);
  await setStoredSessionToken({ ...tokenObj, clientId, folderScope });
  return tokenObj.accessToken;
}

async function acquireTokenViaChromeIdentity({ interactive }) {
  if (!chrome.identity?.getAuthToken) {
    throw new Error('chrome.identity.getAuthToken is unavailable.');
  }
  const result = await chrome.identity.getAuthToken({ interactive: Boolean(interactive) });
  const token = typeof result === 'string' ? result : result?.token;
  if (!token) {
    throw new Error('Could not acquire Chrome Google Auth token.');
  }
  return token;
}

export async function clearCachedDriveToken() {
  const session = await getStoredSessionToken();
  await setStoredSessionToken(null);
  if (session?.accessToken && chrome.identity?.removeCachedAuthToken) {
    try {
      await chrome.identity.removeCachedAuthToken({ token: session.accessToken });
    } catch {
      // Ignore cleanup errors
    }
  }
  if (chrome.identity?.clearAllCachedAuthTokens) {
    try {
      await chrome.identity.clearAllCachedAuthTokens();
    } catch {
      // Ignore if unsupported
    }
  }
}

export async function getValidDriveToken(state, { interactive = false } = {}) {
  if (!isDriveSyncRuntimeAvailable() || !chrome.identity) {
    throw new Error('Google Drive Sync works inside the installed Chrome Extension (reload in chrome://extensions).');
  }

  const syncCfg = state?.driveSync || {};
  const folderScope = syncCfg.folderScope || 'appdata';
  const bundled = getBundledOAuthClientId();

  // Prefer cached session token when still valid and matching scope
  const session = await getStoredSessionToken();
  if (
    session?.accessToken &&
    session.expiresAt > Date.now() &&
    session.folderScope === folderScope
  ) {
    return session.accessToken;
  }

  if (bundled.kind === 'manifest') {
    return acquireTokenViaChromeIdentity({ interactive });
  }

  if (bundled.kind === 'env') {
    return acquireTokenViaWebAuthFlow({
      clientId: bundled.clientId,
      folderScope,
      interactive
    });
  }

  throw new Error(
    'Google OAuth Client ID is not configured in this build yet. Add oauth2.client_id in public/manifest.json or VITE_GOOGLE_CLIENT_ID in .env and rebuild.'
  );
}

async function driveFetch(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
  if (res.status === 401) {
    const err = new Error('Google Drive session expired. Please reconnect.');
    err.status = 401;
    throw err;
  }
  if (!res.ok) {
    const bodyText = await res.text().catch(() => '');
    const err = new Error(`Google Drive error (${res.status}): ${bodyText.slice(0, 180) || res.statusText}`);
    err.status = res.status;
    throw err;
  }
  return res;
}

async function fetchGoogleUserInfo(token) {
  const res = await driveFetch('https://www.googleapis.com/oauth2/v2/userinfo', token);
  return res.json();
}

async function ensureVisibleSyncFolderId(token) {
  const q = `name='${SYNC_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&spaces=drive`;
  const searchRes = await (await driveFetch(searchUrl, token)).json();
  if (searchRes.files?.[0]?.id) {
    return searchRes.files[0].id;
  }

  const createRes = await driveFetch('https://www.googleapis.com/drive/v3/files', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: SYNC_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder'
    })
  });
  const created = await createRes.json();
  return created.id;
}

async function findRemoteSyncFile(token, folderScope = 'appdata') {
  const spaces = folderScope === 'drive-file' ? 'drive' : 'appDataFolder';
  let q = `name='${SYNC_FILENAME}' and trashed=false`;
  if (folderScope === 'drive-file') {
    const folderId = await ensureVisibleSyncFolderId(token);
    q += ` and '${folderId}' in parents`;
  }
  const url = `https://www.googleapis.com/drive/v3/files?spaces=${spaces}&q=${encodeURIComponent(
    q
  )}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc`;
  const data = await (await driveFetch(url, token)).json();
  return data.files?.[0] || null;
}

async function downloadRemoteSyncFile(token, fileId) {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  const res = await driveFetch(url, token);
  return res.json();
}

async function uploadRemoteSyncFile(token, { existingFileId, folderScope, payload }) {
  const metadata = {
    name: SYNC_FILENAME,
    mimeType: 'application/json'
  };

  if (!existingFileId) {
    if (folderScope === 'drive-file') {
      const folderId = await ensureVisibleSyncFolderId(token);
      metadata.parents = [folderId];
    } else {
      metadata.parents = ['appDataFolder'];
    }
  }

  const boundary = `worktab_sync_${Date.now()}`;
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(payload)}\r\n` +
    `--${boundary}--`;

  const baseUrl = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        existingFileId
      )}?uploadType=multipart&fields=id,modifiedTime`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;

  const res = await driveFetch(baseUrl, token, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body: multipartBody
  });
  return res.json();
}

function itemTimestamp(item) {
  if (!item || typeof item !== 'object') return 0;
  return Number(item.updatedAt || item.createdAt || item.lastGeneratedAt || 0);
}

function mergeTombstones(localList = [], remoteList = [], now = Date.now()) {
  const cutoff = now - TOMBSTONE_TTL_MS;
  const map = new Map();
  for (const t of [...localList, ...remoteList]) {
    if (!t?.id) continue;
    const deletedAt = Number(t.deletedAt || 0);
    if (deletedAt < cutoff) continue;
    const prev = map.get(String(t.id)) || 0;
    if (deletedAt > prev) map.set(String(t.id), deletedAt);
  }
  return Array.from(map.entries())
    .map(([id, deletedAt]) => ({ id, deletedAt }))
    .sort((a, b) => a.deletedAt - b.deletedAt)
    .slice(-500);
}

function mergeEntityArray(localArr = [], remoteArr = [], tombstoneMap = new Map()) {
  const byId = new Map();
  const order = [];

  for (const raw of [...remoteArr, ...localArr]) {
    if (!raw || !raw.id) continue;
    const id = String(raw.id);
    const deletedAt = tombstoneMap.get(id) || 0;
    const ts = itemTimestamp(raw);
    if (deletedAt && deletedAt >= ts) {
      continue;
    }
    const existing = byId.get(id);
    if (!existing) {
      byId.set(id, structuredClone(raw));
      order.push(id);
    } else if (ts >= itemTimestamp(existing)) {
      byId.set(id, structuredClone(raw));
    }
  }

  return order.map((id) => byId.get(id)).filter(Boolean);
}

/**
 * Strip device-local connection secrets/metadata before pushing state to Google Drive.
 */
export function serializeSyncPayload(state) {
  const clean = structuredClone(state || DEFAULT_STATE);
  const deviceId = clean.driveSync?.deviceId || '';
  const localUpdatedAt = Number(clean.driveSync?.localUpdatedAt || Date.now());
  delete clean.driveSync;

  return {
    schemaVersion: clean.schemaVersion || 2,
    exportedAt: Date.now(),
    localUpdatedAt,
    deviceId,
    workspace: clean
  };
}

/**
 * Conflict-free two-way merge between local state and remote Google Drive envelope.
 */
export function mergeWorkspaceStates(localState, remoteEnvelope) {
  if (!remoteEnvelope || typeof remoteEnvelope !== 'object') {
    return { merged: structuredClone(localState), shouldUpload: true };
  }

  const remote = remoteEnvelope.workspace || remoteEnvelope;
  const now = Date.now();
  const localTs = Number(localState?.driveSync?.localUpdatedAt || 0);
  const remoteTs = Number(remoteEnvelope.localUpdatedAt || remoteEnvelope.exportedAt || 0);

  const mergedTombstones = mergeTombstones(localState?.deletedIds, remote?.deletedIds, now);
  const tombstoneMap = new Map(mergedTombstones.map((t) => [String(t.id), Number(t.deletedAt)]));

  const isInitialSetup = !localState?.onboardingCompleted && !localState?.profile?.name?.trim();
  const preferRemoteScalars = remoteTs > localTs || isInitialSetup;
  const merged = structuredClone(localState);

  // Merge top-level profile, business & settings cleanly
  if (preferRemoteScalars) {
    if (remote.profile) merged.profile = structuredClone(remote.profile);
    if (remote.business) merged.business = structuredClone(remote.business);
    if (remote.settings) {
      merged.settings = {
        ...merged.settings,
        ...remote.settings
      };
    }
  }

  // Always union/merge business links so links added on either device survive unless tombstoned
  merged.business = merged.business || structuredClone(DEFAULT_STATE.business);
  merged.business.links = mergeEntityArray(
    localState?.business?.links || [],
    remote?.business?.links || [],
    tombstoneMap
  );

  // Merge all top-level entity arrays by ID + timestamp + tombstones
  for (const key of COLLECTION_KEYS) {
    merged[key] = mergeEntityArray(localState?.[key] || [], remote?.[key] || [], tombstoneMap);
  }

  // Merge prompt & taxonomy categories cleanly
  const localCats = Array.isArray(localState?.promptCategories) ? localState.promptCategories : DEFAULT_PROMPT_CATEGORIES;
  const remoteCats = Array.isArray(remote?.promptCategories) ? remote.promptCategories : [];
  merged.promptCategories = Array.from(new Set([...localCats, ...remoteCats]));

  const mergeObjCategories = (key, fallback) => {
    const localList = Array.isArray(localState?.[key]) && localState[key].length > 0 ? localState[key] : fallback;
    const remoteList = Array.isArray(remote?.[key]) ? remote[key] : [];
    const byId = new Map();
    for (const c of [...localList, ...remoteList]) {
      if (c?.id && c?.label && !byId.has(String(c.id))) {
        byId.set(String(c.id), { id: String(c.id), label: String(c.label) });
      }
    }
    return Array.from(byId.values());
  };

  merged.expenseCategories = mergeObjCategories('expenseCategories', DEFAULT_EXPENSE_CATEGORIES);
  merged.emailCategories = mergeObjCategories('emailCategories', DEFAULT_EMAIL_CATEGORIES);
  merged.linkCategories = mergeObjCategories('linkCategories', DEFAULT_LINK_CATEGORIES);

  // Keep newer encrypted vault payload
  const localVaultTs = Number(localState?.vault?.updatedAt || 0);
  const remoteVaultTs = Number(remote?.vault?.updatedAt || 0);
  if (remoteVaultTs > localVaultTs && remote?.vault?.isSetup) {
    merged.vault = structuredClone(remote.vault);
  }

  // Merge calendar sync events if present
  merged.calendarSync = merged.calendarSync || structuredClone(DEFAULT_STATE.calendarSync);
  if (remote?.calendarSync) {
    merged.calendarSync.gcalIcalUrl =
      preferRemoteScalars && remote.calendarSync.gcalIcalUrl
        ? remote.calendarSync.gcalIcalUrl
        : localState?.calendarSync?.gcalIcalUrl || remote.calendarSync.gcalIcalUrl || '';
    merged.calendarSync.importedEvents = mergeEntityArray(
      localState?.calendarSync?.importedEvents || [],
      remote.calendarSync.importedEvents || [],
      tombstoneMap
    );
  }

  merged.onboardingCompleted = Boolean(localState?.onboardingCompleted || remote?.onboardingCompleted);
  merged.deletedIds = mergedTombstones;
  merged.driveSync = {
    ...(localState?.driveSync || DEFAULT_STATE.driveSync),
    localUpdatedAt: Math.max(localTs, remoteTs)
  };

  return {
    merged,
    shouldUpload: localTs >= remoteTs || Boolean(localState?.driveSync?.pendingChanges)
  };
}

export async function connectGoogleDrive({ folderScope = 'appdata' } = {}) {
  const state = await loadState();
  const draftCfg = {
    ...state.driveSync,
    folderScope
  };

  const token = await getValidDriveToken({ ...state, driveSync: draftCfg }, { interactive: true });
  const profile = await fetchGoogleUserInfo(token);

  const connectedState = await saveState(
    {
      ...state,
      driveSync: {
        ...draftCfg,
        enabled: true,
        autoSync: true,
        accountEmail: profile?.email || '',
        accountName: profile?.name || '',
        lastError: ''
      }
    },
    { markDirty: false, trackDeletions: false }
  );

  return syncWithGoogleDrive({
    interactive: false,
    forcePull: !state.onboardingCompleted,
    initialState: connectedState
  });
}

export async function disconnectGoogleDrive() {
  await clearCachedDriveToken();
  const state = await loadState();
  return saveState(
    {
      ...state,
      driveSync: {
        ...state.driveSync,
        enabled: false,
        accountEmail: '',
        accountName: '',
        driveFileId: '',
        pendingChanges: false,
        lastError: ''
      }
    },
    { markDirty: false, trackDeletions: false }
  );
}

export async function syncWithGoogleDrive({ interactive = false, forceUpload = false, forcePull = false, initialState = null } = {}) {
  if (inFlightSync) return inFlightSync;

  inFlightSync = (async () => {
    const state = initialState || (await loadState());
    if (!state.driveSync?.enabled && !interactive) {
      return { skipped: true, reason: 'disabled', state };
    }

    const folderScope = state.driveSync?.folderScope || 'appdata';

    const runOnce = async (allowRetry) => {
      const token = await getValidDriveToken(state, { interactive });
      try {
        const remoteFile = await findRemoteSyncFile(token, folderScope);
        let nextState = structuredClone(state);
        let uploadedMeta = remoteFile;

        if (!remoteFile) {
          // First upload to Google Drive
          const payload = serializeSyncPayload(nextState);
          uploadedMeta = await uploadRemoteSyncFile(token, {
            existingFileId: null,
            folderScope,
            payload
          });
        } else if (forcePull) {
          const remoteEnvelope = await downloadRemoteSyncFile(token, remoteFile.id);
          const { merged } = mergeWorkspaceStates(nextState, remoteEnvelope);
          nextState = merged;
        } else {
          const remoteModifiedMs = remoteFile.modifiedTime ? new Date(remoteFile.modifiedTime).getTime() : 0;
          const lastKnownRemoteMs = Number(nextState.driveSync?.lastRemoteModifiedAt || 0);
          const remoteChanged = remoteModifiedMs > lastKnownRemoteMs;
          const localDirty = Boolean(nextState.driveSync?.pendingChanges) || forceUpload;

          if (remoteChanged) {
            const remoteEnvelope = await downloadRemoteSyncFile(token, remoteFile.id);
            const { merged, shouldUpload } = mergeWorkspaceStates(nextState, remoteEnvelope);
            nextState = merged;
            if (shouldUpload || forceUpload) {
              const payload = serializeSyncPayload(nextState);
              uploadedMeta = await uploadRemoteSyncFile(token, {
                existingFileId: remoteFile.id,
                folderScope,
                payload
              });
            }
          } else if (localDirty) {
            const payload = serializeSyncPayload(nextState);
            uploadedMeta = await uploadRemoteSyncFile(token, {
              existingFileId: remoteFile.id,
              folderScope,
              payload
            });
          }
        }

        const now = Date.now();
        const saved = await saveState(
          {
            ...nextState,
            driveSync: {
              ...nextState.driveSync,
              enabled: true,
              driveFileId: uploadedMeta?.id || nextState.driveSync?.driveFileId || '',
              lastSyncedAt: now,
              lastRemoteModifiedAt: uploadedMeta?.modifiedTime
                ? new Date(uploadedMeta.modifiedTime).getTime()
                : nextState.driveSync?.lastRemoteModifiedAt || now,
              pendingChanges: false,
              lastError: ''
            }
          },
          { markDirty: false, trackDeletions: false }
        );

        return { skipped: false, restoredFromBackup: Boolean(remoteFile), state: saved };
      } catch (err) {
        if (err?.status === 401 && allowRetry) {
          await clearCachedDriveToken();
          return runOnce(false);
        }
        throw err;
      }
    };

    try {
      return await runOnce(true);
    } catch (err) {
      const latest = await loadState();
      await saveState(
        {
          ...latest,
          driveSync: {
            ...latest.driveSync,
            lastError: err?.message || 'Sync failed'
          }
        },
        { markDirty: false, trackDeletions: false }
      );
      throw err;
    } finally {
      inFlightSync = null;
    }
  })();

  return inFlightSync;
}
