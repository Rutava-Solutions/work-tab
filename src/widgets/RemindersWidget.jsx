import React, { useState } from 'react';
import { fromAbsolute, getLocalTimeZone, toCalendarDateTime } from '@internationalized/date';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  DatePicker,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  TextField,
  ToggleButton
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Bell,
  Calendar as CalendarIcon,
  Checkmark,
  Clock,
  Delete,
  Download,
  ListMultiSelect,
  Refresh
} from '../ui/icons.jsx';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { buildGoogleCalendarUrl, exportScheduleToIcs } from '../utils/calendarSync.js';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

const REMINDER_ALARM_PREFIX = 'rnt_reminder_';

const reminderRowBase = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  paddingX: 12,
  paddingY: 8,
  borderRadius: 'lg',
  backgroundColor: 'layer-1'
});

const reminderRowOverdue = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  paddingX: 12,
  paddingY: 8,
  borderRadius: 'lg',
  backgroundColor: 'negative-subtle'
});

const reminderRowDone = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  paddingX: 12,
  paddingY: 8,
  borderRadius: 'lg',
  backgroundColor: 'layer-1',
  opacity: 0.55
});

const reminderTitleNormal = style({ font: 'title-sm', fontWeight: 'bold', truncate: true });
const reminderSubNormal = style({ font: 'body-xs', color: 'neutral-subdued' });
const reminderSubOverdue = style({ font: 'body-xs', color: 'negative' });

function defaultDueValue() {
  return toCalendarDateTime(fromAbsolute(Date.now() + 3600000, getLocalTimeZone()));
}

export async function ensureNotificationPermission() {
  if (typeof chrome !== 'undefined' && chrome.permissions) {
    try {
      const granted = await chrome.permissions.contains({ permissions: ['notifications'] });
      if (granted) return true;
      return await chrome.permissions.request({ permissions: ['notifications'] });
    } catch {
      return false;
    }
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    try {
      const res = await Notification.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }
  return typeof Notification !== 'undefined' && Notification.permission === 'granted';
}

export async function fireForegroundReminderAlert(reminder, { isTest = false } = {}) {
  const title = isTest ? 'Work Tab — Test Notification' : `Reminder: ${reminder.title}`;
  const message = isTest
    ? 'Desktop reminder alerts are working on this browser!'
    : reminder.meetingLink
    ? `${reminder.note ? `${reminder.note} · ` : ''}${reminder.meetingLink}`
    : reminder.note || 'Scheduled in Work Tab';

  if (typeof chrome !== 'undefined' && chrome.notifications && chrome.permissions) {
    const hasPerm = await chrome.permissions.contains({ permissions: ['notifications'] });
    if (!hasPerm) return { ok: false, reason: 'Chrome notification permission is not granted yet.' };

    if (chrome.notifications.getPermissionLevel) {
      const level = await new Promise((resolve) => {
        try {
          chrome.notifications.getPermissionLevel((lvl) => resolve(lvl));
        } catch {
          resolve('granted');
        }
      });
      if (level === 'denied') {
        return {
          ok: false,
          reason: 'OS/Chrome notifications are muted. Turn off Windows Do Not Disturb / Focus Assist and allow Chrome notifications in Windows Settings.'
        };
      }
    }

    const iconUrl = chrome.runtime?.getURL?.('assets/icons/icon128.png') || './assets/icons/icon128.png';
    return await new Promise((resolve) => {
      chrome.notifications.create(
        isTest ? `rnt_test_${Date.now()}` : `rnt_notif_${reminder.id}`,
        {
          type: 'basic',
          iconUrl,
          title,
          message,
          priority: 2,
          requireInteraction: !isTest
        },
        (createdId) => {
          const errMsg = chrome.runtime?.lastError?.message;
          if (errMsg || !createdId) {
            resolve({ ok: false, reason: errMsg || 'Notification could not be displayed by Chrome.' });
          } else {
            resolve({ ok: true });
          }
        }
      );
    });
  }

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(title, { body: message, icon: './assets/icons/icon128.png' });
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err?.message || 'Browser Notification failed.' };
    }
  }
  return { ok: false, reason: 'Desktop notifications unavailable outside Chrome extension or blocked.' };
}

