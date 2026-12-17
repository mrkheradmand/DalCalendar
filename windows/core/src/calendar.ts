import observancesData from '../data/observances.json' with { type: 'json' };
import hijriOfficialData from '../data/hijri-official.json' with { type: 'json' };
import regionalHolidaysData from '../data/regional-holidays.json' with { type: 'json' };

export type CalendarKind = 'persian' | 'gregorian';

export type MenuBarDateFormat =
  | 'day'
  | 'monthDay'
  | 'yearMonthDay'
  | 'weekdayDay'
  | 'weekdayMonthDay'
  | 'fullDate'
  | 'bothCalendars'
  | 'usYearMonthDay'
  | 'usMonthDay'
  | 'usWeekdayMonthDay'
  | 'ukDayMonthYear'
  | 'isoYearMonthDay'
  | 'caMonthDayYear';

export const MENU_BAR_DATE_FORMATS: readonly MenuBarDateFormat[] = [
  'day',
  'monthDay',
  'yearMonthDay',
  'weekdayDay',
  'weekdayMonthDay',
  'fullDate',
  'bothCalendars',
  'usYearMonthDay',
  'usMonthDay',
  'usWeekdayMonthDay',
  'ukDayMonthYear',
  'isoYearMonthDay',
  'caMonthDayYear',
];

export function availableMenuBarDateFormats(primary: CalendarKind): readonly MenuBarDateFormat[] {
  if (primary !== 'persian') return MENU_BAR_DATE_FORMATS;
  const hidden = new Set<MenuBarDateFormat>([
    'usYearMonthDay',
    'usWeekdayMonthDay',
    'ukDayMonthYear',
    'caMonthDayYear',
  ]);
  return MENU_BAR_DATE_FORMATS.filter((f) => !hidden.has(f));
}

export type OccasionCategory = 'cultural' | 'religious' | 'professions' | 'international';

export interface CivilDayData {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface CalendarParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  /** 1 = Sunday ... 7 = Saturday (matches Foundation Calendar weekday). */
  readonly weekday: number;
}

export interface YearProgress {
  readonly fraction: number;
  readonly remaining: number;
}

export interface IranianHijriDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly monthLength: number;
  readonly estimated: boolean;
}

export type ObservanceSchedule =
  | { readonly type: 'solar'; readonly month: number; readonly day: number }
  | { readonly type: 'solarWeekday'; readonly month: number; readonly weekday: number; readonly ordinal: number }
  | { readonly type: 'chaharshanbeSuri' }
  | { readonly type: 'lunar'; readonly month: number; readonly day: number }
  | { readonly type: 'lunarMonthEnd'; readonly month: number }
  | { readonly type: 'lunarLastWeekday'; readonly month: number; readonly weekday: number }
  | { readonly type: 'gregorian'; readonly month: number; readonly day: number };

export interface ObservanceRecord {
  readonly schedule: ObservanceSchedule;
  readonly fa: string;
  readonly en: string;
  readonly category: OccasionCategory;
  readonly holiday: boolean;
}

export interface Occasion {
  readonly fa: string;
  readonly en: string;
  readonly category: OccasionCategory;
  readonly holiday: boolean;
  readonly estimated: boolean;
}

export interface RegionalHoliday {
  readonly region: string;
  readonly fa: string;
  readonly en: string;
}

export const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const WESTERN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const PERSIAN_WEEKDAYS = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
  'شنبه',
] as const;

const WESTERN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'] as const;
const MS_PER_DAY = 86_400_000;

const persianFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  weekday: 'short',
});

const islamicCivilFormatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-civil', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

const persianPartsCache = new Map<string, CalendarParts>();
const islamicPartsCache = new Map<string, { year: number; month: number; day: number }>();

function extractNumericParts(
  formatter: Intl.DateTimeFormat,
  date: Date,
): { year: number; month: number; day: number } {
  let year = 0;
  let month = 0;
  let day = 0;
  for (const part of formatter.formatToParts(date)) {
    if (part.type === 'year') year = Number(part.value);
    else if (part.type === 'month') month = Number(part.value);
    else if (part.type === 'day') day = Number(part.value);
  }
  return { year, month, day };
}

export function digits(value: number): string {
  return String(value).replace(/\d/g, (ch) => PERSIAN_DIGITS[Number(ch)] ?? ch);
}

