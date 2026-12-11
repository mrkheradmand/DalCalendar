import {
  Agenda,
  DEFAULT_WIDGET_STYLE,
  isValidTimeZone,
  resolveTimeZone,
  rowID,
  type ItemKind,
  type OptionsState,
  type WidgetStyleConfig,
} from './agenda.ts';
import {
  CivilDay,
  type CalendarKind,
  type CivilDayData,
  type Occasion,
} from './calendar.ts';
import {
  countdownColorRGB,
  rgbaToCss,
  type ColorScheme,
  type CountdownColorId,
} from './colors.ts';
import {
  WEATHER_CITIES,
  filterWeatherCities,
  formatTemperature,
  type WeatherSnapshot,
} from './weather.ts';

export const WIDGET_URL_SCHEME = 'dalcalendar';

export const WIDGET_KIND_IDS = {
  compactMonthGrid: 'DalCalendarWidget05_CompactMonthGrid',
  agendaCommandCenter: 'DalCalendarWidget09_AgendaCommandCenter',
  panoramicBoard: 'DalCalendarWidget10_PanoramicBoard',
  weatherDualTime: 'DalCalendarWidget13_WeatherDualTime',
  worldClocksBar: 'DalCalendarWidget15_WorldClocksBar',
  yearGlanceBoard: 'DalCalendarWidget20_YearGlanceBoard',
  analogClock: 'DalCalendarWidget24_AnalogClock',
} as const;

export interface WidgetAgendaItem {
  id: string;
  rowID: string;
  kind: ItemKind;
  title: string;
  day: CivilDayData;
  occurrenceDay?: CivilDayData;
  startMs?: number;
  duration?: number;
  done: boolean;
  colorHex?: number;
  sourceLabel: string;
  isExternal: boolean;
}

export interface WidgetWeatherData {
  temperatureCelsius: number;
  conditionRaw: string;
  cityFa: string;
  cityEn: string;
  useFahrenheit: boolean;
  fetchedAtMs: number;
}

export interface WidgetSnapshot {
  version: number;
  generatedAtMs: number;
  fa: boolean;
  persianPrimary: boolean;
  secondary: boolean;
  timeZoneID: string;
  countdownColor: CountdownColorId;
  darkCountdownCard: boolean;
  darkMonthGrid: boolean;
  showOccasionNames: boolean;
  showReligious: boolean;
  showCultural: boolean;
  showProfessions: boolean;
  showInternational: boolean;
  regions: string[];
  weatherEnabled: boolean;
  weather: WidgetWeatherData | null;
  items: WidgetAgendaItem[];
  overdue: WidgetAgendaItem[];
  style: WidgetStyleConfig;
}

export interface WidgetUIState {
  dayISO: string;
  monthOffset: number;
  agendaPage: number;
  monthOffsets: Record<string, number>;
  agendaPages: Record<string, number>;
}

export interface WidgetPendingAction {
  kind: 'toggleTask';
  itemID: string;
  occurrenceDay?: CivilDayData;
  rowID: string;
  createdAtMs: number;
}

export interface WidgetSavedCity {
  readonly id: string;
  readonly fa: string;
  readonly en: string;
  readonly tz: string;
  readonly countryEn: string;
  readonly countryFa: string;
  readonly pickerLabel: string;
}

export interface WidgetStorePersistence {
  loadSnapshot(): WidgetSnapshot | null;
  saveSnapshot(snapshot: WidgetSnapshot): void;
  loadUIState(): WidgetUIState | null;
  saveUIState(state: WidgetUIState): void;
  loadPendingActions(): WidgetPendingAction[];
  savePendingActions(actions: WidgetPendingAction[]): void;
}

export function sanitizedSourceLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed
    .replace(/\S+@\S+\.\S+/g, '')
    .replace(/^[\s()[\]·•\-–—:,]+|[\s()[\]·•\-–—:,]+$/g, '');
}

export function formatWidgetWeatherTemp(weather: WidgetWeatherData, persian: boolean): string {
  return formatTemperature(
    weather.temperatureCelsius,
    weather.useFahrenheit ? 'fahrenheit' : 'celsius',
    persian,
    false,
  );
}

