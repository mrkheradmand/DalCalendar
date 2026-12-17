export type WidgetFamily = 'small' | 'medium' | 'large' | 'extraLarge';

export interface WidgetCatalogEntry {
  readonly number: number;
  readonly kind: string;
  readonly family: WidgetFamily;
  readonly titleEn: string;
  readonly titleFa: string;
  readonly descriptionEn: string;
  readonly descriptionFa: string;
  readonly configurableCities?: 'dualTime' | 'worldClocks' | 'analogClock';
}

export const WIDGET_MIN_SCALE = 0.65;
export const WIDGET_MAX_SCALE = 2.5;

export function clampWidgetScale(scale?: number): number {
  if (scale === undefined || !Number.isFinite(scale) || scale <= 0) return 1;
  return Math.round(Math.min(WIDGET_MAX_SCALE, Math.max(WIDGET_MIN_SCALE, scale)) * 1000) / 1000;
}

export function scaledWidgetDimensions(
  family: WidgetFamily,
  scale?: number,
): { width: number; height: number; scale: number } {
  const base = WIDGET_FAMILY_DIMENSIONS[family];
  const s = clampWidgetScale(scale);
  return {
    width: Math.round(base.width * s),
    height: Math.round(base.height * s),
    scale: s,
  };
}

export const WIDGET_FAMILY_DIMENSIONS: Record<WidgetFamily, { width: number; height: number; labelEn: string; labelFa: string }> = {
  small: { width: 184, height: 184, labelEn: 'Small (16)', labelFa: 'کوچک (۱۶)' },
  medium: { width: 382, height: 184, labelEn: 'Medium (8)', labelFa: 'متوسط (۸)' },
  large: { width: 382, height: 382, labelEn: 'Large (5)', labelFa: 'بزرگ (۵)' },
  extraLarge: { width: 780, height: 382, labelEn: 'Extra Large (2)', labelFa: 'خیلی بزرگ (۲)' },
};

