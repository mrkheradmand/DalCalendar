import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const coreDir = path.resolve(__dirname, '..', 'core');

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(coreDir, relPath), 'utf8'));
}

test('Phase 0 font and city assets exist and are non-empty', () => {
  for (const fontFile of ['Vazirmatn-Regular.ttf', 'Vazirmatn-Bold.ttf', 'OFL.txt']) {
    const stat = fs.statSync(path.join(coreDir, 'assets', 'fonts', fontFile));
    assert.ok(stat.size > 0, `${fontFile} should be non-empty`);
  }
  const cities = readJson('data/cities.json');
  assert.equal(cities.length, 233);
  assert.ok(cities.some((c) => c.id === 'tehran-ir' && c.fa === 'تهران'));
  assert.ok(cities.some((c) => c.id === 'mashhad-ir' && c.fa === 'مشهد'));
  assert.ok(cities.some((c) => c.id === 'london-gb' && c.tz === 'Europe/London'));
});

test('Phase 0 observances.json matches ObservancesData.swift counts and categories', () => {
  const observances = readJson('data/observances.json');
  assert.equal(observances.length, 133);

  const byCategory = observances.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(byCategory, {
    cultural: 77,
    religious: 49,
    professions: 1,
    international: 6,
  });

  const validTypes = new Set([
    'solar',
    'solarWeekday',
    'chaharshanbeSuri',
    'lunar',
    'lunarMonthEnd',
    'lunarLastWeekday',
    'gregorian',
  ]);
  for (const item of observances) {
    assert.ok(validTypes.has(item.schedule.type), `Invalid schedule type: ${item.schedule.type}`);
    assert.ok(typeof item.fa === 'string' && item.fa.length > 0);
    assert.ok(typeof item.en === 'string' && item.en.length > 0);
    assert.equal(typeof item.holiday, 'boolean');
  }
});

test('Phase 0 colors.json and timezones.json match Swift constants', () => {
  const colors = readJson('data/colors.json');
  assert.equal(colors.length, 20);
  assert.equal(colors[0].id, 'cobalt');
  assert.equal(colors[0].hex, '#007AFF');
  assert.equal(new Set(colors.map((c) => c.id)).size, 20);

  const timezones = readJson('data/timezones.json');
  assert.equal(timezones.length, 27);
  assert.equal(timezones[0].id, 'Asia/Tehran');
  assert.equal(new Set(timezones.map((t) => t.id)).size, 27);
  for (const tz of timezones) {
    assert.doesNotThrow(() => new Intl.DateTimeFormat('en-US', { timeZone: tz.id }));
  }
});

test('Phase 0 hijri-official.json and regional-holidays.json are valid', () => {
  const hijri = readJson('data/hijri-official.json');
  assert.equal(hijri.anchor.iso, '2025-03-02');
  assert.equal(hijri.anchorYear, 1446);
  assert.equal(hijri.anchorMonth, 9);
  assert.equal(hijri.confirmedStart.iso, '2025-03-21');
  assert.equal(hijri.confirmedEnd.iso, '2028-03-19');
  assert.equal(hijri.officialMonthLengths.length, 38);
  assert.ok(hijri.officialMonthLengths.every((len) => len === 29 || len === 30));

  const regional = readJson('data/regional-holidays.json');
  assert.equal(Object.keys(regional.years['2026'].US).length, 12);
  assert.equal(Object.keys(regional.years['2026'].CA).length, 11);
  assert.equal(regional.years['2027'].US['01-01'].en, "New Year's Day");
});

test('Phase 0 parity fixtures parse cleanly', () => {
  const cal = readJson('fixtures/calendar-parity.json');
  const agenda = readJson('fixtures/agenda-parity.json');
  const widget = readJson('fixtures/widget-parity.json');

  assert.equal(cal.borkowskiSweep.expectedCheckedCount, 36526);
  assert.equal(cal.officialObservancesChecks.length, 38);
  assert.equal(agenda.sortOrderFixture.expectedTitlesOrder.length, 5);
  assert.equal(widget.deepLinkRoundTrip.length, 5);
  assert.equal(widget.cityCatalogChecks.expectedExactCount, 233);
});
