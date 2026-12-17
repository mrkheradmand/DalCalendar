import timezonesData from '../data/timezones.json' with { type: 'json' };
import {
  CivilDay,
  digits,
  formatMenuBarDate,
  normalizeAsciiDigits,
  type CalendarKind,
  type CivilDayData,
  type MenuBarDateFormat,
  type Occasion,
} from './calendar.ts';
import type { CountdownColorId } from './colors.ts';

export type ItemKind = 'task' | 'event';
export type RepeatUnit = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
export type MissingDay = 'settings' | 'last' | 'skip';
export type EditRange = 'occurrence' | 'future' | 'series';

export interface RepeatRule {
  unit: RepeatUnit;
  missing: MissingDay;
  persian: boolean;
  zoneID: string;
  patternOrigin?: CivilDayData;
  through?: CivilDayData;
  excluded?: string[];
  completed?: string[];
}

export interface ExternalItemLink {
  calendarTitle: string;
  colorHex?: number;
  duration?: number;
}

export interface AgendaItem {
  id: string;
  kind: ItemKind;
  title: string;
  date: CivilDayData;
  /** Epoch milliseconds or ISO string? Stored internally as epoch ms when present. */
  startMs?: number;
  done: boolean;
  external?: ExternalItemLink;
  rule?: RepeatRule;
  occurrenceDay?: CivilDayData;
  reminderMinutes?: number;
}

export interface AgendaPersistence {
  load(): AgendaItem[] | null;
  save(items: AgendaItem[]): void;
}

export interface StandardTimeZone {
  readonly id: string;
  readonly fa: string;
  readonly en: string;
}

export const SYSTEM_TIMEZONE_ID = 'system';
export const STANDARD_TIMEZONES: readonly StandardTimeZone[] = timezonesData as readonly StandardTimeZone[];

export function isValidTimeZone(id: string): boolean {
  if (id === SYSTEM_TIMEZONE_ID) return true;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: id });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimeZone(id: string): string {
  if (id !== SYSTEM_TIMEZONE_ID && isValidTimeZone(id)) return id;
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function timeZoneOffsetSeconds(timeZone: string, at: Date = new Date()): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const map = Object.fromEntries(fmt.formatToParts(at).map((p) => [p.type, p.value]));
  const hour = Number(map.hour === '24' ? '0' : map.hour);
  const localAsUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    hour,
    Number(map.minute),
    Number(map.second),
  );
  return Math.round((localAsUtc - Math.floor(at.getTime() / 1000) * 1000) / 1000);
}

export function timeZoneOffsetLabel(timeZone: string, at: Date = new Date()): string {
  const seconds = timeZoneOffsetSeconds(timeZone, at);
  if (seconds === 0) return 'UTC+0';
  const sign = seconds >= 0 ? '+' : '−';
  const absSeconds = Math.abs(seconds);
  const hours = Math.floor(absSeconds / 3600);
  const minutes = Math.floor((absSeconds % 3600) / 60);
  return minutes === 0
    ? `UTC${sign}${hours}`
    : `UTC${sign}${hours}:${String(minutes).padStart(2, '0')}`;
}

export function rowID(item: AgendaItem): string {
  const occIso = item.occurrenceDay ? CivilDay.fromJSON(item.occurrenceDay).iso : '';
  return `${item.id}${occIso}`;
}

export function displayedDay(item: AgendaItem, timeZone: string): CivilDay {
  if (item.startMs !== undefined) {
    return CivilDay.fromDate(new Date(item.startMs), timeZone);
  }
  return CivilDay.fromJSON(item.date);
}

function clockInZone(ms: number, timeZone: string): { hour: number; minute: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const map = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  return {
    hour: Number(map.hour === '24' ? '0' : map.hour),
    minute: Number(map.minute),
  };
}

