const STORAGE_KEY = 'ronys_new_tab_state';
const REMINDER_ALARM_PREFIX = 'rnt_reminder_';

const enableSidePanelOnActionClick = () => {
  chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {});
};

enableSidePanelOnActionClick();
chrome.runtime?.onInstalled?.addListener(() => {
  enableSidePanelOnActionClick();
});

/**
 * Listen for scheduled reminder alarms and fire an OS notification when permitted.
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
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
