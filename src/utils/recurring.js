import { todayIsoDate } from './billing.js';
import { makeId } from './storage.js';

export const RECURRING_FREQUENCIES = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' }
];

export function addFrequencyToIso(isoDate, frequency) {
  const [y, m, d] = String(isoDate || todayIsoDate(0))
    .split('-')
    .map((n) => parseInt(n, 10));
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  if (frequency === 'daily') {
    dt.setDate(dt.getDate() + 1);
  } else if (frequency === 'weekly') {
    dt.setDate(dt.getDate() + 7);
  } else if (frequency === 'monthly') {
    const targetDay = dt.getDate();
    dt.setDate(1);
    dt.setMonth(dt.getMonth() + 1);
    const maxDay = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
    dt.setDate(Math.min(targetDay, maxDay));
  }
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/**
 * Materialize any active recurring task schedules whose nextDueDate <= todayIso.
 * Mutates `draft.todos` and `draft.recurringTasks` safely without duplicating instances.
 */
export function materializeDueRecurringTasks(draft, currentIso = todayIsoDate(0)) {
  const rules = Array.isArray(draft?.recurringTasks) ? draft.recurringTasks : [];
  if (rules.length === 0) return 0;

  draft.todos = draft.todos || [];
  let createdCount = 0;

  for (const rule of rules) {
    if (!rule.active || !rule.text) continue;
    let guard = 0;
    while (rule.nextDueDate && rule.nextDueDate <= currentIso && guard < 7) {
      draft.todos.unshift({
        id: makeId('todo'),
        text: rule.text,
        priority: rule.priority || 'med',
        done: false,
        recurringId: rule.id,
        recurringFrequency: rule.frequency,
        scheduledFor: rule.nextDueDate,
        createdAt: Date.now()
      });
      rule.lastGeneratedAt = Date.now();
      rule.nextDueDate = addFrequencyToIso(rule.nextDueDate, rule.frequency);
      createdCount += 1;
      guard += 1;
    }
    // If far behind > 7 occurrences, fast-forward cleanly past today
    while (rule.nextDueDate && rule.nextDueDate <= currentIso) {
      rule.nextDueDate = addFrequencyToIso(rule.nextDueDate, rule.frequency);
    }
  }

  return createdCount;
}