function zonedDateTimeMs(day: CivilDay, hour: number, minute: number, timeZone: string): number {
  const approxUtc = Date.UTC(day.year, day.month - 1, day.day, hour, minute, 0, 0);
  const offset1 = timeZoneOffsetSeconds(timeZone, new Date(approxUtc)) * 1000;
  const candidate = approxUtc - offset1;
  const offset2 = timeZoneOffsetSeconds(timeZone, new Date(candidate)) * 1000;
  return approxUtc - offset2;
}

export function ruleIncludesDay(
  rule: RepeatRule,
  day: CivilDay,
  origin: CivilDay,
  defaultSkip: boolean,
): boolean {
  if (day.compareTo(origin) < 0) return false;
  if (rule.through && day.compareTo(CivilDay.fromJSON(rule.through)) > 0) return false;
  if (rule.excluded?.includes(day.iso)) return false;

  const kind: CalendarKind = rule.persian ? 'persian' : 'gregorian';
  const pattern = rule.patternOrigin ? CivilDay.fromJSON(rule.patternOrigin) : origin;

  switch (rule.unit) {
    case 'none':
      return day.equals(origin);
    case 'daily':
      return true;
    case 'weekly':
      return pattern.parts(kind).weekday === day.parts(kind).weekday;
    case 'monthly':
    case 'yearly': {
      const a = pattern.parts(kind);
      const b = day.parts(kind);
      if (rule.unit === 'yearly' && a.month !== b.month) return false;
      if (a.day === b.day) return true;
      const limit = day.monthLength(kind);
      return (
        rule.missing !== 'skip' &&
        (rule.missing !== 'settings' || !defaultSkip) &&
        a.day > limit &&
        b.day === limit
      );
    }
  }
}

export function itemOccurrenceOn(
  item: AgendaItem,
  sourceDay: CivilDay,
  defaultSkip: boolean,
): AgendaItem | null {
  if (!item.rule) return null;
  const origin = CivilDay.fromJSON(item.date);
  if (!ruleIncludesDay(item.rule, sourceDay, origin, defaultSkip)) return null;

  const copy: AgendaItem = {
    ...item,
    occurrenceDay: { year: sourceDay.year, month: sourceDay.month, day: sourceDay.day },
    date: { year: sourceDay.year, month: sourceDay.month, day: sourceDay.day },
    done: item.rule.completed?.includes(sourceDay.iso) ?? false,
  };

  if (item.startMs !== undefined) {
    const zone = isValidTimeZone(item.rule.zoneID) && item.rule.zoneID !== SYSTEM_TIMEZONE_ID
      ? item.rule.zoneID
      : 'UTC';
    const clock = clockInZone(item.startMs, zone);
    copy.startMs = zonedDateTimeMs(sourceDay, clock.hour, clock.minute, zone);
  }
  return copy;
}

export function itemOccurrenceDisplayedOn(
  item: AgendaItem,
  day: CivilDay,
  timeZone: string,
  defaultSkip: boolean,
): AgendaItem | null {
  if (!item.rule) return displayedDay(item, timeZone).equals(day) ? item : null;
  const offsets = item.startMs === undefined ? [0] : [0, -1, 1];
  for (const offset of offsets) {
    const occ = itemOccurrenceOn(item, day.adding(offset), defaultSkip);
    if (occ && displayedDay(occ, timeZone).equals(day)) return occ;
  }
  return null;
}

export function createAgendaItem(partial: {
  id?: string;
  kind?: ItemKind;
  title?: string;
  date: CivilDayData;
  startMs?: number;
  done?: boolean;
  rule?: RepeatRule;
  reminderMinutes?: number;
}): AgendaItem {
  return {
    id: partial.id ?? globalThis.crypto.randomUUID(),
    kind: partial.kind ?? 'task',
    title: partial.title ?? '',
    date: { year: partial.date.year, month: partial.date.month, day: partial.date.day },
    startMs: partial.startMs,
    done: partial.done ?? false,
    rule: partial.rule,
    reminderMinutes: partial.reminderMinutes,
  };
}

export class Agenda {
  items: AgendaItem[] = [];
  externalItems: AgendaItem[] = [];
  problem: string | null = null;
  defaultSkip = false;
  didSave?: () => void;
  private writable = true;
  private storage: AgendaPersistence | null;