export function decodeWidgetSnapshot(raw: Partial<WidgetSnapshot> | null | undefined): WidgetSnapshot {
  if (!raw) return createFallbackSnapshot();
  return {
    version: raw.version ?? 1,
    generatedAtMs: raw.generatedAtMs ?? Date.now(),
    fa: raw.fa ?? false,
    persianPrimary: raw.persianPrimary ?? true,
    secondary: raw.secondary ?? true,
    timeZoneID: raw.timeZoneID ?? 'system',
    countdownColor: raw.countdownColor ?? 'cobalt',
    darkCountdownCard: raw.darkCountdownCard ?? false,
    darkMonthGrid: raw.darkMonthGrid ?? false,
    showOccasionNames: raw.showOccasionNames ?? true,
    showReligious: raw.showReligious ?? true,
    showCultural: raw.showCultural ?? true,
    showProfessions: raw.showProfessions ?? true,
    showInternational: raw.showInternational ?? true,
    regions: raw.regions ?? [],
    weatherEnabled: raw.weatherEnabled ?? false,
    weather: raw.weather ?? null,
    items: raw.items ?? [],
    overdue: raw.overdue ?? [],
    style: raw.style ? { ...DEFAULT_WIDGET_STYLE, ...raw.style } : { ...DEFAULT_WIDGET_STYLE },
  };
}

export function createFallbackSnapshot(nowMs = Date.now()): WidgetSnapshot {
  return {
    version: 1,
    generatedAtMs: nowMs,
    fa: false,
    persianPrimary: true,
    secondary: true,
    timeZoneID: 'system',
    countdownColor: 'cobalt',
    darkCountdownCard: false,
    darkMonthGrid: false,
    showOccasionNames: true,
    showReligious: true,
    showCultural: true,
    showProfessions: true,
    showInternational: true,
    regions: [],
    weatherEnabled: false,
    weather: null,
    items: [],
    overdue: [],
    style: { ...DEFAULT_WIDGET_STYLE },
  };
}

export function snapshotItemsOn(snapshot: WidgetSnapshot, day: CivilDay): WidgetAgendaItem[] {
  return snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(day));
}

export function snapshotTasksOn(snapshot: WidgetSnapshot, day: CivilDay): WidgetAgendaItem[] {
  return snapshotItemsOn(snapshot, day).filter((i) => i.kind === 'task');
}

export function snapshotEventsOn(snapshot: WidgetSnapshot, day: CivilDay): WidgetAgendaItem[] {
  return snapshotItemsOn(snapshot, day).filter((i) => i.kind === 'event');
}

export function snapshotShowsOccasion(snapshot: WidgetSnapshot, occasion: Occasion): boolean {
  if (!snapshot.showOccasionNames) return false;
  switch (occasion.category) {
    case 'cultural':
      return snapshot.showCultural;
    case 'religious':
      return snapshot.showReligious;
    case 'professions':
      return snapshot.showProfessions;
    case 'international':
      return snapshot.showInternational;
  }
}

export function resolveWidgetStyleTheme(style: WidgetStyleConfig, systemScheme: ColorScheme, fallback: CountdownColorId) {
  const forcesDark = style.preset === 'midnight' || style.preset === 'obsidian';
  const scheme: ColorScheme =
    forcesDark && style.appearance === 'system'
      ? 'dark'
      : style.appearance === 'system'
        ? systemScheme
        : style.appearance;
  const effectiveAccent = style.useCustomAccent ? style.customAccentColor : fallback;
  const accentCss = rgbaToCss(countdownColorRGB(effectiveAccent, scheme, scheme === 'light'));
  const accentBarCss = rgbaToCss(countdownColorRGB(effectiveAccent, scheme, false));
  return { scheme, effectiveAccent, accentCss, accentBarCss };
}

export function createWidgetUIState(today: CivilDay): WidgetUIState {
  return {
    dayISO: today.iso,
    monthOffset: 0,
    agendaPage: 0,
    monthOffsets: {},
    agendaPages: {},
  };
}

export function normalizeWidgetUIState(state: WidgetUIState, today: CivilDay): WidgetUIState {
  if (state.dayISO !== today.iso) {
    return createWidgetUIState(today);
  }
  return {
    dayISO: state.dayISO,
    monthOffset: state.monthOffset ?? 0,
    agendaPage: state.agendaPage ?? 0,
    monthOffsets: { ...(state.monthOffsets ?? {}) },
    agendaPages: { ...(state.agendaPages ?? {}) },
  };
}

export function getWidgetMonthOffset(state: WidgetUIState, widgetKind = ''): number {
  if (!widgetKind) return state.monthOffset;
  return state.monthOffsets[widgetKind] ?? 0;
}

