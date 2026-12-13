const STORAGE_KEY = 'ronys_new_tab_state';
const TOKEN_STORAGE_KEY = 'rnt_drive_token_session';
const REMINDER_ALARM_PREFIX = 'rnt_reminder_';
const DRIVE_DEBOUNCE_ALARM = 'rnt_drive_sync_debounce';
const DRIVE_PERIODIC_ALARM = 'rnt_drive_sync_periodic';

const enableSidePanelOnActionClick = () => {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
};

const ensurePeriodicDriveSyncAlarm = () => {
  chrome.alarms?.get?.(DRIVE_PERIODIC_ALARM, (existing) => {
    if (!existing) {
      chrome.alarms?.create?.(DRIVE_PERIODIC_ALARM, { periodInMinutes: 15 });
    }
  });
};

enableSidePanelOnActionClick();
ensurePeriodicDriveSyncAlarm();

chrome.runtime?.onInstalled?.addListener(() => {
  enableSidePanelOnActionClick();
  ensurePeriodicDriveSyncAlarm();
});

chrome.runtime?.onStartup?.addListener(() => {
  ensurePeriodicDriveSyncAlarm();
});

async function getBackgroundDriveToken(state) {
  if (!chrome.identity) return null;

  const folderScope = state?.driveSync?.folderScope || 'appdata';

  try {
    const sess = await chrome.storage?.session?.get?.(TOKEN_STORAGE_KEY);
    const cached = sess?.[TOKEN_STORAGE_KEY];
    if (
      cached?.accessToken &&
      cached.expiresAt > Date.now() &&
      cached.folderScope === folderScope
    ) {
      return cached.accessToken;
    }
  } catch {
    // Ignore session read error
  }

  if (chrome.identity.getAuthToken) {
    try {
      const res = await chrome.identity.getAuthToken({ interactive: false });
      return typeof res === 'string' ? res : res?.token || null;
    } catch {
      return null;
    }
  }

  return null;
}

async function runBackgroundPendingPush() {
  try {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    const state = res?.[STORAGE_KEY];
    if (!state?.driveSync?.enabled || !state?.driveSync?.autoSync || !state?.driveSync?.pendingChanges) {
      return;
    }

    const token = await getBackgroundDriveToken(state);
    if (!token) return;

    const folderScope = state.driveSync.folderScope || 'appdata';
    const spaces = folderScope === 'drive-file' ? 'drive' : 'appDataFolder';
    const findUrl = `https://www.googleapis.com/drive/v3/files?spaces=${spaces}&q=${encodeURIComponent(
      "name='work-tab-sync.json' and trashed=false"
    )}&fields=files(id,modifiedTime)&orderBy=modifiedTime desc`;

    const listRes = await fetch(findUrl, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!listRes.ok) return;
    const listJson = await listRes.json();
    const remoteFile = listJson.files?.[0] || null;

    // If another device pushed a newer remote file, defer 2-way merge to full frontend sync
    if (remoteFile?.modifiedTime) {
      const remoteMs = new Date(remoteFile.modifiedTime).getTime();
      if (remoteMs > Number(state.driveSync.lastRemoteModifiedAt || 0)) {
        return;
      }
    }

    const clean = structuredClone(state);
    const deviceId = clean.driveSync?.deviceId || '';
    const localUpdatedAt = Number(clean.driveSync?.localUpdatedAt || Date.now());
    delete clean.driveSync;

    const payload = {
      schemaVersion: clean.schemaVersion || 2,
      exportedAt: Date.now(),
      localUpdatedAt,
      deviceId,
      workspace: clean
    };

    let targetId = remoteFile?.id || null;
    const metadata = { name: 'work-tab-sync.json', mimeType: 'application/json' };
    if (!targetId && folderScope === 'appdata') {
      metadata.parents = ['appDataFolder'];
    } else if (!targetId && folderScope === 'drive-file') {
      // Defer creating visible folder to interactive/foreground sync
      return;
    }

    const boundary = `worktab_bg_${Date.now()}`;
    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json\r\n\r\n` +
      `${JSON.stringify(payload)}\r\n` +
      `--${boundary}--`;

    const uploadUrl = targetId
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
          targetId
        )}?uploadType=multipart&fields=id,modifiedTime`
      : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;

    const uploadRes = await fetch(uploadUrl, {
      method: targetId ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body
    });
    if (!uploadRes.ok) return;

    const uploadedMeta = await uploadRes.json();
    const now = Date.now();
    await chrome.storage.local.set({
      [STORAGE_KEY]: {
        ...state,
        driveSync: {
          ...state.driveSync,
          driveFileId: uploadedMeta?.id || state.driveSync.driveFileId || '',
          lastSyncedAt: now,
          lastRemoteModifiedAt: uploadedMeta?.modifiedTime
            ? new Date(uploadedMeta.modifiedTime).getTime()
            : now,
          pendingChanges: false,
          lastError: ''
        }
      }
    });
  } catch (err) {
    console.warn('[Work Tab background] Drive push skipped:', err?.message || err);
  }
}

if (chrome.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[STORAGE_KEY]?.newValue) return;
    const next = changes[STORAGE_KEY].newValue;
    if (next?.driveSync?.enabled && next?.driveSync?.autoSync && next?.driveSync?.pendingChanges) {
      chrome.alarms?.create?.(DRIVE_DEBOUNCE_ALARM, { delayInMinutes: 0.15 });
    }
  });
}

/**
 * Listen for scheduled reminder alarms and Drive auto-sync alarms.
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm?.name === DRIVE_DEBOUNCE_ALARM || alarm?.name === DRIVE_PERIODIC_ALARM) {
    await runBackgroundPendingPush();
    return;
  }

  if (!alarm?.name?.startsWith(REMINDER_ALARM_PREFIX)) return;

  const reminderId = alarm.name.slice(REMINDER_ALARM_PREFIX.length);
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const state = result?.[STORAGE_KEY];
    const reminders = Array.isArray(state?.reminders) ? state.reminders : [];
    const reminder = reminders.find((item) => item.id === reminderId);

    if (!reminder || reminder.done) return;

    const hasNotifPerm = await chrome.permissions.contains({ permissions: ['notifications'] });
    if (hasNotifPerm && chrome.notifications) {
      await chrome.notifications.create(`rnt_notif_${reminder.id}`, {
        type: 'basic',
        iconUrl: 'assets/icons/icon128.png',
        title: `Reminder: ${reminder.title}`,
        message: reminder.note || 'Scheduled in Work Tab',
        priority: 2,
        requireInteraction: true
      });
    }

    // Mark notified so open tabs can highlight it cleanly.
    const updatedReminders = reminders.map((item) =>
      item.id === reminderId ? { ...item, notified: true } : item
    );
    await chrome.storage.local.set({
      [STORAGE_KEY]: { ...state, reminders: updatedReminders }
    });
  } catch (err) {
    console.error('[RNT background] Failed handling alarm:', err);
  }
});

if (chrome.notifications?.onClicked) {
  chrome.notifications.onClicked.addListener(async (notificationId) => {
    await chrome.notifications.clear(notificationId);
    await chrome.tabs.create({ url: 'chrome://newtab' });
  });
}