  constructor(storage: AgendaPersistence | null = null) {
    this.storage = storage;
    if (!storage) return;
    try {
      const loaded = storage.load();
      if (loaded) this.items = loaded;
    } catch (err) {
      this.writable = false;
      this.problem = err instanceof Error ? err.message : String(err);
    }
  }

  setExternalItems(next: AgendaItem[]): void {
    this.externalItems = next;
    this.didSave?.();
  }

  put(item: AgendaItem): boolean {
    const next = [...this.items];
    const idx = next.findIndex((x) => x.id === item.id);
    if (idx >= 0) next[idx] = item;
    else next.push(item);
    return this.commit(next);
  }

  remove(item: AgendaItem): boolean {
    return this.commit(this.items.filter((x) => x.id !== item.id));
  }

  commit(next: AgendaItem[]): boolean {
    if (!this.writable) {
      this.problem = 'The agenda could not be loaded.';
      return false;
    }
    try {
      this.storage?.save(next);
      this.items = next;
      this.problem = null;
      this.didSave?.();
      return true;
    } catch (err) {
      this.problem = err instanceof Error ? err.message : String(err);
      return false;
    }
  }

  instances(day: CivilDay, timeZone: string): AgendaItem[] {
    const local: AgendaItem[] = [];
    for (const item of this.items) {
      if (!item.rule) {
        if (displayedDay(item, timeZone).equals(day)) local.push(item);
        continue;
      }
      const offsets = item.startMs === undefined ? [0] : [0, -1, 1];
      for (const offset of offsets) {
        const occ = itemOccurrenceOn(item, day.adding(offset), this.defaultSkip);
        if (occ && displayedDay(occ, timeZone).equals(day)) {
          local.push(occ);
          break;
        }
      }
    }
    const external = this.externalItems.filter((item) => displayedDay(item, timeZone).equals(day));
    return [...local, ...external];
  }

  private static sortRank(item: AgendaItem): number {
    if (item.kind === 'event') return item.startMs === undefined ? 0 : 1;
    return item.done ? 3 : 2;
  }

  on(day: CivilDay, timeZone: string): AgendaItem[] {
    return this.instances(day, timeZone).sort((a, b) => {
      const ra = Agenda.sortRank(a);
      const rb = Agenda.sortRank(b);
      if (ra !== rb) return ra - rb;
      if (a.startMs !== undefined && b.startMs !== undefined && a.startMs !== b.startMs) {
        return a.startMs - b.startMs;
      }
      return a.title.localeCompare(b.title);
    });
  }

  toggleDone(item: AgendaItem): void {
    if (item.occurrenceDay) {
      const occIso = CivilDay.fromJSON(item.occurrenceDay).iso;
      const master = this.items.find((x) => x.id === item.id);
      if (master && master.rule) {
        const completed = new Set(master.rule.completed ?? []);
        if (item.done) completed.delete(occIso);
        else completed.add(occIso);
        this.put({
          ...master,
          rule: { ...master.rule, completed: [...completed] },
        });
        return;
      }
    }
    this.put({ ...item, done: !item.done });
  }

