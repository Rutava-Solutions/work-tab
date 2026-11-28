import React, { useState } from 'react';
import { fromAbsolute, getLocalTimeZone, toCalendarDateTime } from '@internationalized/date';
import {
  ActionButton,
  Badge,
  Button,
  DatePicker,
  Text,
  TextField
} from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import Bell from '@react-spectrum/s2/icons/Bell';
import Checkmark from '@react-spectrum/s2/icons/Checkmark';
import Clock from '@react-spectrum/s2/icons/Clock';
import Delete from '@react-spectrum/s2/icons/Delete';
import Refresh from '@react-spectrum/s2/icons/Refresh';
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

export async function scheduleReminderAlarm(reminder) {
  if (typeof chrome === 'undefined' || !chrome.alarms) return;
  try {
    const when = Number(reminder.dueAt);
    if (!reminder.done && when > Date.now()) {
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
  const [dueDate, setDueDate] = useState(defaultDueValue);

  const reminders = [...(state.reminders || [])].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return a.dueAt - b.dueAt;
  });
  const activeCount = reminders.filter((r) => !r.done).length;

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
      dueAt,
      done: false,
      notified: false,
      createdAt: Date.now()
    };
    await scheduleReminderAlarm(reminder);
    await onUpdateState((draft) => {
      draft.reminders.push(reminder);
    });
    setTitle('');
    setDueDate(defaultDueValue());
    showToast('Reminder scheduled!', 'positive');
  };

  return (
    <article aria-label="Reminders" className={fullPage ? remCardFull : remCardCompact}>
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <Bell />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Reminders</Text>
        </div>
        <Badge variant="neutral" fillStyle="subtle">
          {activeCount} active
        </Badge>
      </div>

      <form onSubmit={handleAdd} className={style({ display: 'flex', flexDirection: 'column', gap: 8 })}>
        <TextField
          aria-label="Reminder title"
          placeholder="Remind me to..."
          value={title}
          onChange={setTitle}
        />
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
                  {isOverdue ? <Bell /> : <Clock />}
                  <div className={style({ display: 'flex', flexDirection: 'column', minWidth: 0 })}>
                    <Text styles={reminderTitleNormal}>{r.title}</Text>
                    <Text styles={isOverdue ? reminderSubOverdue : reminderSubNormal}>
                      {isOverdue ? 'Due now · ' : ''}
                      {formatDue(r.dueAt)}
                    </Text>
                  </div>
                </div>
                <div className={style({ display: 'flex', gap: 2, alignItems: 'center' })}>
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
                    onPress={async () => {
                      await clearReminderAlarm(r.id);
                      await onUpdateState((draft) => {
                        draft.reminders = draft.reminders.filter((x) => x.id !== r.id);
                      });
                    }}
                  >
                    <Delete />
                  </ActionButton>
                </div>
              </div>
            );
          })
        )}
      </div>
    </article>
  );
}
