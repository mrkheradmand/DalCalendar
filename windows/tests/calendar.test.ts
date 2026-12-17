import test from 'node:test';
import assert from 'node:assert/strict';
import calendarParity from '../core/fixtures/calendar-parity.json' with { type: 'json' };
import {
  availableMenuBarDateFormats,
  CivilDay,
  formatMenuBarDate,
  heading,
  MENU_BAR_DATE_FORMATS,
  occasions,
  subtitle,
} from '../core/src/index.ts';

test('Borkowski 100-year Solar Hijri sweep matches 36,526 days', () => {
  const { leapsMod33, anchorGregorian, persianYearStart, persianYearEnd, windowStart, windowEnd, expectedCheckedCount } =
    calendarParity.borkowskiSweep;
  const leaps = new Set(leapsMod33);
  const first = CivilDay.parseISO(windowStart)!;
  const last = CivilDay.parseISO(windowEnd)!;
  let date = CivilDay.parseISO(anchorGregorian)!;
  for (let y = persianYearStart; y < 1375; y++) {
    date = date.adding(leaps.has(y % 33) ? -366 : -365);
  }
  let checked = 0;
  for (let y = persianYearStart; y <= persianYearEnd; y++) {
    for (let m = 1; m <= 12; m++) {
      const length = m <= 6 ? 31 : m === 12 && !leaps.has(y % 33) ? 29 : 30;
      for (let d = 1; d <= length; d++) {
        if (date.compareTo(first) >= 0 && date.compareTo(last) <= 0) {
          const p = date.parts('persian');
          assert.equal(p.year, y, `${date.iso} year`);
          assert.equal(p.month, m, `${date.iso} month`);
          assert.equal(p.day, d, `${date.iso} day`);
          checked++;
        }
        date = date.adding(1);
      }
    }
  }
  assert.equal(checked, expectedCheckedCount);
});

test('Grid, headings, year progress, today labels, and menu bar formats match Swift', () => {
  const f = calendarParity.gridAndLabels;
  const checkpoint = CivilDay.parseISO(f.checkpoint)!;
  const grid = checkpoint.grid('persian');
  assert.equal(grid.length, f.persianGridCount);
  assert.equal(grid[f.persianGridCheckpointIndex]!.iso, checkpoint.iso);
  assert.equal(grid[0]!.parts('gregorian').weekday, f.persianGridFirstWeekday);
  assert.equal(heading(checkpoint, 'persian'), f.persianHeading);
  assert.equal(subtitle(checkpoint, 'persian'), f.persianSubtitle);
  assert.equal(occasions(checkpoint).some((o) => o.holiday), f.checkpointHasHoliday);

  const holidayDay = CivilDay.parseISO(f.holidayCheckDay)!;
  assert.equal(
    occasions(holidayDay).some((o) => o.holiday && o.category === 'religious'),
    f.holidayCheckIsReligiousHoliday,
  );
  assert.equal(CivilDay.parseISO(f.nowruz2027)!.yearProgress('persian').fraction, 0);

  const decFirst = CivilDay.parseISO(f.decFirst)!;
  const gregProgress = decFirst.yearProgress('gregorian');
  assert.equal(gregProgress.remaining, f.decFirstGregorianRemaining);
  assert.equal(Math.round(gregProgress.fraction * 100), f.decFirstGregorianPercentRounded);
  assert.equal(decFirst.yearProgress('persian').remaining, f.decFirstPersianRemaining);
  assert.equal(decFirst.todayLabel('gregorian', 'en-US'), f.decFirstTodayLabelEn);
  assert.equal(decFirst.todayLabel('persian', 'en-US'), f.decFirstTodayLabelFa);

  for (const check of f.leapYear2028Checks) {
    assert.equal(CivilDay.parseISO(check.iso)!.yearProgress('gregorian').remaining, check.remaining);
  }

  assert.deepEqual(MENU_BAR_DATE_FORMATS, f.menuBarFormatsOrder);
  assert.deepEqual(
    MENU_BAR_DATE_FORMATS.map((fmt) => formatMenuBarDate(decFirst, 'gregorian', fmt)),
    f.decFirstMenuBarGregorian,
  );
  assert.deepEqual(
    MENU_BAR_DATE_FORMATS.map((fmt) => formatMenuBarDate(decFirst, 'persian', fmt)),
    f.decFirstMenuBarPersian,
  );
  // Gregorian month grid starts on Monday (weekday 2)
  const gregGrid = decFirst.grid('gregorian');
  assert.equal(gregGrid[0]!.parts('gregorian').weekday, 2);
  assert.equal(gregGrid[1]!.iso, decFirst.iso);
  assert.equal(availableMenuBarDateFormats('persian').length, 9);
  assert.equal(availableMenuBarDateFormats('gregorian').length, 13);
});