  edit(changed: AgendaItem, original: AgendaItem, range: EditRange, del = false): void {
    if (!original.occurrenceDay) {
      if (del) this.remove(original);
      else this.put(changed);
      return;
    }
    const day = CivilDay.fromJSON(original.occurrenceDay);
    const index = this.items.findIndex((x) => x.id === original.id);
    if (index < 0 || !this.items[index]!.rule) {
      if (del) this.remove(original);
      else this.put(changed);
      return;
    }

    const next = [...this.items];
    const master = next[index]!;
    const oldRule = master.rule!;
    const replacement: AgendaItem = { ...changed, occurrenceDay: undefined };

    if (range === 'occurrence') {
      const excluded = new Set(oldRule.excluded ?? []);
      excluded.add(day.iso);
      next[index] = { ...master, rule: { ...oldRule, excluded: [...excluded] } };
      if (!del) {
        next.push({ ...replacement, id: globalThis.crypto.randomUUID(), rule: undefined });
      }
    } else if (range === 'future') {
      const pattern = oldRule.patternOrigin
        ? CivilDay.fromJSON(oldRule.patternOrigin)
        : CivilDay.fromJSON(master.date);
      if (day.equals(master.date)) {
        next.splice(index, 1);
      } else {
        const prev = day.adding(-1);
        next[index] = {
          ...master,
          rule: { ...oldRule, through: { year: prev.year, month: prev.month, day: prev.day } },
        };
      }
      if (!del) {
        const repDate = CivilDay.fromJSON(replacement.date);
        const newPattern = repDate.equals(day) ? pattern : repDate;
        const completed = (oldRule.completed ?? []).filter((iso) => iso >= day.iso);
        const excluded = (oldRule.excluded ?? []).filter((iso) => iso >= day.iso);
        next.push({
          ...replacement,
          id: globalThis.crypto.randomUUID(),
          rule: replacement.rule
            ? {
                ...replacement.rule,
                patternOrigin: { year: newPattern.year, month: newPattern.month, day: newPattern.day },
                completed,
                excluded,
              }
            : undefined,
        });
      }
    } else {
      if (del) {
        next.splice(index, 1);
      } else {
        const repDate = CivilDay.fromJSON(replacement.date);
        const delta = day.daysBetween(repDate);
        const shiftedMaster = CivilDay.fromJSON(master.date).adding(delta);
        const updatedRule = replacement.rule ? { ...replacement.rule } : undefined;
        if (updatedRule && oldRule.patternOrigin) {
          const p = CivilDay.fromJSON(oldRule.patternOrigin).adding(delta);
          updatedRule.patternOrigin = { year: p.year, month: p.month, day: p.day };
        }
        let shiftedStart = replacement.startMs;
        if (shiftedStart !== undefined) {
          const daysDiff = repDate.daysBetween(shiftedMaster);
          shiftedStart += daysDiff * 86_400_000;
        }
        next[index] = {
          ...replacement,
          id: master.id,
          date: { year: shiftedMaster.year, month: shiftedMaster.month, day: shiftedMaster.day },
          rule: updatedRule,
          startMs: shiftedStart,
        };
      }
    }
    this.commit(next);
  }

  overdue(beforeDay: CivilDay, timeZone: string): AgendaItem[] {
    const result: AgendaItem[] = [];
    for (const item of this.items) {
      if (item.kind !== 'task') continue;
      const itemDay = CivilDay.fromJSON(item.date);
      if (itemDay.compareTo(beforeDay) >= 0) continue;
      if (item.rule) {
        let cursor = itemDay;
        const through = item.rule.through ? CivilDay.fromJSON(item.rule.through) : beforeDay;
        const yesterday = beforeDay.adding(-1);
        const last = through.compareTo(yesterday) <= 0 ? through : yesterday;
        while (cursor.compareTo(last) <= 0) {
          const row = itemOccurrenceOn(item, cursor, this.defaultSkip);
          if (row && !row.done) result.push(row);
          cursor = cursor.adding(item.rule.unit === 'weekly' ? 7 : 1);
        }
      } else if (!item.done) {
        result.push(item);
      }
    }
    for (const item of this.externalItems) {
      if (item.kind === 'task' && !item.done && CivilDay.fromJSON(item.date).compareTo(beforeDay) < 0) {
        result.push(item);
      }
    }
    return result.sort((a, b) => CivilDay.fromJSON(a.date).compareTo(CivilDay.fromJSON(b.date)));
  }
}

export type WidgetStylePreset = 'system' | 'midnight' | 'obsidian' | 'tinted' | 'warmPaper' | 'aurora';
export type WidgetAppearanceMode = 'system' | 'light' | 'dark';
export type WidgetCardContrast = 'subtle' | 'balanced' | 'elevated';
export type WidgetHolidayTone = 'red' | 'coral' | 'amber' | 'accent';

