import React, { useMemo, useState } from 'react';
import { getLocalTimeZone, isSameDay, parseDate, today } from '@internationalized/date';
import { ActionButton, Badge, Calendar, Text } from '@react-spectrum/s2';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import CalendarIcon from '@react-spectrum/s2/icons/Calendar';

export function CalendarWidget({ state }) {
  const tz = getLocalTimeZone();
  const todayDate = today(tz);
  const [selectedDate, setSelectedDate] = useState(todayDate);

  const dueCountOnSelected = useMemo(() => {
    const reminders = state.reminders || [];
    return reminders.filter((r) => {
      if (!r.dueAt) return false;
      try {
        const d = new Date(r.dueAt);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return isSameDay(parseDate(iso), selectedDate);
      } catch {
        return false;
      }
    }).length;
  }, [state.reminders, selectedDate]);

  const isTodaySelected = isSameDay(selectedDate, todayDate);

  return (
    <article
      aria-label="Calendar"
      className={style({
        gridColumnEnd: { default: 'span 12', lg: 'span 3' },
        backgroundColor: 'layer-2',
        borderRadius: 'xl',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: 'gray-200',
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 8
      })}
    >
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <div className={style({ display: 'flex', alignItems: 'center', gap: 8 })}>
          <CalendarIcon />
          <Text styles={style({ font: 'title', fontWeight: 'bold' })}>Calendar</Text>
        </div>

        <div className={style({ display: 'flex', alignItems: 'center', gap: 4 })}>
          {dueCountOnSelected > 0 && (
            <Badge variant="notice" fillStyle="subtle" size="S">
              {dueCountOnSelected} due
            </Badge>
          )}
          {!isTodaySelected && (
            <ActionButton size="S" onPress={() => setSelectedDate(todayDate)}>
              Today
            </ActionButton>
          )}
        </div>
      </div>

      <div className={style({ display: 'flex', justifyContent: 'center', alignItems: 'center', overflowX: 'auto' })}>
        <Calendar aria-label="Monthly calendar" value={selectedDate} onChange={setSelectedDate} />
      </div>
    </article>
  );
}
