import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDateTime, fromAbsolute, getLocalTimeZone, toCalendarDateTime } from '@internationalized/date';
import {
  ActionButton,
  Badge,
  Button,
  Checkbox,
  Content,
  DatePicker,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  SegmentedControl,
  SegmentedControlItem,
  Text,
  TextField,
  ToggleButton
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Add,
  Bell,
  Calendar as CalendarIcon,
  Checkmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Delete,
  Download,
  ListMultiSelect,
  OpenIn,
  Refresh
} from '../ui/icons.jsx';
import { BulkActionBar } from '../components/BulkActionBar.jsx';
import { useConfirmDelete } from '../components/ConfirmDeleteDialog.jsx';
import { buildGoogleCalendarUrl, exportScheduleToIcs } from '../utils/calendarSync.js';
import { exportItemsCsv, exportItemsJson, toggleIdInArray } from '../utils/export.js';
import { makeId } from '../utils/storage.js';

const REMINDER_ALARM_PREFIX = 'rnt_reminder_';
const WEEKDAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const HOUR_HEIGHT = 46;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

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

function toDayKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatShortTime(ts) {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(ts));
}

function formatHourLabel(hour) {
  if (hour === 0) return '12 AM';
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return '12 PM';
  return `${hour - 12} PM`;
}

function formatDue(ts) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(ts));
}

function buildMonthGridDates(anchor) {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;
  return Array.from({ length: totalCells }, (_, i) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
}

function buildWeekDates(anchor) {
  const dow = anchor.getDay();
  const sunday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - dow);
  return Array.from({ length: 7 }, (_, i) => new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i));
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
  const title = isTest ? 'Work Tab — Test Notification' : `Calendar: ${reminder.title}`;
  const message = isTest
    ? 'Desktop calendar & reminder alerts are working on this browser!'
    : reminder.meetingLink
    ? `${reminder.note ? `${reminder.note} · ` : ''}${reminder.meetingLink}`
    : reminder.note || 'Scheduled in Work Tab Calendar';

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