export interface WidgetStyleConfig {
  preset: WidgetStylePreset;
  appearance: WidgetAppearanceMode;
  cardContrast: WidgetCardContrast;
  holidayTone: WidgetHolidayTone;
  useCustomAccent: boolean;
  customAccentColor: CountdownColorId;
  showDots: boolean;
  showSecondaryDates: boolean;
  showWeather: boolean;
  showCompletedTasks: boolean;
}

export const DEFAULT_WIDGET_STYLE: WidgetStyleConfig = {
  preset: 'system',
  appearance: 'system',
  cardContrast: 'balanced',
  holidayTone: 'red',
  useCustomAccent: false,
  customAccentColor: 'cobalt',
  showDots: true,
  showSecondaryDates: true,
  showWeather: true,
  showCompletedTasks: true,
};

export interface OptionsState {
  language: 'system' | 'fa' | 'en';
  appearance: 'system' | 'light' | 'dark';
  persianPrimary: boolean;
  menuBarDateFormat: MenuBarDateFormat;
  menuBarShowTime: boolean;
  menuBarShowAMPM: boolean;
  menuBarUse24HourTime: boolean;
  menuBarAgendaIndicator: string;
  countdownColor: CountdownColorId;
  darkCountdownCard: boolean;
  darkMonthGrid: boolean;
  keepPopupOpen: boolean;
  crossOutPastDays: boolean;
  secondary: boolean;
  timeZoneID: string;
  names: boolean;
  religious: boolean;
  cultural: boolean;
  professions: boolean;
  international: boolean;
  followRegion: boolean;
  us: boolean;
  ca: boolean;
  weatherEnabled: boolean;
  weatherCityId: string;
  weatherProvider: 'openMeteo' | 'metNorway' | 'wttrIn' | 'openWeatherMap' | 'weatherAPI';
  weatherUnit: 'celsius' | 'fahrenheit';
  weatherRefreshMinutes: 15 | 30 | 60;
  widgetStyle: WidgetStyleConfig;
}

export function createDefaultOptions(): OptionsState {
  return {
    language: 'system',
    appearance: 'system',
    persianPrimary: true,
    menuBarDateFormat: 'day',
    menuBarShowTime: false,
    menuBarShowAMPM: false,
    menuBarUse24HourTime: true,
    menuBarAgendaIndicator: 'doubleDot',
    countdownColor: 'cobalt',
    darkCountdownCard: false,
    darkMonthGrid: false,
    keepPopupOpen: true,
    crossOutPastDays: false,
    secondary: true,
    timeZoneID: SYSTEM_TIMEZONE_ID,
    names: true,
    religious: true,
    cultural: true,
    professions: true,
    international: true,
    followRegion: true,
    us: false,
    ca: false,
    weatherEnabled: false,
    weatherCityId: 'tehran-ir',
    weatherProvider: 'openMeteo',
    weatherUnit: 'celsius',
    weatherRefreshMinutes: 30,
    widgetStyle: { ...DEFAULT_WIDGET_STYLE },
  };
}

export function shouldShowOccasion(options: OptionsState, occasion: Occasion): boolean {
  if (!options.names) return false;
  switch (occasion.category) {
    case 'cultural':
      return options.cultural;
    case 'religious':
      return options.religious;
    case 'professions':
      return options.professions;
    case 'international':
      return options.international;
  }
}

export interface LocalBackup {
  version: number;
  items: AgendaItem[];
  language: string;
  appearance: string;
  persianPrimary: boolean;
  secondary: boolean;
  tehran: boolean;
  names: boolean;
  religious: boolean;
  cultural: boolean;
  professions?: boolean;
  international?: boolean;
  followRegion: boolean;
  us: boolean;
  ca: boolean;
  menuBarDateFormat?: MenuBarDateFormat;
  menuBarShowTime?: boolean;
  menuBarShowAMPM?: boolean;
  menuBarUse24HourTime?: boolean;
  menuBarAgendaIndicator?: string;
  countdownColor?: CountdownColorId;
  darkCountdownCard?: boolean;
  darkMonthGrid?: boolean;
  keepPopupOpen?: boolean;
  crossOutPastDays?: boolean;
  timeZoneID?: string;
  widgetStyle?: WidgetStyleConfig;
}