export function getWidgetAgendaPage(state: WidgetUIState, widgetKind = ''): number {
  if (!widgetKind) return state.agendaPage;
  return state.agendaPages[widgetKind] ?? 0;
}

export function stepMonthOffsetState(
  state: WidgetUIState,
  delta: number,
  today: CivilDay,
  widgetKind = '',
): WidgetUIState {
  const next = normalizeWidgetUIState(state, today);
  const clamp = (v: number): number => Math.max(-12, Math.min(12, v));
  if (!widgetKind) {
    next.monthOffset = clamp(next.monthOffset + delta);
  } else {
    next.monthOffsets[widgetKind] = clamp((next.monthOffsets[widgetKind] ?? 0) + delta);
  }
  return next;
}

export function resetMonthOffsetState(
  state: WidgetUIState,
  today: CivilDay,
  widgetKind = '',
): WidgetUIState {
  const next = normalizeWidgetUIState(state, today);
  if (!widgetKind) next.monthOffset = 0;
  else next.monthOffsets[widgetKind] = 0;
  return next;
}

export function stepAgendaPageState(
  state: WidgetUIState,
  delta: number,
  pageCount: number,
  today: CivilDay,
  widgetKind = '',
): WidgetUIState {
  const next = normalizeWidgetUIState(state, today);
  const total = Math.max(1, pageCount);
  if (!widgetKind) {
    next.agendaPage = (next.agendaPage + delta + total * 10) % total;
  } else {
    const cur = next.agendaPages[widgetKind] ?? 0;
    next.agendaPages[widgetKind] = (cur + delta + total * 10) % total;
  }
  return next;
}

export function buildWidgetSnapshot(params: {
  options: OptionsState;
  agenda: Agenda;
  weatherSnapshot?: WeatherSnapshot | null;
  today?: CivilDay;
  fa?: boolean;
  regions?: string[];
  nowMs?: number;
}): WidgetSnapshot {
  const { options, agenda, weatherSnapshot = null, nowMs = Date.now() } = params;
  const zone = resolveTimeZone(options.timeZoneID);
  const today = params.today ?? CivilDay.fromDate(new Date(nowMs), zone);
  const fa = params.fa ?? options.language === 'fa';
  const startDay = today.adding(-35);
  const endDay = today.adding(70);

  const collected: WidgetAgendaItem[] = [];
  let cursor = startDay;
  while (cursor.compareTo(endDay) <= 0) {
    const dayItems = agenda.on(cursor, zone);
    for (const item of dayItems) {
      if (!options.widgetStyle.showCompletedTasks && item.kind === 'task' && item.done) continue;
      const source = item.external
        ? sanitizedSourceLabel(item.external.calendarTitle)
        : fa
          ? 'محلی'
          : 'Local';
      const entry: WidgetAgendaItem = {
        id: item.id,
        rowID: rowID(item),
        kind: item.kind,
        title: item.title,
        day: { year: cursor.year, month: cursor.month, day: cursor.day },
        done: item.done,
        sourceLabel: source,
        isExternal: item.external !== undefined,
      };
      if (item.occurrenceDay !== undefined) entry.occurrenceDay = item.occurrenceDay;
      if (item.startMs !== undefined) entry.startMs = item.startMs;
      if (item.external?.duration !== undefined) entry.duration = item.external.duration;
      if (item.external?.colorHex !== undefined) entry.colorHex = item.external.colorHex;
      collected.push(entry);
    }
    cursor = cursor.adding(1);
  }

  const overdue: WidgetAgendaItem[] = agenda.overdue(today, zone).map((item) => {
    const entry: WidgetAgendaItem = {
      id: item.id,
      rowID: rowID(item),
      kind: 'task',
      title: item.title,
      day: item.date,
      done: item.done,
      sourceLabel: item.external
        ? sanitizedSourceLabel(item.external.calendarTitle)
        : fa
          ? 'محلی'
          : 'Local',
      isExternal: item.external !== undefined,
    };
    if (item.occurrenceDay !== undefined) entry.occurrenceDay = item.occurrenceDay;
    if (item.startMs !== undefined) entry.startMs = item.startMs;
    if (item.external?.duration !== undefined) entry.duration = item.external.duration;
    if (item.external?.colorHex !== undefined) entry.colorHex = item.external.colorHex;
    return entry;
  });

  let weather: WidgetWeatherData | null = null;
  if (options.weatherEnabled && options.widgetStyle.showWeather && weatherSnapshot) {
    const city = WEATHER_CITIES.find((c) => c.id === options.weatherCityId) ?? WEATHER_CITIES[0]!;
    weather = {
      temperatureCelsius: weatherSnapshot.temperatureCelsius,
      conditionRaw: weatherSnapshot.condition,
      cityFa: city.fa,
      cityEn: city.en,
      useFahrenheit: options.weatherUnit === 'fahrenheit',
      fetchedAtMs: weatherSnapshot.fetchedAtMs,
    };
  }

  const derivedRegions =
    params.regions ??
    [...(options.us ? ['US'] : []), ...(options.ca ? ['CA'] : [])].sort();

  return {
    version: 1,
    generatedAtMs: nowMs,
    fa,
    persianPrimary: options.persianPrimary,
    secondary: options.widgetStyle.showSecondaryDates,
    timeZoneID: options.timeZoneID,
    countdownColor: options.countdownColor,
    darkCountdownCard: options.darkCountdownCard,
    darkMonthGrid: options.darkMonthGrid,
    showOccasionNames: options.names,
    showReligious: options.religious,
    showCultural: options.cultural,
    showProfessions: options.professions,
    showInternational: options.international,
    regions: derivedRegions,
    weatherEnabled: options.weatherEnabled && options.widgetStyle.showWeather,
    weather,
    items: collected,
    overdue,
    style: { ...options.widgetStyle },
  };
}

