const hasPermissionsApi = () =>
  typeof chrome !== 'undefined' && Boolean(chrome.permissions);

export const PERMISSION_DEFINITIONS = [
  {
    key: 'storage',
    title: 'Local Storage',
    description: 'Keeps your profile, notes, to-dos, reminders, and business link vault offline in Chrome.',
    optional: false
  },
  {
    key: 'alarms',
    title: 'Reminder Alarms',
    description: 'Schedules timed reminders reliably even when no new tab is currently open.',
    optional: false
  },
  {
    key: 'search',
    title: 'Chrome Default Search',
    description: 'Lets the search bar query your configured Chrome default search engine.',
    optional: false
  },
  {
    key: 'notifications',
    title: 'Desktop Notifications',
    description: 'Shows native Chrome reminder popups when a scheduled reminder becomes due.',
    optional: true
  },
  {
    key: 'identity',
    title: 'Google Drive Sync',
    description: 'Connects your Google Account via OAuth to automatically back up and sync workspace data to your Drive.',
    optional: false
  }
];

export async function getPermissionsStatus() {
  if (!hasPermissionsApi()) {
    return {
      isExtensionContext: false,
      permissions: {
        storage: true,
        alarms: false,
        search: false,
        notifications: false,
        identity: false
      },
      notificationLevel: 'denied'
    };
  }

  const checks = await Promise.all(
    PERMISSION_DEFINITIONS.map(async (def) => {
      try {
        const granted = await chrome.permissions.contains({ permissions: [def.key] });
        return [def.key, granted];
      } catch {
        return [def.key, false];
      }
    })
  );

  const permissions = Object.fromEntries(checks);
  let notificationLevel = permissions.notifications ? 'granted' : 'denied';
  if (permissions.notifications && chrome.notifications?.getPermissionLevel) {
    try {
      notificationLevel = await chrome.notifications.getPermissionLevel();
    } catch {
      // Ignore if unavailable.
    }
  }

  return {
    isExtensionContext: true,
    permissions,
    notificationLevel
  };
}

export async function requestOptionalPermission(permissionName) {
  if (!hasPermissionsApi()) return false;
  try {
    return await chrome.permissions.request({ permissions: [permissionName] });
  } catch {
    return false;
  }
}

export async function removeOptionalPermission(permissionName) {
  if (!hasPermissionsApi()) return false;
  try {
    return await chrome.permissions.remove({ permissions: [permissionName] });
  } catch {
    return false;
  }
}
