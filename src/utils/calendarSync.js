import { downloadFile } from './export.js';

function toGCalUtc(ts) {
  const d = new Date(ts);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Build a 1-click Google Calendar event composer link.
 */
export function buildGoogleCalendarUrl({ title, startTs, endTs, details = '', location = '' }) {
  const start = Number(startTs) || Date.now() + 3600000;
  const end = Number(endTs) || start + 1800000;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title || 'Work Tab Event',
    dates: `${toGCalUtc(start)}/${toGCalUtc(end)}`
  });
  if (details) params.set('details', details);
  if (location) params.set('location', location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Export all active reminders, meetings, and active tasks as a Google-Calendar-compatible .ics file.
 */
export function exportScheduleToIcs({ reminders = [], todos = [], meetings = [] }) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rutava Solutions//Work Tab//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH'
  ];

  const nowStamp = toGCalUtc(Date.now());

  for (const r of reminders) {
    if (r.done || !r.dueAt) continue;
    const endAt = r.dueAt + 1800000;
    lines.push(
      'BEGIN:VEVENT',
      `UID:wt-rem-${r.id}@rutava.solutions`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toGCalUtc(r.dueAt)}`,
      `DTEND:${toGCalUtc(endAt)}`,
      `SUMMARY:${escapeIcsText(r.kind === 'meeting' ? `[Meeting] ${r.title}` : r.title)}`,
      ...(r.meetingLink ? [`LOCATION:${escapeIcsText(r.meetingLink)}`] : []),
      ...(r.note ? [`DESCRIPTION:${escapeIcsText(r.note)}`] : []),
      'END:VEVENT'
    );
  }

  for (const m of meetings) {
    if (!m.startTs) continue;
    lines.push(
      'BEGIN:VEVENT',
      `UID:wt-mtg-${m.id}@rutava.solutions`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${toGCalUtc(m.startTs)}`,
      `DTEND:${toGCalUtc(m.endTs || m.startTs + 1800000)}`,
      `SUMMARY:${escapeIcsText(m.title)}`,
      ...(m.location ? [`LOCATION:${escapeIcsText(m.location)}`] : []),
      'END:VEVENT'
    );
  }

  const today = new Date();
  today.setHours(9, 0, 0, 0);
  const baseTaskMs = today.getTime();
  todos
    .filter((t) => !t.done)
    .slice(0, 20)
    .forEach((t, idx) => {
      const start = (t.createdAt && t.scheduledFor ? new Date(`${t.scheduledFor}T09:00:00`).getTime() : baseTaskMs + idx * 1800000);
      lines.push(
        'BEGIN:VEVENT',
        `UID:wt-todo-${t.id}@rutava.solutions`,
        `DTSTAMP:${nowStamp}`,
        `DTSTART:${toGCalUtc(start)}`,
        `DTEND:${toGCalUtc(start + 1800000)}`,
        `SUMMARY:${escapeIcsText(`[Task · ${(t.priority || 'med').toUpperCase()}] ${t.text}`)}`,
        'END:VEVENT'
      );
    });

  lines.push('END:VCALENDAR');
  downloadFile('work-tab-google-calendar.ics', lines.join('\r\n'), 'text/calendar;charset=utf-8');
}

function parseIcsDate(raw) {
  if (!raw) return null;
  const cleaned = raw.trim();
  // Format YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
  const m = cleaned.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
  if (!m) return null;
  const [, yr, mo, dy, hr = '09', mn = '00', sc = '00', z] = m;
  if (z) {
    return Date.UTC(Number(yr), Number(mo) - 1, Number(dy), Number(hr), Number(mn), Number(sc));
  }
  return new Date(Number(yr), Number(mo) - 1, Number(dy), Number(hr), Number(mn), Number(sc)).getTime();
}

/**
 * Lightweight RFC 5545 VEVENT parser for importing Google Calendar .ics exports or feeds.
 */
export function parseIcsEvents(icsText) {
  const unfolded = String(icsText || '').replace(/\r?\n[ \t]/g, '');
  const rawLines = unfolded.split(/\r?\n/);
  const events = [];
  let cur = null;

  for (const line of rawLines) {
    if (line === 'BEGIN:VEVENT') {
      cur = { id: '', title: '', startTs: null, endTs: null, location: '', description: '' };
      continue;
    }
    if (line === 'END:VEVENT') {
      if (cur && cur.title && cur.startTs) {
        events.push({
          ...cur,
          id: cur.id || `gcal_${cur.startTs}_${events.length}`
        });
      }
      cur = null;
      continue;
    }
    if (!cur) continue;
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const keyPart = line.slice(0, colon).split(';')[0].toUpperCase();
    const val = line.slice(colon + 1).replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';');
    if (keyPart === 'UID') cur.id = val;
    else if (keyPart === 'SUMMARY') cur.title = val;
    else if (keyPart === 'DTSTART') cur.startTs = parseIcsDate(val);
    else if (keyPart === 'DTEND') cur.endTs = parseIcsDate(val);
    else if (keyPart === 'LOCATION') cur.location = val;
    else if (keyPart === 'DESCRIPTION') cur.description = val;
  }

  return events.sort((a, b) => (a.startTs || 0) - (b.startTs || 0));
}
