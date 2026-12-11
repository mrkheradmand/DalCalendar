import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import widgetParity from '../core/fixtures/widget-parity.json' with { type: 'json' };
import {
  Agenda,
  applyPendingActions,
  buildWeatherRequest,
  buildWidgetSnapshot,
  CivilDay,
  classifyWeatherCondition,
  createAgendaItem,
  createDefaultOptions,
  createWidgetUIState,
  decodeWidgetSnapshot,
  filterWeatherCities,
  formatTemperature,
  getWidgetAgendaPage,
  getWidgetMonthOffset,
  isValidCityCoordinate,
  normalizeWidgetUIState,
  parseDeepLinkURL,
  parseWeatherResponse,
  resetMonthOffsetState,
  sanitizedSourceLabel,
  snapshotItemsOn,
  snapshotTasksOn,
  stepAgendaPageState,
  stepMonthOffsetState,
  toDeepLinkURL,
  toggleTaskOptimistically,
  WEATHER_CITIES,
  WeatherError,
  WIDGET_KIND_IDS,
  WidgetWorldCityCatalog,
} from '../core/src/index.ts';
import { createFileWidgetStore } from '../core/src/storage.ts';

test('Weather city catalog, search normalization, formatting, and all 5 provider parsers match Swift', () => {
  assert.ok(WEATHER_CITIES.length >= 200);
  assert.equal(new Set(WEATHER_CITIES.map((c) => c.id)).size, WEATHER_CITIES.length);
  assert.ok(WEATHER_CITIES.every(isValidCityCoordinate));

  assert.equal(filterWeatherCities(WEATHER_CITIES, 'tehran')[0]?.id, 'tehran-ir');
  assert.ok(filterWeatherCities(WEATHER_CITIES, 'sao paulo').some((c) => c.id === 'sao-paulo-br'));
  assert.ok(filterWeatherCities(WEATHER_CITIES, 'dusseldorf').some((c) => c.id === 'dusseldorf-de'));
  assert.equal(filterWeatherCities(WEATHER_CITIES, 'تهران')[0]?.id, 'tehran-ir');
  assert.equal(filterWeatherCities(WEATHER_CITIES, 'شيراز')[0]?.id, 'shiraz-ir');
  assert.equal(filterWeatherCities(WEATHER_CITIES, 'كاشان')[0]?.id, 'kashan-ir');
  assert.equal(filterWeatherCities(WEATHER_CITIES, 'بندر عباس')[0]?.id, 'bandar-abbas-ir');
  assert.equal(filterWeatherCities(WEATHER_CITIES, 'لس انجلس')[0]?.id, 'los-angeles-us');
  assert.ok(filterWeatherCities(WEATHER_CITIES, 'کانادا').some((c) => c.id === 'vancouver-ca'));

  assert.equal(formatTemperature(24.4, 'celsius', false), '24°');
  assert.equal(formatTemperature(24.4, 'celsius', true), '۲۴°');
  assert.equal(formatTemperature(-3.2, 'celsius', false), '-3°');
  assert.equal(formatTemperature(-3.2, 'celsius', true), '−۳°');
  assert.equal(formatTemperature(0, 'fahrenheit', false), '32°');
  assert.equal(formatTemperature(25, 'fahrenheit', true), '۷۷°');

  assert.equal(classifyWeatherCondition({ snow: true, rain: true, cloudy: true, isDay: true, windKmh: 50 }), 'snow');
  assert.equal(classifyWeatherCondition({ snow: false, rain: true, cloudy: true, isDay: false, windKmh: 50 }), 'rain');
  assert.equal(classifyWeatherCondition({ snow: false, rain: false, cloudy: true, isDay: true, windKmh: 40 }), 'wind');
  assert.equal(classifyWeatherCondition({ snow: false, rain: false, cloudy: true, isDay: false, windKmh: 10 }), 'cloudy');
  assert.equal(classifyWeatherCondition({ snow: false, rain: false, cloudy: false, isDay: false, windKmh: 10 }), 'clearNight');
  assert.equal(classifyWeatherCondition({ snow: false, rain: false, cloudy: false, isDay: true, windKmh: 10 }), 'clearDay');

  const tehran = WEATHER_CITIES.find((c) => c.id === 'tehran-ir')!;
  const nowMs = 1_765_000_000_000;

  assert.equal(
    parseWeatherResponse('openMeteo', { current: { temperature_2m: 23.6, weather_code: 0, wind_speed_10m: 12, is_day: 1 } }, tehran, nowMs).condition,
    'clearDay',
  );
  assert.equal(
    parseWeatherResponse('openMeteo', { current: { temperature_2m: 9.2, weather_code: 1, wind_speed_10m: 5, is_day: 0 } }, tehran, nowMs).condition,
    'clearNight',
  );
  assert.equal(
    parseWeatherResponse('openMeteo', { current: { temperature_2m: -2, weather_code: 73, wind_speed_10m: 45, is_day: 1 } }, tehran, nowMs).condition,
    'snow',
  );
  assert.equal(
    parseWeatherResponse('openMeteo', { current: { temperature_2m: 18, weather_code: 2, wind_speed_10m: 38.5, is_day: 1 } }, tehran, nowMs).condition,
    'wind',
  );

  const metReq = buildWeatherRequest('metNorway', tehran, null, 'DalCalendar/1.5.0', 'Sat, 05 Dec 2026 10:00:00 GMT');
  assert.equal(metReq.headers['User-Agent'], 'DalCalendar/1.5.0');
  assert.equal(metReq.headers['If-Modified-Since'], 'Sat, 05 Dec 2026 10:00:00 GMT');

  const metSnap = parseWeatherResponse(
    'metNorway',
    { properties: { timeseries: [{ data: { instant: { details: { air_temperature: 13.4, wind_speed: 4.0 } }, next_1_hours: { summary: { symbol_code: 'lightrain_day' } } } }] } },
    tehran,
    nowMs,
  );
  assert.equal(metSnap.condition, 'rain');
  assert.ok(Math.abs(metSnap.windSpeedKmh - 14.4) < 0.01);

  const wttrNight = parseWeatherResponse(
    'wttrIn',
    {
      current_condition: [{ temp_C: '11', weatherCode: '113', windspeedKmph: '8', localObsDateTime: '2026-12-05 09:15 PM' }],
      weather: [{ astronomy: [{ sunrise: '06:50 AM', sunset: '04:55 PM' }] }],
    },
    tehran,
    nowMs,
  );
  assert.equal(wttrNight.condition, 'clearNight');

  assert.throws(() => buildWeatherRequest('openWeatherMap', tehran, '   '), (err: unknown) => err instanceof WeatherError && err.code === 'missingAPIKey');
  const owmSnap = parseWeatherResponse(
    'openWeatherMap',
    { main: { temp: -4.5 }, wind: { speed: 3 }, weather: [{ id: 601, icon: '13n' }] },
    tehran,
    nowMs,
  );
  assert.equal(owmSnap.condition, 'snow');
  assert.equal(owmSnap.isDay, false);

  assert.throws(() => buildWeatherRequest('weatherAPI', tehran, ''), (err: unknown) => err instanceof WeatherError && err.code === 'missingAPIKey');
  const wapiSnap = parseWeatherResponse(
    'weatherAPI',
    { current: { temp_c: 14.2, is_day: 1, wind_kph: 20, condition: { code: 1189 } } },
    tehran,
    nowMs,
  );
  assert.equal(wapiSnap.condition, 'rain');
});

