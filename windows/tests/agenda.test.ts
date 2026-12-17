import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import agendaParity from '../core/fixtures/agenda-parity.json' with { type: 'json' };
import {
  Agenda,
  applyLocalBackup,
  CivilDay,
  createAgendaItem,
  createDefaultOptions,
  exportEventsICS,
  FastTimeInput,
  formatMenuBarDisplay,
  occasions,
  regionalHolidays,
  STANDARD_TIMEZONES,
  validateLocalBackup,
} from '../core/src/index.ts';
import { createFileAgendaPersistence } from '../core/src/storage.ts';

test('Agenda file persistence, corrupt JSON protection, and sort order match Swift', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dalcalendar-agenda-'));
  try {
    const day = CivilDay.parseISO(agendaParity.sortOrderFixture.day)!;
    const persistence = createFileAgendaPersistence(tmpDir);
    const store = new Agenda(persistence);
    const task = createAgendaItem({ title: 'خرید نان', date: day });
    store.put(task);
    store.put({ ...task, done: true });
    const event = createAgendaItem({ kind: 'event', title: 'Meeting,\nجلسه', date: day });
    store.put(event);

    const reloaded = new Agenda(persistence);
    assert.equal(reloaded.items.length, 2);
    assert.equal(reloaded.items[0]!.done, true);

    const ics = exportEventsICS(reloaded.items);
    for (const sub of agendaParity.icsEscapingCheck.expectedSubstrings) {
      assert.ok(ics.includes(sub), `ICS missing ${sub}`);
    }

    reloaded.remove(task);
    assert.equal(reloaded.items.length, 1);

    // Corrupt agenda.json blocks writes and surfaces problem
    const corruptDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dalcalendar-corrupt-'));
    try {
      fs.writeFileSync(path.join(corruptDir, 'agenda.json'), 'invalid json', 'utf8');
      const damaged = new Agenda(createFileAgendaPersistence(corruptDir));
      assert.ok(damaged.problem);
      assert.equal(damaged.commit([]), false);
    } finally {
      fs.rmSync(corruptDir, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Sort order parity
  const sortDay = CivilDay.parseISO(agendaParity.sortOrderFixture.day)!;
  const sortStore = new Agenda(null);
  for (const spec of agendaParity.sortOrderFixture.items) {
    sortStore.put(
      createAgendaItem({
        kind: spec.kind as 'task' | 'event',
        title: spec.title,
        date: CivilDay.parseISO(spec.date)!,
        done: spec.done ?? false,
        startMs:
          spec.startOffsetSecondsFromNoon !== undefined
            ? sortDay.noonMs + spec.startOffsetSecondsFromNoon * 1000
            : undefined,
      }),
    );
  }
  assert.deepEqual(
    sortStore.on(sortDay, 'UTC').map((i) => i.title),
    agendaParity.sortOrderFixture.expectedTitlesOrder,
  );
});

test('Recurrence expansion, occurrence completion, edit ranges, and overdue match Swift', () => {
  const day = new CivilDay(2026, 11, 30);
  const store = new Agenda(null);
  const daily = createAgendaItem({
    title: 'Daily task',
    date: day.adding(-1),
    rule: { unit: 'daily', missing: 'settings', persian: true, zoneID: 'UTC' },
  });
  store.put(daily);

  // Yesterday is overdue until toggled
  assert.equal(store.overdue(day, 'UTC').length, 1);

  const todayOcc = store.instances(day, 'UTC')[0]!;
  assert.equal(todayOcc.done, false);
  store.toggleDone(todayOcc);
  assert.equal(store.instances(day, 'UTC')[0]!.done, true);
  assert.equal(store.instances(day.adding(1), 'UTC')[0]!.done, false);

  // Edit single occurrence
  store.edit({ ...todayOcc, title: 'Only today' }, todayOcc, 'occurrence');
  assert.equal(store.instances(day, 'UTC')[0]!.title, 'Only today');
  assert.equal(store.instances(day.adding(1), 'UTC')[0]!.title, 'Daily task');

  // Monthly Persian day 31 skips/clamps in Mehr (30 days)
  const tir31 = CivilDay.fromCalendarParts('persian', 1405, 4, 31)!;
  const mehr30 = CivilDay.fromCalendarParts('persian', 1405, 7, 30)!;
  const monthlyLast = createAgendaItem({
    title: 'Month end',
    date: tir31,
    rule: { unit: 'monthly', missing: 'last', persian: true, zoneID: 'UTC' },
  });
  const monthlySkip = createAgendaItem({
    title: 'Month skip',
    date: tir31,
    rule: { unit: 'monthly', missing: 'skip', persian: true, zoneID: 'UTC' },
  });
  store.put(monthlyLast);
  store.put(monthlySkip);
  const mehrItems = store.instances(mehr30, 'UTC').map((i) => i.title);
  assert.ok(mehrItems.includes('Month end'));
  assert.ok(!mehrItems.includes('Month skip'));
});

test('Regional holidays, timezones, LocalBackup validation, and FastTimeInput match Swift', () => {
  for (const rc of agendaParity.regionalHolidaysChecks) {
    const day = CivilDay.parseISO(rc.day)!;
    const regions = new Set(rc.regions);
    const actual = regionalHolidays(day, regions).map((r) => r.region);
    assert.deepEqual(actual, rc.expectedRegions);
    if ('expectIranianHoliday' in rc && rc.expectIranianHoliday === false) {
      assert.equal(occasions(day).some((o) => o.holiday), false);
    }
  }

  assert.equal(STANDARD_TIMEZONES.length, 37);
  assert.equal(new Set(STANDARD_TIMEZONES.map((z) => z.id)).size, 37);

  const defaults = createDefaultOptions();
  const bv = agendaParity.backupValidationChecks;
  assert.equal(defaults.language, bv.defaultLanguage);
  assert.equal(defaults.countdownColor, bv.defaultCountdownColor);
  assert.equal(defaults.menuBarDateFormat, bv.defaultMenuBarDateFormat);
  assert.equal(defaults.menuBarAgendaIndicator, bv.defaultMenuBarAgendaIndicator);
  assert.equal(defaults.timeZoneID, bv.defaultTimeZoneID);

  const migrated = applyLocalBackup(
    {
      version: 1,
      items: [],
      language: 'system',
      appearance: 'system',
      persianPrimary: true,
      secondary: true,
      tehran: true,
      names: true,
      religious: true,
      cultural: true,
      followRegion: true,
      us: false,
      ca: false,
    },
    defaults,
  );
  assert.equal(migrated.timeZoneID, bv.legacyTehranTrueMigratesTo);

  assert.throws(() =>
    validateLocalBackup({
      version: 1,
      items: [],
      language: 'system',
      appearance: 'system',
      persianPrimary: true,
      secondary: true,
      tehran: false,
      names: true,
      religious: true,
      cultural: true,
      followRegion: true,
      us: false,
      ca: false,
      timeZoneID: bv.invalidTimeZoneRejected,
    }),
  );

  const ft = agendaParity.fastTimeInputChecks;
  assert.deepEqual(FastTimeInput.hourRows(false), ft.amRows);
  assert.deepEqual(FastTimeInput.hourRows(true), ft.pmRows);
  for (const hc of ft.hourCases) assert.equal(FastTimeInput.parseHour(hc.input), hc.expected);
  for (const mc of ft.minuteCases) assert.equal(FastTimeInput.parseMinute(mc.input), mc.expected);
});

test('37 standard timezones and menu bar time/date display options work accurately', () => {
  assert.equal(STANDARD_TIMEZONES.length, 37);
  const sampleNow = new Date('2026-12-01T14:05:00.000Z');
  const base = createDefaultOptions();

  const dateOnly = formatMenuBarDisplay(
    { ...base, persianPrimary: false, menuBarDateFormat: 'monthDay', menuBarShowTime: false },
    false,
    sampleNow,
  );
  assert.equal(dateOnly, 'Dec 1');

  const time24 = formatMenuBarDisplay(
    {
      ...base,
      persianPrimary: false,
      menuBarDateFormat: 'monthDay',
      menuBarShowTime: true,
      menuBarUse24HourTime: true,
      menuBarShowAMPM: true,
      timeZoneID: 'UTC',
    },
    false,
    sampleNow,
  );
  assert.equal(time24, '\u2068Dec 1\u2069   \u206814:05\u2069');

  const time12NoAmPm = formatMenuBarDisplay(
    {
      ...base,
      persianPrimary: false,
      menuBarDateFormat: 'monthDay',
      menuBarShowTime: true,
      menuBarUse24HourTime: false,
      menuBarShowAMPM: false,
      timeZoneID: 'UTC',
    },
    false,
    sampleNow,
  );
  assert.equal(time12NoAmPm, '\u2068Dec 1\u2069   \u20682:05\u2069');
});