export function toggleTaskOptimistically(
  store: WidgetStorePersistence,
  params: { itemID: string; occurrenceDay?: CivilDayData; rowID: string; nowMs?: number },
): boolean {
  const snapshot = decodeWidgetSnapshot(store.loadSnapshot());
  let changed = false;

  const matches = (entry: WidgetAgendaItem): boolean =>
    entry.rowID === params.rowID ||
    (entry.id === params.itemID &&
      (entry.occurrenceDay?.year === params.occurrenceDay?.year &&
        entry.occurrenceDay?.month === params.occurrenceDay?.month &&
        entry.occurrenceDay?.day === params.occurrenceDay?.day));

  for (const item of snapshot.items) {
    if (matches(item)) {
      item.done = !item.done;
      changed = true;
    }
  }
  for (const ov of snapshot.overdue) {
    if (matches(ov)) {
      ov.done = !ov.done;
      changed = true;
    }
  }
  if (changed) {
    snapshot.overdue = snapshot.overdue.filter((o) => !o.done);
    store.saveSnapshot(snapshot);
  }
  const actions = store.loadPendingActions();
  actions.push({
    kind: 'toggleTask',
    itemID: params.itemID,
    occurrenceDay: params.occurrenceDay,
    rowID: params.rowID,
    createdAtMs: params.nowMs ?? Date.now(),
  });
  store.savePendingActions(actions);
  return changed;
}

export function applyPendingActions(
  store: WidgetStorePersistence,
  agenda: Agenda,
  timeZone: string,
  today: CivilDay,
): number {
  const actions = store.loadPendingActions();
  if (actions.length === 0) return 0;
  store.savePendingActions([]);

  let applied = 0;
  for (const action of actions) {
    if (action.kind !== 'toggleTask') continue;
    let target = action.occurrenceDay
      ? agenda
          .instances(CivilDay.fromJSON(action.occurrenceDay), timeZone)
          .find((i) => i.id === action.itemID || rowID(i) === action.rowID)
      : undefined;

    if (!target) {
      const local = agenda.items.find((i) => i.id === action.itemID);
      if (local) {
        target = local;
      }
    }
    if (!target) {
      target = agenda.externalItems.find((i) => i.id === action.itemID || rowID(i) === action.rowID);
    }
    if (!target) {
      target = agenda.overdue(today, timeZone).find((i) => i.id === action.itemID || rowID(i) === action.rowID);
    }
    if (target) {
      agenda.toggleDone(target);
      applied += 1;
    }
  }
  return applied;
}

export type WidgetDeepLink =
  | { readonly kind: 'today' }
  | { readonly kind: 'day'; readonly day: CivilDay }
  | { readonly kind: 'newItem'; readonly itemKind: ItemKind; readonly day: CivilDay | null }
  | { readonly kind: 'convert'; readonly day: CivilDay | null };