test('WidgetSnapshot persistence, optimistic toggle, UI state isolation, deep links, and city catalog match Swift', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dalcalendar-widget-'));
  try {
    const store = createFileWidgetStore(tmpDir);
    const options = createDefaultOptions();
    options.weatherEnabled = true;
    const agenda = new Agenda(null);
    const today = new CivilDay(2026, 12, 11);

    const ev1 = createAgendaItem({ kind: 'event', title: 'Sync', date: today, startMs: today.noonMs + 3 * 3600_000 });
    const tk1 = createAgendaItem({ kind: 'task', title: 'First task', date: today, done: false });
    const ov1 = createAgendaItem({ kind: 'task', title: 'Overdue task', date: today.adding(-2), done: false });
    agenda.put(ev1);
    agenda.put(tk1);
    agenda.put(ov1);
    for (let i = 1; i <= 7; i++) {
      agenda.put(createAgendaItem({ kind: 'task', title: `Task #${i}`, date: today, done: false }));
    }

    const built = buildWidgetSnapshot({
      options,
      agenda,
      today,
      weatherSnapshot: {
        cityID: 'tehran-ir',
        provider: 'openMeteo',
        temperatureCelsius: 12.4,
        windSpeedKmh: 8,
        isDay: true,
        condition: 'clearDay',
        fetchedAtMs: Date.now(),
      },
    });
    store.saveSnapshot(built);
    const loaded = decodeWidgetSnapshot(store.loadSnapshot());
    assert.deepEqual(loaded, built);
    assert.equal(snapshotItemsOn(loaded, today).length, 9);
    assert.equal(loaded.overdue.length, 1);
    assert.equal(loaded.weather?.temperatureCelsius, 12.4);

    // Optimistic toggle & drain
    const target = snapshotTasksOn(loaded, today).find((t) => t.id === tk1.id)!;
    assert.equal(target.done, false);
    assert.equal(toggleTaskOptimistically(store, { itemID: target.id, occurrenceDay: target.occurrenceDay, rowID: target.rowID }), true);
    assert.equal(snapshotTasksOn(decodeWidgetSnapshot(store.loadSnapshot()), today).find((t) => t.id === tk1.id)?.done, true);

    const applied = applyPendingActions(store, agenda, 'UTC', today);
    assert.equal(applied, 1);
    assert.equal(agenda.items.find((i) => i.id === tk1.id)?.done, true);
    assert.equal(store.loadPendingActions().length, 0);

    // UI state isolation & rollover
    let ui = createWidgetUIState(today);
    ui = stepMonthOffsetState(ui, -2, today, WIDGET_KIND_IDS.compactMonthGrid);
    ui = stepMonthOffsetState(ui, 1, today, WIDGET_KIND_IDS.panoramicBoard);
    ui = stepAgendaPageState(ui, 1, 3, today, WIDGET_KIND_IDS.agendaCommandCenter);
    assert.equal(getWidgetMonthOffset(ui, WIDGET_KIND_IDS.compactMonthGrid), -2);
    assert.equal(getWidgetMonthOffset(ui, WIDGET_KIND_IDS.panoramicBoard), 1);
    assert.equal(getWidgetAgendaPage(ui, WIDGET_KIND_IDS.agendaCommandCenter), 1);
    assert.equal(getWidgetAgendaPage(ui, WIDGET_KIND_IDS.yearGlanceBoard), 0);

    ui = resetMonthOffsetState(ui, today, WIDGET_KIND_IDS.compactMonthGrid);
    assert.equal(getWidgetMonthOffset(ui, WIDGET_KIND_IDS.compactMonthGrid), 0);
    assert.equal(getWidgetMonthOffset(ui, WIDGET_KIND_IDS.panoramicBoard), 1);

    const nextDay = normalizeWidgetUIState(ui, today.adding(1));
    assert.equal(getWidgetMonthOffset(nextDay, WIDGET_KIND_IDS.panoramicBoard), 0);
    assert.equal(getWidgetAgendaPage(nextDay, WIDGET_KIND_IDS.agendaCommandCenter), 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Deep links
  for (const dl of widgetParity.deepLinkRoundTrip) {
    const link =
      dl.kind === 'today'
        ? ({ kind: 'today' } as const)
        : dl.kind === 'day'
          ? ({ kind: 'day', day: CivilDay.parseISO(dl.day!)! } as const)
          : dl.kind === 'newItem'
            ? ({ kind: 'newItem', itemKind: dl.itemKind as 'task' | 'event', day: dl.day ? CivilDay.parseISO(dl.day) : null } as const)
            : ({ kind: 'convert', day: dl.day ? CivilDay.parseISO(dl.day) : null } as const);
    const url = toDeepLinkURL(link);
    assert.equal(url, dl.url);
    const parsed = parseDeepLinkURL(url);
    assert.ok(parsed);
    assert.equal(toDeepLinkURL(parsed), dl.url);
  }

  // Source label email sanitization
  for (const sc of widgetParity.sanitizedSourceLabelCases) {
    assert.equal(sanitizedSourceLabel(sc.raw), sc.expected);
  }

  // World city catalog
  assert.equal(WidgetWorldCityCatalog.all.length, widgetParity.cityCatalogChecks.expectedExactCount);
  for (const s of widgetParity.cityCatalogChecks.searchCases) {
    assert.equal(WidgetWorldCityCatalog.search(s.query)[0]?.id, s.expectedFirstId);
  }
  for (const l of widgetParity.cityCatalogChecks.lookupCases) {
    const found = WidgetWorldCityCatalog.cityFor(l.key);
    if ('expectedTz' in l && l.expectedTz) assert.equal(found?.tz, l.expectedTz);
    if ('expectedId' in l && l.expectedId) assert.equal(found?.id, l.expectedId);
  }
  assert.equal(new Set(WidgetWorldCityCatalog.all.map((c) => c.pickerLabel)).size, WidgetWorldCityCatalog.all.length);

  // Legacy snapshot decode without style key
  const legacyDecoded = decodeWidgetSnapshot({ fa: true });
  assert.deepEqual(legacyDecoded.style, widgetParity.legacySnapshotStyleDefault);
});