export const WIDGET_CATALOG: readonly WidgetCatalogEntry[] = [
  // Small (16)
  {
    number: 1,
    kind: 'DalCalendarWidget01_TodayGlass',
    family: 'small',
    titleEn: 'Today Glass Tile',
    titleFa: 'کاشی شیشه‌ای امروز',
    descriptionEn: 'Dual Persian/Gregorian today badge with event and task counts.',
    descriptionFa: 'نمایش دوگانه تاریخ امروز با شمارنده رویدادها و کارها.',
  },
  {
    number: 2,
    kind: 'DalCalendarWidget02_NowruzRing',
    family: 'small',
    titleEn: 'Nowruz Countdown Ring',
    titleFa: 'حلقه شمارش معکوس نوروز',
    descriptionEn: 'Circular year-progress gauge counting down to Nowruz or Jan 1.',
    descriptionFa: 'نمودار دایره‌ای پیشرفت سال تا نوروز یا اول ژانویه.',
  },
  {
    number: 3,
    kind: 'DalCalendarWidget03_DualDateFlip',
    family: 'small',
    titleEn: 'Dual-Date Flip + Weather',
    titleFa: 'تاریخ دوتایی + آب‌وهوا',
    descriptionEn: 'Stacked Persian and Gregorian cards with weather and timezone offset.',
    descriptionFa: 'کارت‌های شمسی و میلادی همراه با دما و اختلاف ساعت.',
  },
  {
    number: 11,
    kind: 'DalCalendarWidget11_TearOffPoster',
    family: 'small',
    titleEn: 'Tear-Off Calendar Poster',
    titleFa: 'تقویم رومیزی ورقه‌ای',
    descriptionEn: 'Classic Iranian tear-off desk calendar with bold typography.',
    descriptionFa: 'تقویم کلاسیک ایرانی با تایپوگرافی درشت روز و مناسبت.',
  },
  {
    number: 12,
    kind: 'DalCalendarWidget12_FocusedChecklist',
    family: 'small',
    titleEn: 'Focused Task Checklist',
    titleFa: 'فهرست کارهای امروز',
    descriptionEn: 'Interactive today’s task checklist with quick + New Task button.',
    descriptionFa: 'چک‌لیست تعاملی کارهای امروز با دکمه افزودن سریع.',
  },
  {
    number: 13,
    kind: 'DalCalendarWidget13_WeatherDualTime',
    family: 'small',
    titleEn: 'Weather & Dual-Time Tile',
    titleFa: 'آب‌وهوا و دو ساعت',
    descriptionEn: 'Live weather paired with local time and a configurable city clock.',
    descriptionFa: 'وضعیت آب‌وهوا همراه با ساعت محلی و یک شهر دلخواه.',
    configurableCities: 'dualTime',
  },
  {
    number: 21,
    kind: 'DalCalendarWidget21_MiniMonthGrid',
    family: 'small',
    titleEn: 'Mini Month Grid',
    titleFa: 'جدول کوچک ماه',
    descriptionEn: 'Compact 7-column month grid highlighting today and holidays.',
    descriptionFa: 'نمای فشرده ماه با مشخص‌کردن امروز و تعطیلات.',
  },
  {
    number: 22,
    kind: 'DalCalendarWidget22_NextEventSpotlight',
    family: 'small',
    titleEn: 'Next Event',
    titleFa: 'رویداد بعدی',
    descriptionEn: 'Spotlight on your next upcoming event with relative countdown.',
    descriptionFa: 'نمایش نزدیک‌ترین رویداد پیش‌رو با شمارش معکوس.',
  },
  {
    number: 23,
    kind: 'DalCalendarWidget23_HolidayCountdown',
    family: 'small',
    titleEn: 'Holiday Countdown',
    titleFa: 'شمارش معکوس تعطیلات',
    descriptionEn: 'Countdown to the next upcoming Iranian or regional holiday.',
    descriptionFa: 'روزشمار تا نزدیک‌ترین تعطیلی رسمی آینده.',
  },
  {
    number: 24,
    kind: 'DalCalendarWidget24_AnalogClock',
    family: 'small',
    titleEn: 'Analog Clock',
    titleFa: 'ساعت عقربه‌ای',
    descriptionEn: 'Minimalist analog dial for any configurable world city.',
    descriptionFa: 'ساعت عقربه‌ای و دیجیتال برای هر شهر دلخواه.',
    configurableCities: 'analogClock',
  },
  {
    number: 25,
    kind: 'DalCalendarWidget25_QuickLaunchpad',
    family: 'small',
    titleEn: 'Quick Launchpad',
    titleFa: 'دسترسی سریع ۲×۲',
    descriptionEn: '2×2 instant buttons for events, tasks, today, and date converter.',
    descriptionFa: 'دکمه‌های سریع رویداد جدید، کار جدید، امروز و تبدیل تاریخ.',
  },
  {
    number: 26,
    kind: 'DalCalendarWidget26_SeasonsWheel',
    family: 'small',
    titleEn: 'Seasons Wheel',
    titleFa: 'چرخه چهار فصل',
    descriptionEn: '4-quarter seasonal wheel with days elapsed and remaining.',
    descriptionFa: 'حلقه چهار فصل با روزهای سپری‌شده و باقی‌مانده.',
  },
  {
    number: 27,
    kind: 'DalCalendarWidget27_TriCalendar',
    family: 'small',
    titleEn: 'Tri-Calendar',
    titleFa: 'تقویم سه‌گانه',
    descriptionEn: 'Today’s date stacked in Solar Hijri, Gregorian, and Islamic Hijri.',
    descriptionFa: 'نمایش هم‌زمان تاریخ شمسی، میلادی و هجری قمری.',
  },
  {
    number: 28,
    kind: 'DalCalendarWidget28_OverdueRadar',
    family: 'small',
    titleEn: 'Overdue Radar',
    titleFa: 'رادار کارهای معوقه',
    descriptionEn: 'Interactive overdue task triage with delay age in a compact tile.',
    descriptionFa: 'مدیریت سریع کارهای عقب‌افتاده با میزان تاخیر.',
  },
  {
    number: 29,
    kind: 'DalCalendarWidget29_YearMatrix',
    family: 'small',
    titleEn: 'Year Matrix',
    titleFa: 'ماتریس ۱۲ ماهه سال',
    descriptionEn: '12-month progress matrix with year completion percentage.',
    descriptionFa: 'ماتریس پیشرفت دوازده ماه سال با درصد تکمیل.',
  },
  {
    number: 30,
    kind: 'DalCalendarWidget30_WeatherDay',
    family: 'small',
    titleEn: 'Weather & Day',
    titleFa: 'دما و تاریخ امروز',
    descriptionEn: 'Live weather temperature and condition paired with today’s dual date.',
    descriptionFa: 'نمایش دمای لحظه‌ای همراه با تاریخ شمسی و میلادی.',
  },

  // Medium (8)
  {
    number: 4,
    kind: 'DalCalendarWidget04_TodayAgendaSplit',
    family: 'medium',
    titleEn: 'Today + Live Agenda Split',
    titleFa: 'امروز + برنامه زنده',
    descriptionEn: 'Today’s dual date paired with sorted events and checkable tasks.',
    descriptionFa: 'تاریخ امروز در کنار رویدادها و کارهای قابل تیک‌زدن.',
  },
  {
    number: 5,
    kind: 'DalCalendarWidget05_CompactMonthGrid',
    family: 'medium',
    titleEn: 'Compact Month Mini-Grid',
    titleFa: 'تقویم ماهانه فشرده',
    descriptionEn: 'Interactive month grid with month navigation and Nowruz bar.',
    descriptionFa: 'جدول ماه تعاملی با جابه‌جایی ماه و نوار شمارش معکوس.',
  },
  {
    number: 6,
    kind: 'DalCalendarWidget06_UpNextNowruz',
    family: 'medium',
    titleEn: 'Up Next & Nowruz Strip',
    titleFa: 'برنامه بعدی و نوار نوروز',
    descriptionEn: 'Frosted year countdown bar, next timed event card, and top task.',
    descriptionFa: 'نوار پیشرفت سال همراه با رویداد بعدی و کار مهم امروز.',
  },
  {
    number: 7,
    kind: 'DalCalendarWidget07_HolidaysHorizon',
    family: 'medium',
    titleEn: 'Holidays & Observances',
    titleFa: 'تعطیلات و مناسبت‌ها',
    descriptionEn: 'Upcoming Iranian solar/lunar holidays and regional observances.',
    descriptionFa: 'فهرست تعطیلات رسمی و مناسبت‌های پیش‌رو.',
  },
  {
    number: 14,
    kind: 'DalCalendarWidget14_WeekStripAgenda',
    family: 'medium',
    titleEn: '7-Day Week Strip + Agenda',
    titleFa: 'نوار هفته + برنامه امروز',
    descriptionEn: 'Current week strip with activity dots and today’s agenda below.',
    descriptionFa: 'نمای ۷ روز هفته با نشانگرها و برنامه امروز.',
  },
  {
    number: 15,
    kind: 'DalCalendarWidget15_WorldClocksBar',
    family: 'medium',
    titleEn: 'World Clocks & Dual Date',
    titleFa: 'ساعت جهانی و تاریخ دوتایی',
    descriptionEn: 'Three configurable world city clocks with dual date.',
    descriptionFa: 'سه ساعت شهرهای جهان با اختلاف ساعت و تاریخ دوگانه.',
    configurableCities: 'worldClocks',
  },
  {
    number: 16,
    kind: 'DalCalendarWidget16_PersianSeasons',
    family: 'medium',
    titleEn: 'Seasons & Milestones',
    titleFa: 'فصل‌ها و رویدادهای سال',
    descriptionEn: '4-season progress tracker with upcoming seasonal milestones.',
    descriptionFa: 'پیشرفت چهار فصل همراه با مناسبت‌های شاخص پیش‌رو.',
  },
  {
    number: 17,
    kind: 'DalCalendarWidget17_QuickActionsOverdue',
    family: 'medium',
    titleEn: 'Quick Actions & Overdue',
    titleFa: 'عملیات سریع و معوقه‌ها',
    descriptionEn: '2×2 instant launcher paired with overdue task triage.',
    descriptionFa: 'دسترسی سریع ۲×۲ به همراه فهرست کارهای معوقه.',
  },

  // Large (5)
  {
    number: 8,
    kind: 'DalCalendarWidget08_FullMonthlyGlass',
    family: 'large',
    titleEn: 'Full Dual-Calendar Month',
    titleFa: 'تقویم کامل ماهانه',
    descriptionEn: 'Full-height dual-calendar monthly grid with weather and Nowruz bar.',
    descriptionFa: 'جدول کامل ماه با تاریخ دوگانه، آب‌وهوا و نوار نوروز.',
  },
  {
    number: 31,
    kind: 'DalCalendarWidget31_FullMonthlyCrossed',
    family: 'large',
    titleEn: 'Full Month (Crossed Days)',
    titleFa: 'تقویم ماه (روزهای خط‌خورده)',
    descriptionEn: 'Dual-calendar monthly grid with crossed passed days and quick add.',
    descriptionFa: 'تقویم ماه با خط‌زدن روزهای گذشته و افزودن سریع رویداد.',
  },
  {
    number: 18,
    kind: 'DalCalendarWidget18_DualMonthPlanner',
    family: 'large',
    titleEn: 'Dual-Month 60-Day Planner',
    titleFa: 'برنامه‌ریز ۶۰ روزه دو ماه',
    descriptionEn: 'Current and next months stacked cleanly for 60-day planning.',
    descriptionFa: 'نمایش هم‌زمان ماه جاری و ماه آینده برای برنامه‌ریزی ۶۰ روزه.',
  },
  {
    number: 9,
    kind: 'DalCalendarWidget09_AgendaCommandCenter',
    family: 'large',
    titleEn: 'Agenda Command Center',
    titleFa: 'مرکز فرمان برنامه روزانه',
    descriptionEn: 'Paginated Today, Overdue, and Tomorrow agenda with quick actions.',
    descriptionFa: 'برنامه صفحه‌بندی‌شده امروز، معوقه و فردا با دکمه‌های سریع.',
  },
  {
    number: 19,
    kind: 'DalCalendarWidget19_TimeBlocking',
    family: 'large',
    titleEn: 'Daily Time-Blocking',
    titleFa: 'زمان‌بندی ساعتی روزانه',
    descriptionEn: 'Visual hourly event blocks with live time line and bottom tasks.',
    descriptionFa: 'جدول ساعتی رویدادها با خط زمان زنده و فهرست کارها.',
  },

  // Extra Large (2)
  {
    number: 10,
    kind: 'DalCalendarWidget10_PanoramicBoard',
    family: 'extraLarge',
    titleEn: 'Panoramic Studio Board',
    titleFa: 'تابلوی عریض استودیویی',
    descriptionEn: 'Widescreen desktop board with interactive month grid, agenda, weather, and holidays.',
    descriptionFa: 'تابلوی کامل دسکتاپ با تقویم تعاملی، برنامه امروز، فردا، آب‌وهوا و تعطیلات.',
  },
  {
    number: 20,
    kind: 'DalCalendarWidget20_YearGlanceBoard',
    family: 'extraLarge',
    titleEn: 'Year-at-a-Glance Board',
    titleFa: 'نمای کل سال در یک نگاه',
    descriptionEn: '12-month year progress map with paginated daily agenda and occasions.',
    descriptionFa: 'نقشه ۱۲ ماهه سال همراه با برنامه صفحه‌بندی‌شده و مناسبت‌ها.',
  },
];

export function getWidgetCatalogEntry(kind: string): WidgetCatalogEntry | undefined {
  return WIDGET_CATALOG.find((w) => w.kind === kind);
}