export function toDeepLinkURL(link: WidgetDeepLink): string {
  switch (link.kind) {
    case 'today':
      return `${WIDGET_URL_SCHEME}://today`;
    case 'day':
      return `${WIDGET_URL_SCHEME}://day/${link.day.iso}`;
    case 'newItem':
      return link.day
        ? `${WIDGET_URL_SCHEME}://new?kind=${link.itemKind}&day=${link.day.iso}`
        : `${WIDGET_URL_SCHEME}://new?kind=${link.itemKind}`;
    case 'convert':
      return link.day
        ? `${WIDGET_URL_SCHEME}://convert?day=${link.day.iso}`
        : `${WIDGET_URL_SCHEME}://convert`;
  }
}

export function parseDeepLinkURL(rawUrl: string): WidgetDeepLink | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol.replace(/:$/, '').toLowerCase() !== WIDGET_URL_SCHEME) return null;
  const host = url.hostname.toLowerCase();
  const qDay = url.searchParams.get('day');
  const parseISO = (v: string | null): CivilDay | null => (v ? CivilDay.parseISO(v) : null);

  switch (host) {
    case 'today':
      return { kind: 'today' };
    case 'day': {
      const slug = url.pathname.replace(/^\/+|\/+$/g, '');
      const day = parseISO(slug) ?? parseISO(qDay);
      return day ? { kind: 'day', day } : { kind: 'today' };
    }
    case 'new': {
      const itemKind: ItemKind = url.searchParams.get('kind') === 'event' ? 'event' : 'task';
      return { kind: 'newItem', itemKind, day: parseISO(qDay) };
    }
    case 'convert':
      return { kind: 'convert', day: parseISO(qDay) };
    default:
      return { kind: 'today' };
  }
}

const PRIORITY_CITY_IDS = [
  'tehran-ir',
  'london-gb',
  'toronto-ca',
  'new-york-us',
  'los-angeles-us',
  'dubai-ae',
  'istanbul-tr',
  'berlin-de',
  'paris-fr',
  'vancouver-ca',
  'tokyo-jp',
  'sydney-au',
] as const;

function buildWidgetWorldCityCatalog(): readonly WidgetSavedCity[] {
  const mapped: WidgetSavedCity[] = [];
  for (const c of WEATHER_CITIES) {
    if (!c.tz || !isValidTimeZone(c.tz)) continue;
    mapped.push({
      id: c.id,
      fa: c.fa,
      en: c.en,
      tz: c.tz,
      countryEn: c.countryEn ?? '',
      countryFa: c.countryFa ?? '',
      pickerLabel: !c.fa || c.fa === c.en ? c.en : `${c.en} · ${c.fa}`,
    });
  }
  const byID = new Map(mapped.map((c) => [c.id, c]));
  const head = PRIORITY_CITY_IDS.map((id) => byID.get(id)).filter((c): c is WidgetSavedCity => Boolean(c));
  const headSet = new Set(head.map((c) => c.id));
  const rest = mapped.filter((c) => !headSet.has(c.id));
  return [...head, ...rest];
}

export const WidgetWorldCityCatalog = {
  all: buildWidgetWorldCityCatalog(),

  search(query: string): WidgetSavedCity[] {
    const allowedIds = new Set(this.all.map((c) => c.id));
    const filtered = filterWeatherCities(
      WEATHER_CITIES.filter((c) => allowedIds.has(c.id)),
      query,
    );
    const byId = new Map(this.all.map((c) => [c.id, c]));
    return filtered.map((c) => byId.get(c.id)!);
  },

  cityFor(value: string): WidgetSavedCity | null {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const exact = this.all.find((c) => c.id === trimmed || c.pickerLabel === trimmed);
    if (exact) return exact;
    const byTz = this.all.find((c) => c.tz === trimmed);
    if (byTz) return byTz;
    return this.search(trimmed)[0] ?? null;
  },
};

export function createInMemoryWidgetStore(): WidgetStorePersistence {
  let snapshot: WidgetSnapshot | null = null;
  let uiState: WidgetUIState | null = null;
  let pendingActions: WidgetPendingAction[] = [];
  return {
    loadSnapshot: () => (snapshot ? structuredClone(snapshot) : null),
    saveSnapshot: (next) => {
      snapshot = structuredClone(next);
    },
    loadUIState: () => (uiState ? structuredClone(uiState) : null),
    saveUIState: (next) => {
      uiState = structuredClone(next);
    },
    loadPendingActions: () => structuredClone(pendingActions),
    savePendingActions: (next) => {
      pendingActions = structuredClone(next);
    },
  };
}