export function normalizeAsciiDigits(raw: string): string {
  let out = '';
  for (const ch of raw) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x30 && code <= 0x39) {
      out += ch;
    } else if (code >= 0x06f0 && code <= 0x06f9) {
      out += String.fromCodePoint(code - 0x06f0 + 0x30);
    } else if (code >= 0x0660 && code <= 0x0669) {
      out += String.fromCodePoint(code - 0x0660 + 0x30);
    } else {
      out += ch;
    }
  }
  return out;
}

export class CivilDay implements CivilDayData {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly iso: string;

  constructor(year: number, month: number, day: number) {
    this.year = year;
    this.month = month;
    this.day = day;
    this.iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  static fromJSON(raw: CivilDayData | string): CivilDay {
    if (typeof raw === 'string') {
      const parsed = CivilDay.parseISO(raw);
      if (!parsed) throw new Error(`Invalid CivilDay ISO string: ${raw}`);
      return parsed;
    }
    return new CivilDay(raw.year, raw.month, raw.day);
  }

  static parseISO(iso: string): CivilDay | null {
    const m = iso.trim().match(/^(\d{1,4})-(\d{1,2})-(\d{1,2})$/);
    if (!m) return null;
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const candidate = new CivilDay(year, month, day);
    const roundTrip = CivilDay.fromNoonMs(candidate.noonMs);
    return roundTrip.iso === candidate.iso ? candidate : null;
  }

  static fromNoonMs(ms: number): CivilDay {
    const d = new Date(ms);
    return new CivilDay(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  static fromDate(date: Date, timeZone?: string): CivilDay {
    if (!timeZone || timeZone === 'UTC') {
      if (!timeZone) {
        return new CivilDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
      }
      return new CivilDay(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
    }
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const p = extractNumericParts(fmt, date);
    return new CivilDay(p.year, p.month, p.day);
  }

  static fromCalendarParts(kind: CalendarKind, year: number, month: number, day: number): CivilDay | null {
    if (kind === 'gregorian') {
      const candidate = new CivilDay(year, month, day);
      return CivilDay.fromNoonMs(candidate.noonMs).iso === candidate.iso ? candidate : null;
    }
    if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return null;
    // Fast initial estimate: 1 Farvardin Y ≈ March 21 of (Y + 621), plus month/day offset
    const approxGregYear = year + 621;
    const monthOffsetDays = month <= 6 ? (month - 1) * 31 : 186 + (month - 7) * 30;
    let cursor = new CivilDay(approxGregYear, 3, 21).adding(monthOffsetDays + (day - 1));
    for (let iter = 0; iter < 6; iter++) {
      const p = cursor.parts('persian');
      if (p.year === year && p.month === month && p.day === day) return cursor;
      const diff = (year - p.year) * 365 + (month - p.month) * 30 + (day - p.day);
      if (diff === 0) break;
      cursor = cursor.adding(diff);
    }
    // Fine scan within ±3 days if estimate landed nearby
    for (let delta = -3; delta <= 3; delta++) {
      const test = cursor.adding(delta);
      const p = test.parts('persian');
      if (p.year === year && p.month === month && p.day === day) return test;
    }
    return null;
  }

  static parseInput(raw: string, kind: CalendarKind): CivilDay | null {
    const cleaned = normalizeAsciiDigits(raw).trim();
    const parts = cleaned.split(/[\/.\-]/).map((s) => s.trim());
    if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
    const [y, m, d] = parts.map(Number) as [number, number, number];
    return CivilDay.fromCalendarParts(kind, y, m, d);
  }

  get noonMs(): number {
    const ms = Date.UTC(this.year, this.month - 1, this.day, 12, 0, 0, 0);
    // Date.UTC treats 0..99 as 1900+y; force full year for years < 100
    if (this.year < 100) {
      const d = new Date(ms);
      d.setUTCFullYear(this.year);
      return d.getTime();
    }
    return ms;
  }

  get noonDate(): Date {
    return new Date(this.noonMs);
  }

  equals(other: CivilDay | CivilDayData): boolean {
    return this.year === other.year && this.month === other.month && this.day === other.day;
  }

  compareTo(other: CivilDay | CivilDayData): number {
    if (this.year !== other.year) return this.year - other.year;
    if (this.month !== other.month) return this.month - other.month;
    return this.day - other.day;
  }

  adding(days: number): CivilDay {
    if (days === 0) return this;
    return CivilDay.fromNoonMs(this.noonMs + days * MS_PER_DAY);
  }

  daysBetween(other: CivilDay): number {
    return Math.round((other.noonMs - this.noonMs) / MS_PER_DAY);
  }

  parts(kind: CalendarKind): CalendarParts {
    const weekday = new Date(this.noonMs).getUTCDay() + 1; // 1 = Sun .. 7 = Sat
    if (kind === 'gregorian') {
      return { year: this.year, month: this.month, day: this.day, weekday };
    }
    const cached = persianPartsCache.get(this.iso);
    if (cached) return cached;
    const p = extractNumericParts(persianFormatter, new Date(this.noonMs));
    const result: CalendarParts = { ...p, weekday };
    persianPartsCache.set(this.iso, result);
    return result;
  }

  monthLength(kind: CalendarKind): number {
    if (kind === 'gregorian') {
      return new Date(Date.UTC(this.year, this.month, 0)).getUTCDate();
    }
    const p = this.parts('persian');
    if (p.month <= 6) return 31;
    if (p.month <= 11) return 30;
    const nextMonthStart = this.monthStart('persian').adding(30);
    return nextMonthStart.parts('persian').month === 12 ? 30 : 29;
  }

  monthStart(kind: CalendarKind): CivilDay {
    return this.adding(1 - this.parts(kind).day);
  }

  moveMonth(offset: number, kind: CalendarKind): CivilDay {
    const start = this.monthStart(kind);
    if (offset === 0) return start;
    const p = start.parts(kind);
    const zeroBasedMonth = p.year * 12 + (p.month - 1) + offset;
    const targetYear = Math.floor(zeroBasedMonth / 12);
    const targetMonth = ((zeroBasedMonth % 12) + 12) % 12 + 1;
    return CivilDay.fromCalendarParts(kind, targetYear, targetMonth, 1) ?? start;
  }

  grid(kind: CalendarKind): CivilDay[] {
    const first = this.monthStart(kind);
    const wd = first.parts(kind).weekday;
    const lead = kind === 'persian' ? wd % 7 : (wd + 5) % 7;
    const count = this.monthLength(kind);
    const totalCells = Math.floor((count + lead + 6) / 7) * 7;
    const cells: CivilDay[] = [];
    for (let i = 0; i < totalCells; i++) {
      cells.push(first.adding(i - lead));
    }
    return cells;
  }

  todayLabel(kind: CalendarKind, locale = 'en-US'): string {
    const p = this.parts(kind);
    if (kind === 'persian') {
      return `${PERSIAN_WEEKDAYS[p.weekday - 1]} ${digits(p.day)} ${heading(this, kind)}`;
    }
    const fmt = new Intl.DateTimeFormat(locale, {
      timeZone: 'UTC',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return fmt.format(this.noonDate);
  }

  yearProgress(kind: CalendarKind): YearProgress {
    const p = this.parts(kind);
    const yearStart = CivilDay.fromCalendarParts(kind, p.year, 1, 1)!;
    const nextYearStart = CivilDay.fromCalendarParts(kind, p.year + 1, 1, 1)!;
    const totalDays = yearStart.daysBetween(nextYearStart);
    const elapsed = yearStart.daysBetween(this);
    return {
      fraction: elapsed / totalDays,
      remaining: totalDays - elapsed,
    };
  }
}

export function heading(day: CivilDay, kind: CalendarKind): string {
  const p = day.parts(kind);
  if (kind === 'persian') {
    return `${PERSIAN_MONTHS[p.month - 1]} ${digits(p.year)}`;
  }
  return `${WESTERN_MONTHS[p.month - 1]} ${p.year}`;
}

export function subtitle(day: CivilDay, primary: CalendarKind): string {
  const first = day.monthStart(primary);
  const last = day.moveMonth(1, primary).adding(-1);
  const kind: CalendarKind = primary === 'persian' ? 'gregorian' : 'persian';
  const a = first.parts(kind);
  const b = last.parts(kind);
  const names = kind === 'gregorian' ? WESTERN_MONTHS : PERSIAN_MONTHS;
  const formatYear = kind === 'gregorian' ? (y: number) => String(y) : digits;
  if (a.year !== b.year) {
    return `${heading(first, kind)} - ${heading(last, kind)}`;
  }
  return `${names[a.month - 1]} - ${names[b.month - 1]} ${formatYear(b.year)}`;
}

const EN_PERSIAN_MONTHS = [
  'Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar',
  'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand',
] as const;

const EN_FULL_WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
] as const;

function localizedDigits(ascii: string, persian: boolean): string {
  if (!persian) return ascii;
  return ascii.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]!);
}

function localizedMonthName(month: number, calendar: CalendarKind, fa: boolean): string {
  if (calendar === 'persian') {
    return fa ? PERSIAN_MONTHS[month - 1]! : EN_PERSIAN_MONTHS[month - 1]!;
  }
  return WESTERN_MONTHS[month - 1]!;
}

function monthAndDay(date: CivilDay, calendar: CalendarKind, fa: boolean): string {
  const p = date.parts(calendar);
  const d = fa ? digits(p.day) : String(p.day);
  const m = localizedMonthName(p.month, calendar, fa);
  return fa ? `${d} ${m}` : `${m} ${d}`;
}

export function formatMenuBarDate(
  date: CivilDay,
  primary: CalendarKind,
  format: MenuBarDateFormat,
  persian?: boolean,
): string {
  const isPersianCal = primary === 'persian';
  const fa = persian ?? isPersianCal;
  const parts = date.parts(primary);
  const dayStr = fa ? digits(parts.day) : String(parts.day);

  switch (format) {
    case 'day':
      return dayStr;
    case 'monthDay':
      return monthAndDay(date, primary, fa);
    case 'yearMonthDay': {
      const ascii = `${String(parts.year).padStart(4, '0')}/${String(parts.month).padStart(2, '0')}/${String(parts.day).padStart(2, '0')}`;
      return localizedDigits(ascii, fa);
    }
    case 'weekdayDay':
    case 'weekdayMonthDay': {
      const weekdays = fa ? PERSIAN_WEEKDAYS : WESTERN_WEEKDAYS;
      const weekday = weekdays[parts.weekday - 1]!;
      const detail = format === 'weekdayDay' ? dayStr : monthAndDay(date, primary, fa);
      return `${weekday} ${detail}`;
    }
    case 'fullDate': {
      if (primary === 'persian' && !fa) {
        const weekday = EN_FULL_WEEKDAYS[parts.weekday - 1]!;
        const month = localizedMonthName(parts.month, 'persian', false);
        return `${weekday} ${dayStr} ${month} ${parts.year}`;
      }
      return date.todayLabel(primary, fa ? 'fa-IR' : 'en-US');
    }
    case 'bothCalendars': {
      const secondary: CalendarKind = isPersianCal ? 'gregorian' : 'persian';
      return `${monthAndDay(date, primary, fa)} · ${monthAndDay(date, secondary, fa)}`;
    }
    case 'usYearMonthDay': {
      const ascii = `${String(parts.month).padStart(2, '0')}/${String(parts.day).padStart(2, '0')}/${String(parts.year).padStart(4, '0')}`;
      return localizedDigits(ascii, fa);
    }
    case 'usMonthDay': {
      const ascii = `${String(parts.month).padStart(2, '0')}/${String(parts.day).padStart(2, '0')}`;
      return localizedDigits(ascii, fa);
    }
    case 'usWeekdayMonthDay': {
      const weekdays = fa ? PERSIAN_WEEKDAYS : WESTERN_WEEKDAYS;
      const weekday = weekdays[parts.weekday - 1]!;
      const month = localizedMonthName(parts.month, primary, fa);
      return `${weekday}, ${month} ${dayStr}`;
    }
    case 'ukDayMonthYear': {
      const ascii = `${String(parts.day).padStart(2, '0')}/${String(parts.month).padStart(2, '0')}/${String(parts.year).padStart(4, '0')}`;
      return localizedDigits(ascii, fa);
    }
    case 'isoYearMonthDay': {
      const ascii = `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
      return localizedDigits(ascii, fa);
    }
    case 'caMonthDayYear': {
      const month = localizedMonthName(parts.month, primary, fa);
      const yearStr = fa ? digits(parts.year) : String(parts.year);
      return `${month} ${dayStr}, ${yearStr}`;
    }
  }
}

const HIJRI_ANCHOR = new CivilDay(
  hijriOfficialData.anchor.year,
  hijriOfficialData.anchor.month,
  hijriOfficialData.anchor.day,
);
const HIJRI_CONFIRMED_START = new CivilDay(
  hijriOfficialData.confirmedStart.year,
  hijriOfficialData.confirmedStart.month,
  hijriOfficialData.confirmedStart.day,
);
const HIJRI_CONFIRMED_END = new CivilDay(
  hijriOfficialData.confirmedEnd.year,
  hijriOfficialData.confirmedEnd.month,
  hijriOfficialData.confirmedEnd.day,
);

function islamicCivilParts(day: CivilDay): { year: number; month: number; day: number } {
  const cached = islamicPartsCache.get(day.iso);
  if (cached) return cached;
  const p = extractNumericParts(islamicCivilFormatter, day.noonDate);
  islamicPartsCache.set(day.iso, p);
  return p;
}

export function getIranianHijriDate(day: CivilDay): IranianHijriDate {
  if (day.compareTo(HIJRI_CONFIRMED_START) >= 0 && day.compareTo(HIJRI_CONFIRMED_END) <= 0) {
    let remaining = HIJRI_ANCHOR.daysBetween(day);
    let y = hijriOfficialData.anchorYear;
    let m = hijriOfficialData.anchorMonth;
    for (const length of hijriOfficialData.officialMonthLengths) {
      if (remaining < length) {
        return {
          year: y,
          month: m,
          day: remaining + 1,
          monthLength: length,
          estimated: false,
        };
      }
      remaining -= length;
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
  }

  const parts = islamicCivilParts(day);
  // Determine tabular Islamic civil month length (29 or 30) by checking day 30 of this Hijri month
  const day30Candidate = day.adding(30 - parts.day);
  const day30Parts = islamicCivilParts(day30Candidate);
  const monthLength = day30Parts.month === parts.month && day30Parts.year === parts.year ? 30 : 29;
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    monthLength,
    estimated: true,
  };
}

const OBSERVANCES: readonly ObservanceRecord[] = observancesData as readonly ObservanceRecord[];

function observanceMatches(
  schedule: ObservanceSchedule,
  day: CivilDay,
  persian: CalendarParts,
  lunar: IranianHijriDate,
): { matched: boolean; estimated: boolean } {
  switch (schedule.type) {
    case 'solar':
      return { matched: persian.month === schedule.month && persian.day === schedule.day, estimated: false };
    case 'solarWeekday': {
      if (persian.month !== schedule.month || persian.weekday !== schedule.weekday) {
        return { matched: false, estimated: false };
      }
      if (schedule.ordinal > 0) {
        return { matched: Math.floor((persian.day - 1) / 7) + 1 === schedule.ordinal, estimated: false };
      }
      return { matched: day.adding(7).parts('persian').month !== schedule.month, estimated: false };
    }
    case 'chaharshanbeSuri': {
      if (persian.month !== 12) return { matched: false, estimated: false };
      const next = day.adding(1).parts('persian');
      const weekAfterNext = day.adding(8).parts('persian');
      return {
        matched: next.month === 12 && next.weekday === 4 && weekAfterNext.month !== 12,
        estimated: false,
      };
    }
    case 'lunar':
      return { matched: lunar.month === schedule.month && lunar.day === schedule.day, estimated: lunar.estimated };
    case 'lunarMonthEnd':
      return {
        matched: lunar.month === schedule.month && lunar.day === lunar.monthLength,
        estimated: lunar.estimated,
      };
    case 'lunarLastWeekday':
      return {
        matched:
          lunar.month === schedule.month &&
          persian.weekday === schedule.weekday &&
          lunar.day + 7 > lunar.monthLength,
        estimated: lunar.estimated,
      };
    case 'gregorian':
      return { matched: day.month === schedule.month && day.day === schedule.day, estimated: false };
  }
}

export function occasions(day: CivilDay): Occasion[] {
  const persian = day.parts('persian');
  const lunar = getIranianHijriDate(day);
  const holidays: Occasion[] = [];
  const observances: Occasion[] = [];

  for (const record of OBSERVANCES) {
    const result = observanceMatches(record.schedule, day, persian, lunar);
    if (!result.matched) continue;
    const item: Occasion = {
      fa: record.fa,
      en: record.en,
      category: record.category,
      holiday: record.holiday,
      estimated: result.estimated,
    };
    if (record.holiday) holidays.push(item);
    else observances.push(item);
  }
  return [...holidays, ...observances];
}

export function regionalHolidays(day: CivilDay, regions: ReadonlySet<string>): RegionalHoliday[] {
  const yearMap = (regionalHolidaysData.years as Record<string, Record<string, Record<string, { fa: string; en: string }>>>)[
    String(day.year)
  ];
  if (!yearMap) return [];
  const key = `${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}`;
  const results: RegionalHoliday[] = [];
  for (const region of ['US', 'CA'] as const) {
    if (!regions.has(region)) continue;
    const entry = yearMap[region]?.[key];
    if (entry) {
      results.push({ region, fa: entry.fa, en: entry.en });
    }
  }
  return results;
}
