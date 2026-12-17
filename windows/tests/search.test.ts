import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AgendaSearch,
  CivilDay,
  createAgendaItem,
  type OccasionCategory,
} from '../core/src/index.ts';

test('AgendaSearch filters events, tasks, and observances and sorts upcoming occurrences first', () => {
  const today = new CivilDay(2026, 3, 21); // Nowruz (1405-01-01)
  const range = AgendaSearch.dateRange(today);
  assert.equal(range.start.iso, today.adding(-365).iso);
  assert.equal(range.end.iso, today.adding(365).iso);

  const observances = AgendaSearch.observances(
    range,
    new Set<OccasionCategory>(['cultural', 'religious']),
    new Set(['US']),
  );
  assert.ok(observances.some((o) => o.day.iso === today.iso && o.alternateTitle?.includes('نوروز')));

  const pastTask = createAgendaItem({
    kind: 'task',
    title: 'Design sync prep',
    date: today.adding(-2),
  });
  const futureEvent = createAgendaItem({
    kind: 'event',
    title: 'Design sync review',
    date: today.adding(5),
  });
  const recurringStandup = createAgendaItem({
    kind: 'event',
    title: 'Daily Standup Sync',
    date: today.adding(-10),
    rule: { unit: 'daily', missing: 'settings', persian: true, zoneID: 'UTC' },
  });

  const allSync = AgendaSearch.results({
    query: 'sync',
    categories: new Set(['event', 'task', 'observance']),
    today,
    timeZone: 'UTC',
    local: [pastTask, futureEvent, recurringStandup],
    observances,
  });

  // Recurring series resolves to the earliest upcoming occurrence (>= today)
  const standupResult = allSync.find((r) => r.id === `item:${recurringStandup.id}`);
  assert.ok(standupResult);
  assert.equal(standupResult.day.iso, today.iso);

  // Upcoming items come before past items
  assert.equal(allSync[0]!.id, `item:${recurringStandup.id}`);
  assert.equal(allSync[1]!.id, `item:${futureEvent.id}`);
  assert.equal(allSync[2]!.id, `item:${pastTask.id}`);

  // Category filter limits results strictly to requested categories
  const tasksOnly = AgendaSearch.results({
    query: 'sync',
    categories: new Set(['task']),
    today,
    timeZone: 'UTC',
    local: [pastTask, futureEvent, recurringStandup],
    observances,
  });
  assert.deepEqual(
    tasksOnly.map((r) => r.id),
    [`item:${pastTask.id}`],
  );
});