test('Official 1404-1406 Iranian holidays, non-holiday observances, and fallback years match Swift', () => {
  const persianDay = (y: number, m: number, d: number): CivilDay => {
    const day = CivilDay.fromCalendarParts('persian', y, m, d);
    assert.ok(day, `Invalid Persian date ${y}/${m}/${d}`);
    return day;
  };

  for (const entry of calendarParity.officialObservancesChecks) {
    const [y, m, d] = entry.persian as [number, number, number];
    const list = occasions(persianDay(y, m, d)).filter((o) => o.holiday);
    for (const prefix of entry.mustContainHolidayEnPrefixes) {
      assert.ok(
        list.some((o) => o.en.toLowerCase().startsWith(prefix.toLowerCase()) && o.estimated === entry.estimated),
        `Expected ${prefix} (estimated=${entry.estimated}) on ${y}/${m}/${d}; got ${JSON.stringify(list)}`,
      );
    }
  }

  for (const check of calendarParity.nonHolidayAndDynamicChecks) {
    const day = check.persian
      ? persianDay(check.persian[0]!, check.persian[1]!, check.persian[2]!)
      : CivilDay.parseISO(check.gregorian!)!;
    const list = occasions(day);
    if ('expectAnyHoliday' in check && check.expectAnyHoliday === false) {
      assert.equal(list.some((o) => o.holiday), false);
    }
    if ('expectNonHolidayCategory' in check && check.expectNonHolidayCategory) {
      assert.ok(
        list.some(
          (o) =>
            o.category === check.expectNonHolidayCategory &&
            !o.holiday &&
            (!check.faIncludes || o.fa.includes(check.faIncludes)) &&
            (!check.expectFaOrEn || o.en === check.expectFaOrEn || o.fa === check.expectFaOrEn),
        ),
        `Failed non-holiday check on ${day.iso}: ${JSON.stringify(check)}`,
      );
    }
    if ('forbidFaIncludes' in check && check.forbidFaIncludes) {
      assert.equal(list.some((o) => o.fa.includes(check.forbidFaIncludes!)), false);
    }
  }

  const fb = calendarParity.fallbackEstimatedChecks;
  for (const py of fb.fixedSolarYears) {
    assert.ok(occasions(persianDay(py, 1, 1)).some((o) => o.en.startsWith('Nowruz') && o.holiday && !o.estimated));
    assert.ok(occasions(persianDay(py, 9, 30)).some((o) => o.en === 'Yalda Night' && !o.holiday && !o.estimated));
    assert.ok(occasions(persianDay(py, 12, 29)).some((o) => o.en === 'Oil Nationalization Day' && o.holiday && !o.estimated));
  }

  const overlap = occasions(persianDay(1407, 3, 14));
  for (const expected of fb.overlap1407_3_14) {
    assert.ok(
      overlap.some((o) => o.en === expected.en && o.holiday === expected.holiday && o.estimated === expected.estimated),
    );
  }

  for (const est of fb.estimatedLunar) {
    const [y, m, d] = est.persian as [number, number, number];
    assert.ok(
      occasions(persianDay(y, m, d)).some(
        (o) => o.en === est.en && o.holiday === est.holiday && o.estimated === est.estimated,
      ),
      `Failed estimated lunar check on ${y}/${m}/${d}`,
    );
  }
});