const remCardFull = style({
  gridColumnEnd: 'span 12',
  backgroundColor: 'layer-2',
  borderRadius: 'xl',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: 'gray-200',
  padding: 20,
  minHeight: '[580px]',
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

  const [viewMode, setViewMode] = useState('month');
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedDayDate, setSelectedDayDate] = useState(null);

  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const weekScrollRef = useRef(null);
  const { confirmDialog, requestDelete } = useConfirmDelete();

  const reminders = useMemo(
    () =>
      [...(state.reminders || [])].sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return a.dueAt - b.dueAt;
      }),
    [state.reminders]
  );
  const importedEvents = state.calendarSync?.importedEvents || [];
  const recurringTasks = state.recurringTasks || [];
  const activeCount = reminders.filter((r) => !r.done).length;
  const selectedRems = reminders.filter((r) => selectedIds.includes(r.id));

  useEffect(() => {
    if (viewMode === 'week' && weekScrollRef.current) {
      weekScrollRef.current.scrollTop = 7 * HOUR_HEIGHT;
    }
  }, [viewMode]);

  const calendarEvents = useMemo(() => {
    const list = [];
    for (const r of reminders) {
      list.push({
        id: r.id,
        source: 'reminder',
        kind: r.kind === 'meeting' ? 'meeting' : 'reminder',
        title: r.title,
        ts: r.dueAt,
        done: Boolean(r.done),
        meetingLink: r.meetingLink || '',
        raw: r
      });
    }
    for (const ev of importedEvents) {
      if (!ev.startTs) continue;
      list.push({
        id: `gcal_${ev.id}`,
        source: 'gcal',
        kind: 'gcal',
        title: ev.title || 'Google Calendar Event',
        ts: ev.startTs,
        done: false,
        location: ev.location || '',
        raw: ev
      });
    }
    for (const t of recurringTasks) {
      if (!t.active || !t.nextDueDate) continue;
      const [y, m, d] = t.nextDueDate.split('-').map(Number);
      if (!y || !m || !d) continue;
      const dt = new Date(y, m - 1, d, 9, 0, 0);
      list.push({
        id: `rtask_${t.id}`,
        source: 'task',
        kind: 'task',
        title: `${t.text} (${t.frequency})`,
        ts: dt.getTime(),
        done: false,
        raw: t
      });
    }
    return list.sort((a, b) => a.ts - b.ts);
  }, [reminders, importedEvents, recurringTasks]);

  const eventsByDay = useMemo(() => {
    const map = {};
    for (const ev of calendarEvents) {
      const k = toDayKey(ev.ts);
      if (!map[k]) map[k] = [];
      map[k].push(ev);
    }
    return map;
  }, [calendarEvents]);

  const openCreateForSlot = (dateObj, hour = 9) => {
    setKind('reminder');
    setTitle('');
    setMeetingLink('');
    setDueDate(new CalendarDateTime(dateObj.getFullYear(), dateObj.getMonth() + 1, dateObj.getDate(), hour, 0));
    setCreateOpen(true);
  };

  const handleAdd = async (e) => {
    e?.preventDefault?.();
    const trimmed = title.trim();
    if (!trimmed || !dueDate) {
      showToast('Enter an event title and date/time.', 'negative');
      return;
    }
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
    setCreateOpen(false);
    showToast(`${kind === 'meeting' ? 'Meeting' : 'Event'} scheduled!`, 'positive');
  };

  const toggleDoneReminder = async (r) => {
    let updated = null;
    await onUpdateState((draft) => {
      const target = draft.reminders.find((x) => x.id === r.id);
      if (target) {
        target.done = !target.done;
        updated = { ...target };
      }
    });
    if (updated) await scheduleReminderAlarm(updated);
  };

  const snoozeReminder = async (r, mins = 15) => {
    let snoozed = null;
    await onUpdateState((draft) => {
      const target = draft.reminders.find((x) => x.id === r.id);
      if (target) {
        target.dueAt = Math.max(Date.now(), target.dueAt) + mins * 60 * 1000;
        target.notified = false;
        snoozed = { ...target };
      }
    });
    if (snoozed) await scheduleReminderAlarm(snoozed);
    showToast(`Snoozed ${mins} minutes`);
  };

  const deleteReminder = (r) => {
    requestDelete({
      title: `Delete "${r.title}"?`,
      message: 'This calendar event and its Chrome alarm will be permanently removed.',
      confirmLabel: 'Delete Event',
      onConfirm: async () => {
        await clearReminderAlarm(r.id);
        await onUpdateState((draft) => {
          draft.reminders = draft.reminders.filter((x) => x.id !== r.id);
        });
        setSelectedEvent(null);
      }
    });
  };

  const navigateRange = (dir) => {
    setAnchorDate((prev) => {
      if (viewMode === 'week') {
        return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + dir * 7);
      }
      return new Date(prev.getFullYear(), prev.getMonth() + dir, 1);
    });
  };

  const monthDates = useMemo(() => buildMonthGridDates(anchorDate), [anchorDate]);
  const weekDates = useMemo(() => buildWeekDates(anchorDate), [anchorDate]);
  const todayKey = toDayKey(new Date());

  const rangeTitle = useMemo(() => {
    if (viewMode === 'week') {
      const first = weekDates[0];
      const last = weekDates[6];
      const fmt = (d) => `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
      return `${fmt(first)} – ${fmt(last)}, ${last.getFullYear()}`;
    }
    return `${MONTH_NAMES[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;
  }, [viewMode, anchorDate, weekDates]);

  const now = new Date();
  const nowMinutesPct = ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR_HEIGHT;

  if (!fullPage) {
    return (
      <article aria-label="Calendar" className={remCardCompact}>
        <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
          <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
            <CalendarIcon />
            <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Calendar</Text>
            <Badge variant="neutral" fillStyle="subtle">
              {activeCount} active
            </Badge>
          </div>
          <Button variant="accent" size="S" onPress={() => openCreateForSlot(new Date(), new Date().getHours() + 1)}>
            <Add />
            <Text>Event</Text>
          </Button>
        </div>

        <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, flexGrow: 1, minHeight: 0, overflowY: 'auto' })}>
          {reminders.length === 0 ? (
            <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}>
              <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                No events scheduled yet.
              </Text>
            </div>
          ) : (
            reminders.slice(0, 8).map((r) => {
              const isOverdue = !r.done && r.dueAt <= Date.now();
              return (
                <div key={r.id} className={r.done ? reminderRowDone : isOverdue ? reminderRowOverdue : reminderRowBase}>
                  <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                    <Text styles={reminderTitleNormal}>{r.title}</Text>
                    <Text styles={isOverdue ? reminderSubOverdue : reminderSubNormal}>{formatDue(r.dueAt)}</Text>
                  </div>
                  <ActionButton isQuiet size="S" aria-label={`Mark ${r.title} done`} onPress={() => toggleDoneReminder(r)}>
                    {r.done ? <Refresh /> : <Checkmark />}
                  </ActionButton>
                </div>
              );
            })
          )}
        </div>
        {confirmDialog}
      </article>
    );
  }

  return (
    <article aria-label="Calendar" className={remCardFull}>
      {/* Sticky Minimal Header */}
      <div className="wt-section-sticky-header">
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <CalendarIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Calendar</Text>
          <Badge variant="neutral" fillStyle="subtle" size="S">
            {activeCount} active
          </Badge>

          <ActionButton size="S" onPress={() => setAnchorDate(new Date())}>
            Today
          </ActionButton>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            <ActionButton isQuiet size="S" aria-label="Previous period" onPress={() => navigateRange(-1)}>
              <ChevronLeft />
            </ActionButton>
            <ActionButton isQuiet size="S" aria-label="Next period" onPress={() => navigateRange(1)}>
              <ChevronRight />
            </ActionButton>
          </div>
          <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>{rangeTitle}</Text>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' })}>
          <SegmentedControl
            aria-label="Calendar view mode"
            size="S"
            selectedKey={viewMode}
            onSelectionChange={(k) => {
              setViewMode(String(k));
              setSelectMode(false);
              setSelectedIds([]);
            }}
          >
            <SegmentedControlItem id="month">Month</SegmentedControlItem>
            <SegmentedControlItem id="week">Week</SegmentedControlItem>
            <SegmentedControlItem id="list">List</SegmentedControlItem>
          </SegmentedControl>

          <ActionButton
            size="S"
            aria-label="Send test notification alert"
            onPress={async () => {
              const permOk = await ensureNotificationPermission();
              if (!permOk) {
                showToast('Allow Chrome Notifications in Settings -> Permissions.', 'negative');
                return;
              }
              const res = await fireForegroundReminderAlert({}, { isTest: true });
              showToast(
                res.ok ? 'Test notification sent!' : res.reason,
                res.ok ? 'positive' : 'negative'
              );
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
            <Text>.ics</Text>
          </ActionButton>

          {viewMode === 'list' && (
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
          )}

          <Button
            variant="accent"
            size="S"
            onPress={() => openCreateForSlot(new Date(), Math.min(22, new Date().getHours() + 1))}
          >
            <Add />
            <Text>New Event</Text>
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' })}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontSize: 12 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: 'var(--wt-cal-pill-bar, #3b63fb)' }} />
            Reminders
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: '#06b6d4' }} />
            Meetings
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: '#10b981' }} />
            Google Calendar ({importedEvents.length})
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: '#f59e0b' }} />
            Recurring Tasks
          </span>
        </div>
        <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
          Click any date to view its events, or click a week hour slot to schedule
        </Text>
      </div>

      {/* 1. Google Calendar Month Grid View */}
      {viewMode === 'month' && (
        <div className="wt-gcal-shell" aria-label="Monthly calendar grid">
          <div className="wt-gcal-weekdays">
            {WEEKDAY_NAMES.map((wd) => (
              <div key={wd} className="wt-gcal-weekday">
                {wd}
              </div>
            ))}
          </div>
          <div className="wt-gcal-grid">
            {monthDates.map((d) => {
              const key = toDayKey(d);
              const isOutside = d.getMonth() !== anchorDate.getMonth();
              const isToday = key === todayKey;
              const dayEvents = eventsByDay[key] || [];
              const visible = dayEvents.slice(0, 3);
              const overflowCount = dayEvents.length - visible.length;

              return (
                <div
                  key={key}
                  className={`wt-gcal-cell ${isOutside ? 'is-outside' : ''}`}
                  onClick={() => setSelectedDayDate(d)}
                >
                  <div className="wt-gcal-cell-head">
                    <span className={`wt-gcal-day-num ${isToday ? 'is-today' : ''}`}>
                      {d.getDate() === 1 && !isToday
                        ? `${MONTH_NAMES[d.getMonth()].slice(0, 3)} 1`
                        : d.getDate()}
                    </span>
                  </div>

                  {visible.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      className={`wt-gcal-pill is-${ev.kind} ${ev.done ? 'is-done' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent(ev);
                      }}
                    >
                      <span style={{ fontWeight: 700, flexShrink: 0, fontSize: 10.5 }}>
                        {formatShortTime(ev.ts)}
                      </span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ev.title}
                      </span>
                    </button>
                  ))}

                  {overflowCount > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDayDate(d);
                      }}
                      style={{
                        appearance: 'none',
                        border: 'none',
                        background: 'transparent',
                        color: 'inherit',
                        fontSize: 11,
                        fontWeight: 700,
                        textAlign: 'left',
                        cursor: 'pointer',
                        padding: '2px 4px',
                        opacity: 0.78
                      }}
                    >
                      +{overflowCount} more
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Google Calendar Week Hourly Time-Grid View */}
      {viewMode === 'week' && (
        <div className="wt-gcal-shell" aria-label="Weekly calendar grid">
          <div ref={weekScrollRef} className="wt-gcal-week-scroll">
            <div className="wt-gcal-week-head">
              <div style={{ padding: '10px 6px', fontSize: 10.5, opacity: 0.65, textAlign: 'right' }}>
                Local
              </div>
              {weekDates.map((d) => {
                const key = toDayKey(d);
                const isToday = key === todayKey;
                return (
                  <div
                    key={key}
                    className="wt-gcal-week-day"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedDayDate(d)}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, opacity: isToday ? 1 : 0.68 }}>
                      {WEEKDAY_NAMES[d.getDay()]}
                    </span>
                    <span className={`wt-gcal-day-num ${isToday ? 'is-today' : ''}`}>
                      {d.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="wt-gcal-week-body">
              {/* Time Gutter */}
              <div>
                {HOURS.map((hr) => (
                  <div key={hr} className="wt-gcal-gutter-hour">
                    {hr > 0 ? formatHourLabel(hr) : ''}
                  </div>
                ))}
              </div>

              {/* 7 Day Columns */}
              {weekDates.map((d) => {
                const key = toDayKey(d);
                const isToday = key === todayKey;
                const dayEvents = eventsByDay[key] || [];
                return (
                  <div key={key} className="wt-gcal-week-col">
                    {HOURS.map((hr) => (
                      <div
                        key={hr}
                        className="wt-gcal-hour-slot"
                        onClick={() => openCreateForSlot(d, hr)}
                      />
                    ))}

                    {isToday && (
                      <div className="wt-gcal-now-line" style={{ top: nowMinutesPct }} />
                    )}

                    {dayEvents.map((ev, idx) => {
                      const dt = new Date(ev.ts);
                      const topPx = (dt.getHours() + dt.getMinutes() / 60) * HOUR_HEIGHT;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          className={`wt-gcal-pill is-${ev.kind} ${ev.done ? 'is-done' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent(ev);
                          }}
                          style={{
                            position: 'absolute',
                            top: Math.max(2, topPx),
                            left: 3 + (idx % 2) * 4,
                            right: 3,
                            minHeight: 32,
                            zIndex: 3,
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            gap: 1,
                            boxShadow: '0 2px 6px rgba(0,0,0,0.22)'
                          }}
                        >
                          <span style={{ fontWeight: 700, fontSize: 10 }}>
                            {formatShortTime(ev.ts)}
                          </span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                            {ev.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. List / Agenda View (with bulk select & exports) */}
      {viewMode === 'list' && (
        <>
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
                  'calendar-events-export.csv',
                  [
                    { header: 'Title', accessor: 'title' },
                    { header: 'Type', accessor: 'kind' },
                    { header: 'Due', accessor: (r) => new Date(r.dueAt).toISOString() },
                    { header: 'Done', accessor: (r) => (r.done ? 'Yes' : 'No') }
                  ],
                  selectedRems
                );
                showToast(`Exported ${selectedRems.length} events as CSV!`, 'positive');
              }}
              onExportJson={() => {
                exportItemsJson('calendar-events-export.json', selectedRems);
                showToast(`Exported ${selectedRems.length} events as JSON!`, 'positive');
              }}
              onDeleteSelected={async () => {
                for (const id of selectedIds) await clearReminderAlarm(id);
                await onUpdateState((draft) => {
                  draft.reminders = draft.reminders.filter((r) => !selectedIds.includes(r.id));
                });
                showToast(`Deleted ${selectedIds.length} events.`);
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
                    showToast(`Marked ${selectedIds.length} events done!`, 'positive');
                    setSelectedIds([]);
                  }}
                >
                  <Text>Mark Done</Text>
                </ActionButton>
              }
            />
          )}

          <div className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
            {reminders.length === 0 ? (
              <div className={`wt-subcard ${style({ padding: 24, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 })}`}>
                <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                  No events or reminders scheduled yet.
                </Text>
                <Button variant="accent" size="M" onPress={() => openCreateForSlot(new Date(), 9)}>
                  <Add />
                  <Text>New Event</Text>
                </Button>
              </div>
            ) : (
              reminders.map((r) => {
                const isOverdue = !r.done && r.dueAt <= Date.now();
                const rowClass = r.done ? reminderRowDone : isOverdue ? reminderRowOverdue : reminderRowBase;
                return (
                  <div key={r.id} className={`wt-subcard ${rowClass}`}>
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
                          onPress={() => snoozeReminder(r, 15)}
                        >
                          <Clock />
                        </ActionButton>
                      )}
                      <ActionButton
                        isQuiet
                        size="S"
                        aria-label={r.done ? `Reopen ${r.title}` : `Mark ${r.title} done`}
                        onPress={() => toggleDoneReminder(r)}
                      >
                        {r.done ? <Refresh /> : <Checkmark />}
                      </ActionButton>
                      <ActionButton
                        isQuiet
                        size="S"
                        aria-label={`Delete ${r.title}`}
                        onPress={() => deleteReminder(r)}
                      >
                        <Delete />
                      </ActionButton>
                    </div>
                  </div>
                );
              })
            )}

            {importedEvents.length > 0 && (
              <div className={style({ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 8 })}>
                <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                  Synced Google Calendar Events ({importedEvents.length})
                </Text>
                {importedEvents.slice(0, 15).map((ev) => (
                  <div key={ev.id} className={`wt-subcard ${reminderRowBase}`}>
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
        </>
      )}

      {/* New Calendar Event / Reminder Dialog */}
      <DialogContainer onDismiss={() => setCreateOpen(false)}>
        {createOpen && (
          <Dialog size="S" isDismissible>
            <Heading>New Calendar Event</Heading>
            <Content>
              <form
                id="calendar-create-form"
                onSubmit={handleAdd}
                className={style({ display: 'flex', flexDirection: 'column', gap: 12 })}
              >
                <SegmentedControl
                  aria-label="Event type"
                  size="S"
                  selectedKey={kind}
                  onSelectionChange={(k) => setKind(String(k))}
                >
                  <SegmentedControlItem id="reminder">Reminder</SegmentedControlItem>
                  <SegmentedControlItem id="meeting">Meeting</SegmentedControlItem>
                </SegmentedControl>

                <TextField
                  label="Event Title"
                  placeholder={kind === 'meeting' ? 'Client call, sprint review...' : 'Remind me to...'}
                  value={title}
                  onChange={setTitle}
                  isRequired
                  autoFocus
                />

                <DatePicker
                  label="Date & Time"
                  granularity="minute"
                  value={dueDate}
                  onChange={setDueDate}
                />

                {kind === 'meeting' && (
                  <TextField
                    label="Meeting Link or Location (Optional)"
                    placeholder="https://meet.google.com/... or Zoom"
                    value={meetingLink}
                    onChange={setMeetingLink}
                  />
                )}
              </form>
            </Content>
            <Footer>
              <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
                <Button variant="secondary" onPress={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" form="calendar-create-form" variant="accent">
                  <Add />
                  <Text>Save Event</Text>
                </Button>
              </div>
            </Footer>
          </Dialog>
        )}
      </DialogContainer>

      {/* Day Events List Dialog (opens when clicking any date) */}
      <DialogContainer onDismiss={() => setSelectedDayDate(null)}>
        {selectedDayDate && (() => {
          const dayKey = toDayKey(selectedDayDate);
          const dayEvents = eventsByDay[dayKey] || [];
          return (
            <Dialog size="S" isDismissible>
              <Heading>
                {selectedDayDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
              </Heading>
              <Content>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <Badge variant="neutral" fillStyle="subtle" size="S">
                      {dayEvents.length} {dayEvents.length === 1 ? 'event' : 'events'}
                    </Badge>
                    <Text styles={reminderSubNormal}>Click an event for actions</Text>
                  </div>

                  {dayEvents.length === 0 ? (
                    <div className={`wt-subcard ${style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', textAlign: 'center' })}`}>
                      <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                        No events or reminders scheduled for this day.
                      </Text>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 340, overflowY: 'auto' }}>
                      {dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          className={`wt-gcal-pill is-${ev.kind} ${ev.done ? 'is-done' : ''}`}
                          style={{ padding: '8px 10px', fontSize: 13, justifyContent: 'space-between', gap: 8 }}
                          onClick={() => {
                            setSelectedDayDate(null);
                            setSelectedEvent(ev);
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                            <span style={{ fontWeight: 700, flexShrink: 0 }}>{formatShortTime(ev.ts)}</span>
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ev.title}</span>
                          </span>
                          <span style={{ fontSize: 11, opacity: 0.78, flexShrink: 0 }}>
                            {ev.kind === 'gcal' ? 'GCal' : ev.kind === 'meeting' ? 'Meeting' : ev.kind === 'task' ? 'Task' : 'Reminder'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </Content>
              <Footer>
                <div className={style({ display: 'flex', justifyContent: 'end', gap: 8, width: 'full' })}>
                  <Button
                    variant="accent"
                    size="S"
                    onPress={() => {
                      const targetDay = selectedDayDate;
                      setSelectedDayDate(null);
                      openCreateForSlot(targetDay, 9);
                    }}
                  >
                    <Add />
                    <Text>Add Event</Text>
                  </Button>
                  <Button variant="secondary" size="S" onPress={() => setSelectedDayDate(null)}>
                    Close
                  </Button>
                </div>
              </Footer>
            </Dialog>
          );
        })()}
      </DialogContainer>

      {/* Event Detail & Quick Actions Dialog */}
      <DialogContainer onDismiss={() => setSelectedEvent(null)}>
        {selectedEvent && (
          <Dialog size="S" isDismissible>
            <Heading>{selectedEvent.title}</Heading>
            <Content>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Badge
                    variant={
                      selectedEvent.kind === 'gcal'
                        ? 'positive'
                        : selectedEvent.kind === 'meeting'
                        ? 'informative'
                        : selectedEvent.kind === 'task'
                        ? 'notice'
                        : 'accent'
                    }
                    fillStyle="subtle"
                    size="S"
                  >
                    {selectedEvent.kind === 'gcal'
                      ? 'Google Calendar'
                      : selectedEvent.kind === 'meeting'
                      ? 'Meeting'
                      : selectedEvent.kind === 'task'
                      ? 'Recurring Task'
                      : 'Reminder'}
                  </Badge>
                  <Text styles={reminderSubNormal}>{formatDue(selectedEvent.ts)}</Text>
                </div>

                {(selectedEvent.meetingLink || selectedEvent.location) && (
                  <Text styles={style({ font: 'body-sm' })}>
                    {selectedEvent.meetingLink || selectedEvent.location}
                  </Text>
                )}

                {selectedEvent.source === 'reminder' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {selectedEvent.meetingLink && /^https?:\/\//i.test(selectedEvent.meetingLink) && (
                      <ActionButton
                        size="S"
                        onPress={() => window.open(selectedEvent.meetingLink, '_blank', 'noopener')}
                      >
                        <OpenIn />
                        <Text>Join Link</Text>
                      </ActionButton>
                    )}
                    <ActionButton
                      size="S"
                      onPress={() => {
                        const r = selectedEvent.raw;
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
                      <Text>Google Calendar</Text>
                    </ActionButton>
                    {!selectedEvent.done && (
                      <ActionButton
                        size="S"
                        onPress={async () => {
                          await snoozeReminder(selectedEvent.raw, 15);
                          setSelectedEvent(null);
                        }}
                      >
                        <Clock />
                        <Text>Snooze 15m</Text>
                      </ActionButton>
                    )}
                    <ActionButton
                      size="S"
                      onPress={async () => {
                        await toggleDoneReminder(selectedEvent.raw);
                        setSelectedEvent(null);
                      }}
                    >
                      {selectedEvent.done ? <Refresh /> : <Checkmark />}
                      <Text>{selectedEvent.done ? 'Reopen' : 'Mark Done'}</Text>
                    </ActionButton>
                  </div>
                )}
              </div>
            </Content>
            <Footer>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%' }}>
                {selectedEvent.source === 'reminder' ? (
                  <Button variant="negative" size="S" onPress={() => deleteReminder(selectedEvent.raw)}>
                    <Delete />
                    <Text>Delete</Text>
                  </Button>
                ) : (
                  <span />
                )}
                <Button variant="secondary" size="S" onPress={() => setSelectedEvent(null)}>
                  Done
                </Button>
              </div>
            </Footer>
          </Dialog>
        )}
      </DialogContainer>

      {confirmDialog}
    </article>
  );
}