export async function scheduleReminderAlarm(reminder) {
  if (typeof chrome === 'undefined' || !chrome.alarms) return;
  try {
    const rawWhen = Number(reminder.dueAt);
    const now = Date.now();
    if (!reminder.done && rawWhen >= now - 60000) {
      const when = Math.max(now + 1500, rawWhen);
      await chrome.alarms.create(`${REMINDER_ALARM_PREFIX}${reminder.id}`, { when });
    } else {
      await chrome.alarms.clear(`${REMINDER_ALARM_PREFIX}${reminder.id}`);
    }
  } catch {
    // Ignore outside extension context.
  }
}

async function clearReminderAlarm(id) {
  if (typeof chrome === 'undefined' || !chrome.alarms) return;
  try {
    await chrome.alarms.clear(`${REMINDER_ALARM_PREFIX}${id}`);
  } catch {
    // Ignore.
  }
}

function formatDue(ts) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(ts));
}

const remCardFull = style({
  gridColumnEnd: 'span 12',
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  minHeight: '[540px]',
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

const remCardCompact = style({
  gridColumnEnd: { default: 'span 12', md: 'span 6', lg: 'span 4' },
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  height: '[380px]',
  display: 'flex',
  flexDirection: 'column',
  gap: 12
});

export function RemindersWidget({ state, onUpdateState, showToast, fullPage = false }) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('reminder');
  const [meetingLink, setMeetingLink] = useState('');
  const [dueDate, setDueDate] = useState(defaultDueValue);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const reminders = [...(state.reminders || [])].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.dueAt - b.dueAt;
  });
  const importedEvents = state.calendarSync?.importedEvents || [];
  const activeCount = reminders.filter((r) => !r.done).length;
  const selectedRems = reminders.filter((r) => selectedIds.includes(r.id));

  const handleAdd = async (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !dueDate) return;
    const dueAt =
      typeof dueDate.toDate === 'function'
        ? dueDate.toDate(getLocalTimeZone()).getTime()
        : Date.now() + 3600000;

    const reminder = {
      id: makeId('rem'),
      title: trimmed,
      kind,
      meetingLink: kind === 'meeting' ? meetingLink.trim() : '',
      dueAt,
      done: false,
      notified: false,
      createdAt: Date.now()
    };
    await ensureNotificationPermission();
    await scheduleReminderAlarm(reminder);
    await onUpdateState((draft) => {
      draft.reminders.push(reminder);
    });
    setTitle('');
    setMeetingLink('');
    setDueDate(defaultDueValue());
    showToast(`${kind === 'meeting' ? 'Meeting' : 'Reminder'} scheduled!`, 'positive');
  };

  return (
    <article aria-label="Reminders" className={fullPage ? remCardFull : remCardCompact}>
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <Bell />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Reminders &amp; Meetings</Text>
          <Badge variant="neutral" fillStyle="subtle">
            {activeCount} active
          </Badge>
        </div>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <ActionButton
            size="S"
            onPress={async () => {
              const permOk = await ensureNotificationPermission();
              if (!permOk) {
                showToast('Please allow Chrome Notifications in the browser popup or Settings -> Permissions.', 'negative');
                return;
              }
              const res = await fireForegroundReminderAlert({}, { isTest: true });
              if (res.ok) {
                showToast('Test notification sent! Check Windows/Chrome notification tray.', 'positive');
              } else {
                showToast(res.reason, 'negative');
              }
            }}
          >
            <Bell />
            <Text>Test Alert</Text>
          </ActionButton>
          <ActionButton
            size="S"
            onPress={() => {
              exportScheduleToIcs({
                reminders: state.reminders || [],
                todos: state.todos || []
              });
              showToast('Exported schedule (.ics) for Google Calendar!', 'positive');
            }}
          >
            <Download />
            <Text>.ics Sync</Text>
          </ActionButton>
          <ToggleButton
            size="S"
            isSelected={selectMode}
            onChange={(val) => {
              setSelectMode(val);
              if (!val) setSelectedIds([]);
            }}
          >
            <ListMultiSelect />
            <Text>Select</Text>
          </ToggleButton>
        </div>
      </div>

      {selectMode && (
        <BulkActionBar
          totalCount={reminders.length}
          selectedIds={selectedIds}
          onSelectAll={() => setSelectedIds(reminders.map((r) => r.id))}
          onClearSelection={() => setSelectedIds([])}
          onExitSelectMode={() => {
            setSelectMode(false);
            setSelectedIds([]);
          }}
          onExportCsv={() => {
            exportItemsCsv(
              'reminders-export.csv',
              [
                { header: 'Title', accessor: 'title' },
                { header: 'Due', accessor: (r) => new Date(r.dueAt).toISOString() },
                { header: 'Done', accessor: (r) => (r.done ? 'Yes' : 'No') }
              ],
              selectedRems
            );
            showToast(`Exported ${selectedRems.length} reminders as CSV!`, 'positive');
          }}
          onExportJson={() => {
            exportItemsJson('reminders-export.json', selectedRems);
            showToast(`Exported ${selectedRems.length} reminders as JSON!`, 'positive');
          }}
          onDeleteSelected={async () => {
            for (const id of selectedIds) await clearReminderAlarm(id);
            await onUpdateState((draft) => {
              draft.reminders = draft.reminders.filter((r) => !selectedIds.includes(r.id));
            });
            showToast(`Deleted ${selectedIds.length} reminders.`);
            setSelectedIds([]);
          }}
          extraActions={
            <ActionButton
              size="S"
              isDisabled={selectedIds.length === 0}
              onPress={async () => {
                for (const id of selectedIds) await clearReminderAlarm(id);
                await onUpdateState((draft) => {
                  for (const r of draft.reminders) {
                    if (selectedIds.includes(r.id)) r.done = true;
                  }
                });
                showToast(`Marked ${selectedIds.length} reminders done!`, 'positive');
                setSelectedIds([]);
              }}
            >
              <Text>Mark Done</Text>
            </ActionButton>
          }
        />
      )}

      <form onSubmit={handleAdd} className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
        <div className={style({ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' })}>
          <SegmentedControl aria-label="Reminder or Meeting type" size="S" selectedKey={kind} onSelectionChange={(k) => setKind(String(k))}>
            <SegmentedControlItem id="reminder">Reminder</SegmentedControlItem>
            <SegmentedControlItem id="meeting">Meeting</SegmentedControlItem>
          </SegmentedControl>
          <TextField
            aria-label="Reminder or meeting title"
            placeholder={kind === 'meeting' ? 'Client call, sprint review...' : 'Remind me to...'}
            value={title}
            onChange={setTitle}
            styles={style({ flexGrow: 1, minWidth: { default: 0, sm: 180 } })}
          />
        </div>
        {kind === 'meeting' && (
          <TextField
            aria-label="Meeting link or location"
            placeholder="Meet / Zoom link or room (optional)"
            value={meetingLink}
            onChange={setMeetingLink}
          />
        )}
        <div className={style({ display: 'flex', gap: 8, alignItems: 'end' })}>
          <DatePicker
            aria-label="Due date and time"
            granularity="minute"
            value={dueDate}
            onChange={setDueDate}
            styles={style({ flexGrow: 1 })}
          />
          <Button type="submit" variant="accent">
            Set
          </Button>
        </div>
      </form>

      <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
        {reminders.length === 0 ? (
          <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
            <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
              No reminders scheduled. Set one for calls, deadlines, or breaks.
            </Text>
          </div>
        ) : (
          reminders.map((r) => {
            const isOverdue = !r.done && r.dueAt <= Date.now();
            const rowClass = r.done ? reminderRowDone : isOverdue ? reminderRowOverdue : reminderRowBase;
            return (
              <div key={r.id} className={rowClass}>
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                  {selectMode && (
                    <Checkbox
                      aria-label={`Select ${r.title}`}
                      isSelected={selectedIds.includes(r.id)}
                      onChange={() => setSelectedIds((prev) => toggleIdInArray(prev, r.id))}
                    />
                  )}
                  {isOverdue ? <Bell /> : <Clock />}
                  <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                    <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
                      <Text styles={reminderTitleNormal}>{r.title}</Text>
                      {r.kind === 'meeting' && (
                        <Badge variant="informative" fillStyle="subtle" size="S">
                          Meeting
                        </Badge>
                      )}
                    </div>
                    <Text styles={isOverdue ? reminderSubOverdue : reminderSubNormal}>
                      {isOverdue ? 'Due now · ' : ''}
                      {formatDue(r.dueAt)}
                      {r.meetingLink ? ` · ${r.meetingLink}` : ''}
                    </Text>
                  </div>
                </div>
                <div className={style({ display: 'flex', gap: 2, alignItems: 'center' })}>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label={`Add ${r.title} to Google Calendar`}
                    onPress={() => {
                      const url = buildGoogleCalendarUrl({
                        title: r.kind === 'meeting' ? `Meeting: ${r.title}` : r.title,
                        startTs: r.dueAt,
                        endTs: r.dueAt + 1800000,
                        details: r.note || 'Scheduled via Work Tab',
                        location: r.meetingLink || ''
                      });
                      window.open(url, '_blank', 'noopener');
                    }}
                  >
                    <CalendarIcon />
                  </ActionButton>
                  {!r.done && (
                    <ActionButton
                      isQuiet
                      size="S"
                      aria-label={`Snooze ${r.title} 15 minutes`}
                      onPress={async () => {
                        let snoozed = null;
                        await onUpdateState((draft) => {
                          const target = draft.reminders.find((x) => x.id === r.id);
                          if (target) {
                            target.dueAt = Math.max(Date.now(), target.dueAt) + 15 * 60 * 1000;
                            target.notified = false;
                            snoozed = { ...target };
                          }
                        });
                        if (snoozed) await scheduleReminderAlarm(snoozed);
                        showToast('Snoozed 15 minutes');
                      }}
                    >
                      <Clock />
                    </ActionButton>
                  )}
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label={r.done ? `Reopen ${r.title}` : `Mark ${r.title} done`}
                    onPress={async () => {
                      let updated = null;
                      await onUpdateState((draft) => {
                        const target = draft.reminders.find((x) => x.id === r.id);
                        if (target) {
                          target.done = !target.done;
                          updated = { ...target };
                        }
                      });
                      if (updated) await scheduleReminderAlarm(updated);
                    }}
                  >
                    {r.done ? <Refresh /> : <Checkmark />}
                  </ActionButton>
                  <ActionButton
                    isQuiet
                    size="S"
                    aria-label={`Delete ${r.title}`}
                    onPress={() =>
                      requestDelete({
                        title: `Delete "${r.title}"?`,
                        message: 'This reminder and its Chrome alarm will be permanently removed.',
                        confirmLabel: 'Delete Reminder',
                        onConfirm: async () => {
                          await clearReminderAlarm(r.id);
                          await onUpdateState((draft) => {
                            draft.reminders = draft.reminders.filter((x) => x.id !== r.id);
                          });
                        }
                      })
                    }
                  >
                    <Delete />
                  </ActionButton>
                </div>
              </div>
            );
          })
        )}
        {fullPage && importedEvents.length > 0 && (
          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 })}>
            <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
              Synced Google Calendar Events ({importedEvents.length})
            </Text>
            {importedEvents.slice(0, 10).map((ev) => (
              <div key={ev.id} className={reminderRowBase}>
                <div className={style({ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 })}>
                  <CalendarIcon />
                  <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                    <Text styles={reminderTitleNormal}>{ev.title}</Text>
                    <Text styles={reminderSubNormal}>
                      {formatDue(ev.startTs)}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </Text>
                  </div>
                </div>
                <Badge variant="positive" fillStyle="subtle" size="S">
                  GCal
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>
      {confirmDialog}
    </article>
  );
}
