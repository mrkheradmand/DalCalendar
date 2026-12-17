import {
  CivilDay,
  countdownColorRGB,
  digits,
  getIranianHijriDate,
  occasions,
  PERSIAN_MONTHS,
  PERSIAN_WEEKDAYS,
  regionalHolidays,
  rgbaToCss,
  snapshotShowsOccasion,
  timeZoneOffsetLabel,
  WESTERN_MONTHS,
  type CalendarKind,
  type ColorScheme,
  type CountdownColorId,
  type WidgetSnapshot,
  type WidgetStyleConfig,
} from '@dal/core';

export interface ResolvedWidgetTheme {
  scheme: ColorScheme;
  accent: string;
  accentBar: string;
  background: string;
  border: string;
  cardFill: string;
  cardStroke: string;
  pillFill: string;
  divider: string;
  holiday: string;
  eventDot: string;
  taskDot: string;
  overdueTint: string;
  todayRingFill: string;
  todayRingStroke: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  controlBg: string;
  controlText: string;
}

export function resolveWidgetTheme(
  style: WidgetStyleConfig,
  systemDark: boolean,
  fallbackColor: CountdownColorId,
): ResolvedWidgetTheme {
  const forcesDark = style.preset === 'midnight' || style.preset === 'obsidian';
  const systemScheme: ColorScheme = systemDark ? 'dark' : 'light';
  const scheme: ColorScheme =
    forcesDark && style.appearance === 'system'
      ? 'dark'
      : style.appearance === 'system'
        ? systemScheme
        : style.appearance;

  const isDark = scheme === 'dark';
  const accentId = style.useCustomAccent ? style.customAccentColor : fallbackColor;
  const accent = rgbaToCss(countdownColorRGB(accentId, scheme, !isDark));
  const accentBarRgb = countdownColorRGB(accentId, scheme, false);
  const accentBar = rgbaToCss(accentBarRgb);
  const accentBarRgba = (a: number) => rgbaToCss({ ...accentBarRgb, a });

  const lift = style.cardContrast === 'subtle' ? 0.62 : style.cardContrast === 'elevated' ? 1.48 : 1.0;
  const mult = style.cardContrast === 'subtle' ? 0.55 : style.cardContrast === 'elevated' ? 1.85 : 1.0;

  let background = '';
  switch (style.preset) {
    case 'system':
      background = isDark ? 'rgba(28, 31, 38, 0.90)' : 'rgba(245, 247, 252, 0.94)';
      break;
    case 'midnight':
      background = isDark
        ? 'linear-gradient(135deg, rgb(15, 26, 51), rgb(23, 36, 69))'
        : 'linear-gradient(135deg, rgb(230, 240, 252), rgb(214, 230, 250))';
      break;
    case 'obsidian':
      background = isDark ? 'rgb(13, 14, 17)' : 'rgb(240, 241, 244)';
      break;
    case 'tinted':
      background = isDark
        ? `linear-gradient(135deg, ${accentBarRgba(0.28)}, ${accentBarRgba(0.10)}), rgb(23, 26, 33)`
        : `linear-gradient(135deg, ${accentBarRgba(0.18)}, ${accentBarRgba(0.06)}), rgb(247, 249, 252)`;
      break;
    case 'warmPaper':
      background = isDark
        ? 'linear-gradient(135deg, rgb(41, 36, 31), rgb(31, 27, 24))'
        : 'linear-gradient(135deg, rgb(251, 246, 237), rgb(244, 236, 223))';
      break;
    case 'aurora':
      background = isDark
        ? `linear-gradient(135deg, ${accentBarRgba(0.32)}, rgba(107, 61, 184, 0.24), rgba(15, 143, 148, 0.20)), rgb(20, 23, 36)`
        : `linear-gradient(135deg, ${accentBarRgba(0.20)}, rgba(140, 92, 217, 0.14), rgba(31, 173, 179, 0.12)), rgb(245, 247, 254)`;
      break;
  }

  let cardFill: string;
  if (isDark) {
    switch (style.preset) {
      case 'midnight':
        cardFill = `rgba(143, 184, 255, ${Math.min(0.19, 0.085 * lift).toFixed(3)})`;
        break;
      case 'tinted':
        cardFill = accentBarRgba(Math.min(0.22, 0.11 * lift));
        break;
      case 'warmPaper':
        cardFill = `rgba(255, 240, 214, ${Math.min(0.18, 0.08 * lift).toFixed(3)})`;
        break;
      default:
        cardFill = `rgba(255, 255, 255, ${Math.min(0.18, 0.07 * lift).toFixed(3)})`;
        break;
    }
  } else {
    switch (style.preset) {
      case 'midnight':
        cardFill = `rgba(237, 245, 255, ${Math.min(0.88, 0.65 * lift).toFixed(3)})`;
        break;
      case 'warmPaper':
        cardFill = `rgba(255, 251, 244, ${Math.min(0.92, 0.70 * lift).toFixed(3)})`;
        break;
      default:
        cardFill = `rgba(255, 255, 255, ${Math.min(0.86, 0.56 * lift).toFixed(3)})`;
        break;
    }
  }

  const cardStroke = isDark
    ? style.preset === 'midnight'
      ? `rgba(148, 191, 255, ${Math.min(0.32, 0.15 * mult).toFixed(3)})`
      : style.preset === 'tinted'
        ? accentBarRgba(Math.min(0.36, 0.18 * mult))
        : `rgba(255, 255, 255, ${Math.min(0.28, 0.10 * mult).toFixed(3)})`
    : style.preset === 'tinted'
      ? accentBarRgba(Math.min(0.28, 0.14 * mult))
      : `rgba(0, 0, 0, ${Math.min(0.20, 0.07 * mult).toFixed(3)})`;

  let holiday = '';
  switch (style.holidayTone) {
    case 'red':
      holiday = isDark ? '#FF5252' : '#DC2626';
      break;
    case 'coral':
      holiday = isDark ? 'rgb(255, 122, 115)' : 'rgb(217, 69, 66)';
      break;
    case 'amber':
      holiday = isDark ? 'rgb(252, 194, 71)' : 'rgb(199, 125, 10)';
      break;
    case 'accent':
      holiday = accent;
      break;
  }

  return {
    scheme,
    accent,
    accentBar,
    background,
    border: isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.10)',
    cardFill,
    cardStroke,
    pillFill: isDark
      ? `rgba(255, 255, 255, ${Math.min(0.22, 0.11 * lift).toFixed(3)})`
      : `rgba(0, 0, 0, ${Math.min(0.14, 0.065 * lift).toFixed(3)})`,
    divider: isDark
      ? `rgba(255, 255, 255, ${Math.min(0.24, 0.12 * lift).toFixed(3)})`
      : `rgba(0, 0, 0, ${Math.min(0.18, 0.09 * lift).toFixed(3)})`,
    holiday,
    eventDot: 'rgb(0, 135, 255)',
    taskDot: 'rgb(255, 173, 36)',
    overdueTint: 'rgb(217, 120, 5)',
    todayRingFill: isDark ? 'rgba(250, 212, 102, 0.28)' : 'rgba(250, 212, 102, 0.65)',
    todayRingStroke: 'rgb(224, 166, 26)',
    textPrimary: isDark ? '#F4F6FA' : '#111827',
    textSecondary: isDark ? 'rgba(244, 246, 250, 0.68)' : 'rgba(17, 24, 39, 0.65)',
    textMuted: isDark ? 'rgba(244, 246, 250, 0.42)' : 'rgba(17, 24, 39, 0.36)',
    controlBg: isDark ? '#232733' : '#FFFFFF',
    controlText: isDark ? '#F4F6FA' : '#111827',
  };
}