export function validateLocalBackup(backup: LocalBackup): void {
  if (backup.version !== 1) throw new Error('Unsupported backup version');
  if (new Set(backup.items.map((i) => i.id)).size !== backup.items.length) {
    throw new Error('Duplicate item IDs in backup');
  }
  if (!['system', 'fa', 'en'].includes(backup.language)) {
    throw new Error(`Invalid language: ${backup.language}`);
  }
  if (!['system', 'dark', 'light'].includes(backup.appearance)) {
    throw new Error(`Invalid appearance: ${backup.appearance}`);
  }
  if (backup.timeZoneID !== undefined && !isValidTimeZone(backup.timeZoneID)) {
    throw new Error(`Invalid timeZoneID: ${backup.timeZoneID}`);
  }
  for (const item of backup.items) {
    const valid = CivilDay.parseISO(
      `${String(item.date.year).padStart(4, '0')}-${String(item.date.month).padStart(2, '0')}-${String(item.date.day).padStart(2, '0')}`,
    );
    if (!valid || item.title.trim().length === 0) {
      throw new Error(`Invalid agenda item: ${item.id}`);
    }
  }
}

export function applyLocalBackup(backup: LocalBackup, target: OptionsState): OptionsState {
  validateLocalBackup(backup);
  return {
    ...target,
    language: backup.language as OptionsState['language'],
    appearance: backup.appearance as OptionsState['appearance'],
    persianPrimary: backup.persianPrimary,
    secondary: backup.secondary,
    menuBarDateFormat: backup.menuBarDateFormat ?? target.menuBarDateFormat,
    menuBarShowTime: backup.menuBarShowTime ?? target.menuBarShowTime,
    menuBarShowAMPM: backup.menuBarShowAMPM ?? target.menuBarShowAMPM,
    menuBarUse24HourTime: backup.menuBarUse24HourTime ?? target.menuBarUse24HourTime,
    menuBarAgendaIndicator: backup.menuBarAgendaIndicator ?? target.menuBarAgendaIndicator,
    countdownColor: backup.countdownColor ?? target.countdownColor,
    darkCountdownCard: backup.darkCountdownCard ?? target.darkCountdownCard,
    darkMonthGrid: backup.darkMonthGrid ?? target.darkMonthGrid,
    keepPopupOpen: backup.keepPopupOpen ?? target.keepPopupOpen,
    crossOutPastDays: backup.crossOutPastDays ?? target.crossOutPastDays,
    timeZoneID: backup.timeZoneID ?? (backup.tehran ? 'Asia/Tehran' : SYSTEM_TIMEZONE_ID),
    names: backup.names,
    religious: backup.religious,
    cultural: backup.cultural,
    professions: backup.professions ?? target.professions,
    international: backup.international ?? target.international,
    followRegion: backup.followRegion,
    us: backup.us,
    ca: backup.ca,
    widgetStyle: backup.widgetStyle ? { ...backup.widgetStyle } : target.widgetStyle,
  };
}

function formatUtcIcsStamp(date: Date): string {
  const iso = date.toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ
  return iso.slice(0, 19).replace(/[-:]/g, '') + 'Z';
}

