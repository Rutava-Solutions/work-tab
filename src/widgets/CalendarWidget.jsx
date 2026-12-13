import React, { useMemo, useState } from 'react';
import { getLocalTimeZone, isSameDay, parseDate, today } from '@internationalized/date';
import {
  ActionButton,
  Badge,
  Button,
  Calendar,
  Content,
  Dialog,
  DialogContainer,
  Divider,
  FileTrigger,
  Footer,
  Heading,
  Text,
  TextField
} from '../ui/kit.jsx';
import { style } from '@react-spectrum/s2/style' with { type: 'macro' };
import {
  Calendar as CalendarIcon,
  Download,
  Refresh,
  Upload
} from '../ui/icons.jsx';
import { exportScheduleToIcs, parseIcsEvents } from '../utils/calendarSync.js';

export function CalendarWidget({ state, onUpdateState, showToast }) {
  const tz = getLocalTimeZone();
  const todayDate = today(tz);
  const [selectedDate, setSelectedDate] = useState(todayDate);
  const [syncOpen, setSyncOpen] = useState(false);
  const [icalUrl, setIcalUrl] = useState(state.calendarSync?.gcalIcalUrl || '');
  const [syncing, setSyncing] = useState(false);

  const importedEvents = state.calendarSync?.importedEvents || [];

  const dueCountOnSelected = useMemo(() => {
    const reminders = state.reminders || [];
    const allItems = [
      ...reminders.filter((r) => !r.done).map((r) => r.dueAt),
      ...importedEvents.map((e) => e.startTs)
    ];
    return allItems.filter((ts) => {
      if (!ts) return false;
      try {
        const d = new Date(ts);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        return isSameDay(parseDate(iso), selectedDate);
      } catch {
        return false;
      }
    }).length;
  }, [state.reminders, importedEvents, selectedDate]);

  const isTodaySelected = isSameDay(selectedDate, todayDate);

  const handleFetchIcalUrl = async () => {
    const url = icalUrl.trim();
    if (!url) return showToast?.('Paste your Google Calendar iCal (.ics) URL first.', 'negative');
    setSyncing(true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();
      const events = parseIcsEvents(text);
      await onUpdateState?.((draft) => {
        draft.calendarSync = {
          gcalIcalUrl: url,
          lastSyncedAt: Date.now(),
          importedEvents: events.slice(0, 60)
        };
      });
      showToast?.(`Synced ${events.length} Google Calendar events!`, 'positive');
    } catch {
      showToast?.('Could not fetch URL directly (CORS or invalid feed). Try uploading the exported .ics file below.', 'negative');
    } finally {
      setSyncing(false);
    }
  };

  const handleUploadIcs = async (files) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const events = parseIcsEvents(text);
      await onUpdateState?.((draft) => {
        draft.calendarSync = {
          ...(draft.calendarSync || {}),
          lastSyncedAt: Date.now(),
          importedEvents: events.slice(0, 60)
        };
      });
      showToast?.(`Imported ${events.length} Google Calendar events!`, 'positive');
    } catch {
      showToast?.('Could not parse .ics file.', 'negative');
    }
  };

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
      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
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
          <ActionButton size="S" aria-label="Google Calendar sync" onPress={() => setSyncOpen(true)}>
            <Refresh />
            <Text>GCal</Text>
          </ActionButton>
        </div>
      </div>

      <div
        className={`wt-dashboard-calendar-wrap ${style({
          width: 'full',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'stretch',
          minWidth: 0
        })}`}
      >
        <Calendar aria-label="Monthly calendar" value={selectedDate} onChange={setSelectedDate} fullWidth />
      </div>

      <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 })}>
        <Text styles={style({ font: 'body-xs', color: 'neutral-subdued', fontWeight: 'medium' })}>
          {selectedDate.toDate(tz).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
        </Text>
        <Text styles={style({ font: 'detail', color: 'neutral-subdued' })}>
          {importedEvents.length > 0 ? `${importedEvents.length} synced` : isTodaySelected ? 'Today' : 'Selected'}
        </Text>
      </div>

      <DialogContainer onDismiss={() => setSyncOpen(false)}>
        {syncOpen && (
          <Dialog size="M" isDismissible>
            <Heading>Google Calendar Integration</Heading>
            <Content>
              <div className={style({ display: 'flex', flexDirection: 'column', gap: 16 })}>
                <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 8 })}>
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                    1. Push Work Tab Tasks, Meetings &amp; Reminders to Google Calendar
                  </Text>
                  <Text styles={style({ font: 'body-sm', color: 'neutral-subdued' })}>
                    Download a Google-Calendar-ready .ics schedule file or click the Calendar icon on any Reminder/Meeting to add it straight to Google Calendar.
                  </Text>
                  <div className={style({ display: 'flex', gap: 8, flexWrap: 'wrap' })}>
                    <Button
                      variant="accent"
                      size="S"
                      onPress={() => {
                        exportScheduleToIcs({
                          reminders: state.reminders || [],
                          todos: state.todos || []
                        });
                        showToast?.('Exported work-tab-google-calendar.ics!', 'positive');
                      }}
                    >
                      <Download />
                      <Text>Export Schedule (.ics)</Text>
                    </Button>
                    <Button
                      variant="secondary"
                      size="S"
                      onPress={() => window.open('https://calendar.google.com/calendar/u/0/r/settings/export', '_blank', 'noopener')}
                    >
                      Open Google Calendar Import
                    </Button>
                  </div>
                </div>

                <Divider size="S" />

                <div className={style({ padding: 16, borderRadius: 'lg', backgroundColor: 'layer-1', display: 'flex', flexDirection: 'column', gap: 12 })}>
                  <Text styles={style({ font: 'title-sm', fontWeight: 'bold' })}>
                    2. Sync Events From Google Calendar (.ics URL or File)
                  </Text>
                  <div className={style({ display: 'flex', gap: 8, alignItems: 'end', flexWrap: 'wrap' })}>
                    <TextField
                      label="Secret Address in iCal format (.ics URL)"
                      placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
                      value={icalUrl}
                      onChange={setIcalUrl}
                      styles={style({ flexGrow: 1 })}
                    />
                    <Button variant="secondary" size="S" isDisabled={syncing} onPress={handleFetchIcalUrl}>
                      <Refresh />
                      <Text>{syncing ? 'Syncing...' : 'Sync Feed'}</Text>
                    </Button>
                  </div>

                  <div className={style({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' })}>
                    <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                      Or import an exported Google Calendar .ics archive offline:
                    </Text>
                    <FileTrigger acceptedFileTypes={['.ics', 'text/calendar']} onSelect={handleUploadIcs}>
                      <Button variant="secondary" fillStyle="outline" size="S">
                        <Upload />
                        <Text>Import .ics File</Text>
                      </Button>
                    </FileTrigger>
                  </div>

                  {importedEvents.length > 0 && (
                    <div className={style({ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: '[160px]', overflowY: 'auto' })}>
                      {importedEvents.slice(0, 6).map((ev) => (
                        <div key={ev.id} className={style({ padding: 8, borderRadius: 'default', backgroundColor: 'layer-2', display: 'flex', justifyContent: 'space-between', gap: 8 })}>
                          <Text styles={style({ font: 'body-xs', fontWeight: 'medium', truncate: true })}>{ev.title}</Text>
                          <Text styles={style({ font: 'body-xs', color: 'neutral-subdued' })}>
                            {new Date(ev.startTs).toLocaleDateString()}
                          </Text>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Content>
            <Footer>
              <Button variant="secondary" onPress={() => setSyncOpen(false)}>
                Done
              </Button>
            </Footer>
          </Dialog>
        )}
      </DialogContainer>
    </article>
  );
}