export function selectControlStyle(theme: Pick<ResolvedWidgetTheme, 'scheme' | 'cardStroke' | 'controlBg' | 'controlText'>): {
  padding: string;
  borderRadius: number;
  border: string;
  backgroundColor: string;
  color: string;
  fontSize: number;
  colorScheme: 'light' | 'dark';
} {
  return {
    padding: '5px 9px',
    borderRadius: 8,
    border: `1px solid ${theme.cardStroke}`,
    backgroundColor: theme.controlBg,
    color: theme.controlText,
    fontSize: 12,
    colorScheme: theme.scheme,
  };
}

const EN_FULL_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;
const EN_SHORT_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const EN_FULL_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const HIJRI_FA_MONTHS = [
  'محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذیقعده', 'ذیحجه',
] as const;
const HIJRI_EN_MONTHS = [
  'Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Jumada I', 'Jumada II',
  'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah',
] as const;

export const WidgetDateHelper = {
  num(value: number, fa: boolean): string {
    return fa ? digits(value) : String(value);
  },

  dayString(day: CivilDay, kind: CalendarKind, fa: boolean): string {
    const d = day.parts(kind).day;
    return kind === 'persian' ? digits(d) : String(d);
  },

  weekdayName(day: CivilDay, fa: boolean, short = false): string {
    const wd = day.parts('gregorian').weekday;
    const idx = Math.max(0, Math.min(6, wd - 1));
    if (fa) return PERSIAN_WEEKDAYS[idx]!;
    return short ? EN_SHORT_WEEK[idx]! : EN_FULL_WEEK[idx]!;
  },

  monthYearTitle(day: CivilDay, kind: CalendarKind): string {
    const p = day.parts(kind);
    if (kind === 'persian') return `${PERSIAN_MONTHS[p.month - 1]} ${digits(p.year)}`;
    return `${EN_FULL_MONTHS[p.month - 1]} ${p.year}`;
  },

  dayMonthYearTitle(day: CivilDay, kind: CalendarKind): string {
    const p = day.parts(kind);
    if (kind === 'persian') return `${digits(p.day)} ${PERSIAN_MONTHS[p.month - 1]} ${digits(p.year)}`;
    return `${WESTERN_MONTHS[p.month - 1]} ${p.day}, ${p.year}`;
  },

  dayMonthShort(day: CivilDay, kind: CalendarKind): string {
    const p = day.parts(kind);
    if (kind === 'persian') return `${digits(p.day)} ${PERSIAN_MONTHS[p.month - 1]}`;
    return `${WESTERN_MONTHS[p.month - 1]} ${p.day}`;
  },

  fullHeaderDate(day: CivilDay, kind: CalendarKind, fa: boolean): string {
    if (kind === 'persian') {
      return `${this.weekdayName(day, true)} ${this.dayMonthYearTitle(day, 'persian')}`;
    }
    return `${this.weekdayName(day, false, true)}, ${this.dayMonthYearTitle(day, 'gregorian')}`;
  },

  secondaryDate(day: CivilDay, primary: CalendarKind): string {
    return this.dayMonthYearTitle(day, primary === 'persian' ? 'gregorian' : 'persian');
  },

  hijriDateTitle(day: CivilDay, fa: boolean): string {
    const h = getIranianHijriDate(day);
    const idx = Math.max(0, Math.min(11, h.month - 1));
    if (fa) return `${digits(h.day)} ${HIJRI_FA_MONTHS[idx]} ${digits(h.year)}`;
    return `${h.day} ${HIJRI_EN_MONTHS[idx]} ${h.year}`;
  },

  clockParts(date: Date, timeZone: string): { hour: number; minute: number; second: number } {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const map = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
    return {
      hour: Number(map.hour === '24' ? '0' : map.hour),
      minute: Number(map.minute),
      second: Number(map.second),
    };
  },

  clockString(date: Date, timeZone: string, fa: boolean): string {
    const { hour, minute } = this.clockParts(date, timeZone);
    const ascii = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    return fa ? ascii.replace(/\d/g, (d) => digits(Number(d))) : ascii;
  },

  utcOffset(timeZone: string, date: Date): string {
    return timeZoneOffsetLabel(timeZone, date);
  },

  isPersianHoliday(day: CivilDay): boolean {
    return day.parts('persian').weekday === 6 || occasions(day).some((o) => o.holiday);
  },

  isGregorianHoliday(day: CivilDay, snapshot: WidgetSnapshot): boolean {
    return regionalHolidays(day, new Set(snapshot.regions)).length > 0;
  },

  isDayHoliday(day: CivilDay, snapshot: WidgetSnapshot): boolean {
    return snapshot.persianPrimary ? this.isPersianHoliday(day) : this.isGregorianHoliday(day, snapshot);
  },

  isSecondaryDayHoliday(day: CivilDay, snapshot: WidgetSnapshot): boolean {
    return snapshot.persianPrimary ? this.isGregorianHoliday(day, snapshot) : this.isPersianHoliday(day);
  },

  firstOccasionText(day: CivilDay, snapshot: WidgetSnapshot): string | null {
    const visible = occasions(day).filter((o) => snapshotShowsOccasion(snapshot, o));
    if (visible[0]) return snapshot.fa ? visible[0].fa : visible[0].en;
    const reg = regionalHolidays(day, new Set(snapshot.regions));
    if (reg[0]) return snapshot.fa ? reg[0].fa : reg[0].en;
    return null;
  },

  yearProgressInfo(day: CivilDay, primary: CalendarKind, fa: boolean) {
    const prog = day.yearProgress(primary);
    const pct = Math.round(prog.fraction * 100);
    const total = Math.round(prog.remaining / Math.max(0.0001, 1 - prog.fraction));
    const p = day.parts(primary);
    const yearStart = CivilDay.fromCalendarParts(primary, p.year, 1, 1)!;
    const nextStart = CivilDay.fromCalendarParts(primary, p.year + 1, 1, 1)!;
    const totalDays = yearStart.daysBetween(nextStart);
    const elapsed = yearStart.daysBetween(day);
    return {
      fraction: prog.fraction,
      remaining: prog.remaining,
      elapsed,
      total: totalDays || total,
      percent: pct,
      percentText: fa ? `${digits(pct)}٪` : `${pct}%`,
      remainingText:
        primary === 'persian'
          ? fa
            ? `${digits(prog.remaining)} روز تا نوروز`
            : `${prog.remaining}d to Nowruz`
          : fa
            ? `${digits(prog.remaining)} روز تا سال نو`
            : `${prog.remaining}d to Jan 1`,
    };
  },

  upcomingHolidays(today: CivilDay, snapshot: WidgetSnapshot, limit = 3) {
    const fa = snapshot.fa;
    const regions = new Set(snapshot.regions);
    const results: Array<{
      id: string;
      day: CivilDay;
      daysAway: number;
      title: string;
      badge: string;
      isHoliday: boolean;
    }> = [];

    for (let offset = 1; offset <= 150; offset++) {
      const day = today.adding(offset);
      for (const occ of occasions(day)) {
        if (!occ.holiday && !snapshotShowsOccasion(snapshot, occ)) continue;
        const title = fa ? occ.fa : occ.en;
        const badge = occ.holiday
          ? fa
            ? 'تعطیل رسمی'
            : 'Official Holiday'
          : occ.category === 'cultural'
            ? fa
              ? 'ملی / فرهنگی'
              : 'Cultural'
            : occ.category === 'religious'
              ? fa
                ? 'مذهبی'
                : 'Religious'
              : occ.category === 'professions'
                ? fa
                  ? 'مناسبت'
                  : 'Observance'
                : fa
                  ? 'جهانی'
                  : 'International';
        results.push({ id: `${day.iso}-${title}`, day, daysAway: offset, title, badge, isHoliday: occ.holiday });
        if (results.length >= limit) return results;
      }
      for (const reg of regionalHolidays(day, regions)) {
        const title = fa ? reg.fa : reg.en;
        const badge = reg.region === 'CA' ? (fa ? 'کانادا' : 'Canada') : fa ? 'آمریکا' : 'US Holiday';
        results.push({ id: `${day.iso}-${reg.region}-${title}`, day, daysAway: offset, title, badge, isHoliday: true });
        if (results.length >= limit) return results;
      }
    }
    return results;
  },

  seasonState(day: CivilDay, primary: CalendarKind, fa: boolean) {
    const p = day.parts(primary);
    const info = this.yearProgressInfo(day, primary, fa);
    const names = fa ? ['بهار', 'تابستان', 'پاییز', 'زمستان'] : ['Spring', 'Summer', 'Autumn', 'Winter'];
    let seasonIdx = 0;
    let dayInSeason = 1;
    let seasonLength = 93;
    let priorFilled = true;

    if (primary === 'persian') {
      const s1 = 93;
      const s2 = 93;
      const s3 = 90;
      const s4 = Math.max(89, info.total - s1 - s2 - s3);
      const ordinal = info.elapsed + 1;
      if (p.month <= 3) {
        seasonIdx = 0;
        dayInSeason = ordinal;
        seasonLength = s1;
      } else if (p.month <= 6) {
        seasonIdx = 1;
        dayInSeason = ordinal - s1;
        seasonLength = s2;
      } else if (p.month <= 9) {
        seasonIdx = 2;
        dayInSeason = ordinal - s1 - s2;
        seasonLength = s3;
      } else {
        seasonIdx = 3;
        dayInSeason = ordinal - s1 - s2 - s3;
        seasonLength = s4;
      }
    } else {
      const spring = new CivilDay(p.year, 3, 20);
      const summer = new CivilDay(p.year, 6, 21);
      const autumn = new CivilDay(p.year, 9, 22);
      const winter = new CivilDay(p.year, 12, 21);
      const prevWinter = new CivilDay(p.year - 1, 12, 21);
      const nextSpring = new CivilDay(p.year + 1, 3, 20);
      if (day.compareTo(spring) < 0) {
        seasonIdx = 3;
        dayInSeason = prevWinter.daysBetween(day) + 1;
        seasonLength = prevWinter.daysBetween(spring);
        priorFilled = false;
      } else if (day.compareTo(summer) < 0) {
        seasonIdx = 0;
        dayInSeason = spring.daysBetween(day) + 1;
        seasonLength = spring.daysBetween(summer);
      } else if (day.compareTo(autumn) < 0) {
        seasonIdx = 1;
        dayInSeason = summer.daysBetween(day) + 1;
        seasonLength = summer.daysBetween(autumn);
      } else if (day.compareTo(winter) < 0) {
        seasonIdx = 2;
        dayInSeason = autumn.daysBetween(day) + 1;
        seasonLength = autumn.daysBetween(winter);
      } else {
        seasonIdx = 3;
        dayInSeason = winter.daysBetween(day) + 1;
        seasonLength = winter.daysBetween(nextSpring);
      }
    }

    const segments = names.map((name, idx) => ({
      name,
      active: idx === seasonIdx,
      fraction:
        idx === seasonIdx
          ? Math.min(1, Math.max(0.05, dayInSeason / Math.max(1, seasonLength)))
          : priorFilled && idx < seasonIdx
            ? 1
            : 0,
    }));

    return {
      currentName: names[seasonIdx]!,
      dayInSeason: Math.max(1, dayInSeason),
      seasonLength: Math.max(1, seasonLength),
      yearNumber: p.year,
      yearPercent: info.percent,
      segments,
    };
  },

  nextMilestones(today: CivilDay, primary: CalendarKind, showSecondary: boolean, fa: boolean) {
    const year = today.parts(primary).year;
    const secondary: CalendarKind = primary === 'persian' ? 'gregorian' : 'persian';
    const defs =
      primary === 'persian'
        ? [
            { m: 1, d: 1, fa: 'نوروز', en: 'Nowruz', appendYear: true },
            { m: 4, d: 13, fa: 'جشن تیرگان', en: 'Tirgan', appendYear: false },
            { m: 7, d: 16, fa: 'جشن مهرگان', en: 'Mehregan', appendYear: false },
            { m: 9, d: 30, fa: 'شب یلدا', en: 'Yalda Night', appendYear: false },
          ]
        : [
            { m: 1, d: 1, fa: 'سال نو', en: 'New Year', appendYear: true },
            { m: 3, d: 20, fa: 'اعتدال بهاری', en: 'Spring Equinox', appendYear: false },
            { m: 6, d: 21, fa: 'انقلاب تابستانی', en: 'Summer Solstice', appendYear: false },
            { m: 9, d: 22, fa: 'اعتدال پاییزی', en: 'Autumn Equinox', appendYear: false },
            { m: 12, d: 21, fa: 'انقلاب زمستانی', en: 'Winter Solstice', appendYear: false },
          ];

    const list: Array<{ id: string; title: string; dateLabel: string; daysAway: number }> = [];
    for (const y of [year, year + 1]) {
      for (const def of defs) {
        const target = CivilDay.fromCalendarParts(primary, y, def.m, def.d);
        if (!target) continue;
        const delta = today.daysBetween(target);
        if (delta < 1) continue;
        const title = def.appendYear ? (fa ? `${def.fa} ${digits(y)}` : `${def.en} ${y}`) : fa ? def.fa : def.en;
        const pDate = this.dayMonthShort(target, primary);
        const dateLabel = showSecondary ? `${pDate} · ${this.dayMonthShort(target, secondary)}` : pDate;
        list.push({ id: `${y}-${def.m}-${def.d}`, title, dateLabel, daysAway: delta });
      }
    }
    return list.sort((a, b) => a.daysAway - b.daysAway);
  },
};