export function exportEventsICS(items: readonly AgendaItem[], defaultSkip = false, now = new Date()): string {
  const stamp = formatUtcIcsStamp(now);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DalCalendar//EN', 'CALSCALE:GREGORIAN'];
  for (const item of items) {
    if (item.kind !== 'event') continue;
    const title = item.title
      .replace(/\\/g, '\\\\')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
    const day = CivilDay.fromJSON(item.date);
    lines.push('BEGIN:VEVENT', `UID:${item.id}@local.persiancalendar`, `DTSTAMP:${stamp}`);
    if (item.startMs !== undefined) {
      lines.push(`DTSTART:${formatUtcIcsStamp(new Date(item.startMs))}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${day.iso.replace(/-/g, '')}`);
    }
    if (item.rule && item.rule.unit !== 'none') {
      const parts = [`FREQ=${item.rule.unit.toUpperCase()}`];
      const skip = item.rule.missing === 'skip' || (item.rule.missing === 'settings' && defaultSkip);
      if ((item.rule.unit === 'monthly' || item.rule.unit === 'yearly') && item.rule.persian) {
        parts.push('RSCALE=PERSIAN');
        parts.push(`SKIP=${skip ? 'OMIT' : 'BACKWARD'}`);
      }
      if (item.rule.through) {
        const last = CivilDay.fromJSON(item.rule.through);
        if (item.startMs === undefined) {
          parts.push(`UNTIL=${last.iso.replace(/-/g, '')}`);
        } else {
          const zone = resolveTimeZone(item.rule.zoneID);
          const nextMidnight = zonedDateTimeMs(last.adding(1), 0, 0, zone);
          parts.push(`UNTIL=${formatUtcIcsStamp(new Date(nextMidnight - 1000))}`);
        }
      }
      lines.push(`RRULE:${parts.join(';')}`);
    }
    lines.push(`SUMMARY:${title}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function formatMenuBarTime(
  options: Pick<OptionsState, 'timeZoneID' | 'menuBarShowAMPM' | 'menuBarUse24HourTime'>,
  fa: boolean,
  now = new Date(),
): string {
  const tz = resolveTimeZone(options.timeZoneID);
  const { hour, minute } = clockInZone(now.getTime(), tz);
  const minStr = String(minute).padStart(2, '0');
  let raw: string;
  if (options.menuBarUse24HourTime) {
    raw = `${String(hour).padStart(2, '0')}:${minStr}`;
  } else if (options.menuBarShowAMPM) {
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const ampm = fa ? (hour < 12 ? 'ق.ظ' : 'ب.ظ') : hour < 12 ? 'AM' : 'PM';
    raw = `${h12}:${minStr} ${ampm}`;
  } else {
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    raw = `${h12}:${minStr}`;
  }
  return fa ? raw.replace(/\d/g, (d) => digits(Number(d))) : raw;
}

export function formatMenuBarDisplay(
  options: Pick<
    OptionsState,
    | 'persianPrimary'
    | 'menuBarDateFormat'
    | 'menuBarShowTime'
    | 'menuBarShowAMPM'
    | 'menuBarUse24HourTime'
    | 'timeZoneID'
  >,
  fa: boolean,
  now = new Date(),
): string {
  const tz = resolveTimeZone(options.timeZoneID);
  const today = CivilDay.fromDate(now, tz);
  const primary: CalendarKind = options.persianPrimary ? 'persian' : 'gregorian';
  const datePart = formatMenuBarDate(today, primary, options.menuBarDateFormat, fa);
  if (!options.menuBarShowTime) return datePart;
  const timePart = formatMenuBarTime(options, fa, now);
  return `\u2068${datePart}\u2069   \u2068${timePart}\u2069`;
}

export const FastTimeInput = {
  hourRows(afternoon: boolean): number[][] {
    return afternoon
      ? [[12, 13, 14, 15, 16, 17], [18, 19, 20, 21, 22, 23]]
      : [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11]];
  },
  parseHour(raw: string): number | null {
    const cleaned = normalizeAsciiDigits(raw).replace(/\D/g, '');
    if (!cleaned) return null;
    const value = Number.parseInt(cleaned, 10);
    return Math.min(Math.max(value, 0), 23);
  },
  parseMinute(raw: string): number | null {
    const cleaned = normalizeAsciiDigits(raw).replace(/\D/g, '');
    if (!cleaned) return null;
    const value = Number.parseInt(cleaned, 10);
    return Math.min(Math.max(value, 0), 59);
  },
};
