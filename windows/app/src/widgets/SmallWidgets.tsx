import React from 'react';
import {
  ArrowLeftRight,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Plus,
} from 'lucide-react';
import {
  CivilDay,
  digits,
  PERSIAN_MONTHS,
  resolveTimeZone,
  WESTERN_MONTHS,
  WidgetWorldCityCatalog,
  type WidgetSnapshot,
} from '@dal/core';
import type { PlacedWidgetInstance } from '../shared/dalTypes';
import { WidgetDateHelper, type ResolvedWidgetTheme } from '../shared/widgetTheme';
import {
  AnalogClockFace,
  monthShortName,
  WeatherConditionIcon,
  WidgetAgendaRow,
  WidgetCard,
  WidgetMonthGrid,
  WidgetWeatherPill,
} from '../components/WidgetPrimitives';

export interface WidgetViewProps {
  snapshot: WidgetSnapshot;
  theme: ResolvedWidgetTheme;
  today: CivilDay;
  now: Date;
  instance?: PlacedWidgetInstance | null;
}

// #1 Today Glass Tile
export const TodayGlassTileWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const eventsCount = snapshot.items.filter((i) => i.kind === 'event' && CivilDay.fromJSON(i.day).equals(today)).length;
  const tasksCount = snapshot.items.filter((i) => i.kind === 'task' && !i.done && CivilDay.fromJSON(i.day).equals(today)).length;
  const hasOccasion =
    WidgetDateHelper.firstOccasionText(today, snapshot) !== null ||
    WidgetDateHelper.isDayHoliday(today, snapshot);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.accent, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {WidgetDateHelper.weekdayName(today, fa)}
          </span>
          {hasOccasion && snapshot.weather && (
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: theme.holiday }} />
          )}
        </div>
        {snapshot.weather ? (
          <WidgetWeatherPill weather={snapshot.weather} fa={fa} theme={theme} compact />
        ) : hasOccasion ? (
          <span style={{ width: 6.5, height: 6.5, borderRadius: '50%', background: theme.holiday }} />
        ) : null}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: '50%',
            background: `linear-gradient(135deg, ${theme.pillFill}, transparent)`,
            border: `1.5px solid ${theme.accentBar}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 4,
          }}
        >
          <span className="tabular-nums" style={{ fontSize: 27, fontWeight: 700, lineHeight: 1 }}>
            {WidgetDateHelper.dayString(today, primary, fa)}
          </span>
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, lineHeight: 1.2 }}>
          {WidgetDateHelper.monthYearTitle(today, primary)}
        </div>
        {snapshot.secondary && snapshot.style.showSecondaryDates && (
          <div className="tabular-nums" style={{ fontSize: 9, color: theme.textSecondary, marginTop: 1 }}>
            {WidgetDateHelper.secondaryDate(today, primary)}
          </div>
        )}
      </div>

      <div style={{ borderTop: `0.75px solid ${theme.divider}`, paddingTop: 5, display: 'flex', justifyContent: 'space-between', fontSize: 9, color: theme.textSecondary }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: theme.eventDot }} />
          {fa ? `${digits(eventsCount)} رویداد` : `${eventsCount} ${eventsCount === 1 ? 'event' : 'events'}`}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: theme.taskDot }} />
          {fa ? `${digits(tasksCount)} کار` : `${tasksCount} ${tasksCount === 1 ? 'task' : 'tasks'}`}
        </span>
      </div>
    </div>
  );
};

// #2 Nowruz Countdown Ring
export const NowruzCountdownRingWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const info = WidgetDateHelper.yearProgressInfo(today, primary, fa);
  const yearNum = today.parts(primary).year;
  const radius = 40;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ * (1 - Math.max(0.01, Math.min(1, info.fraction)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 9.5 }}>
        <span style={{ color: theme.textSecondary, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {WidgetDateHelper.dayMonthYearTitle(today, primary)}
        </span>
        <span className="tabular-nums" style={{ color: theme.accent, fontWeight: 700 }}>{info.percentText}</span>
      </div>

      <div style={{ position: 'relative', width: 96, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="96" height="96" viewBox="0 0 96 96" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="48" cy="48" r={radius} fill="none" stroke={theme.divider} strokeWidth="7.5" />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={theme.accentBar}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div style={{ position: 'absolute', textAlign: 'center', padding: '0 8px' }}>
          <div className="tabular-nums" style={{ fontSize: 24, fontWeight: 700, lineHeight: 1 }}>
            {WidgetDateHelper.num(info.remaining, fa)}
          </div>
          <div style={{ fontSize: 9, color: theme.textSecondary, marginTop: 2 }}>
            {primary === 'persian' ? (fa ? 'روز تا نوروز' : 'to Nowruz') : fa ? 'روز تا سال نو' : 'to Jan 1'}
          </div>
        </div>
      </div>

      <div className="tabular-nums" style={{ fontSize: 9, color: theme.textSecondary }}>
        {fa ? `روز ${digits(info.elapsed)} از ${digits(info.total)} · ${digits(yearNum)}` : `Day ${info.elapsed}/${info.total} · ${yearNum}`}
      </div>
    </div>
  );
};

// #3 Dual-Date Flip + Weather
export const DualDateFlipWeatherWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today, now }) => {
  const fa = snapshot.fa;
  const tz = resolveTimeZone(snapshot.timeZoneID);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {snapshot.weather ? (
          <WidgetWeatherPill weather={snapshot.weather} fa={fa} theme={theme} compact />
        ) : (
          <span style={{ fontSize: 9.5, fontWeight: 700, color: theme.accent }}>{fa ? 'تبدیل تاریخ' : 'Dual Date'}</span>
        )}
        <span dir="ltr" style={{ fontSize: 8.5, fontWeight: 600, color: theme.textSecondary }}>
          {WidgetDateHelper.utcOffset(tz, now)}
        </span>
      </div>

      <WidgetCard theme={theme} radius={10} padding="6px 9px" style={{ flex: 1, justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: theme.textSecondary }}>
          <span style={{ fontWeight: 700 }}>{fa ? 'خورشیدی' : 'PERSIAN'}</span>
          <span>{WidgetDateHelper.weekdayName(today, true)}</span>
        </div>
        <div className="tabular-nums" style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>
          {WidgetDateHelper.dayMonthYearTitle(today, 'persian')}
        </div>
      </WidgetCard>

      <WidgetCard theme={theme} radius={10} padding="6px 9px" style={{ flex: 1, justifyContent: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: theme.textSecondary }}>
          <span style={{ fontWeight: 700 }}>{fa ? 'میلادی' : 'GREGORIAN'}</span>
          <span>{WidgetDateHelper.weekdayName(today, false)}</span>
        </div>
        <div dir="ltr" className="tabular-nums" style={{ fontSize: 13, fontWeight: 700, marginTop: 2, textAlign: fa ? 'right' : 'left' }}>
          {WidgetDateHelper.dayMonthYearTitle(today, 'gregorian')}
        </div>
      </WidgetCard>
    </div>
  );
};

// #11 Tear-Off Calendar Poster
export const TearOffCalendarPosterWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const isHol = WidgetDateHelper.isDayHoliday(today, snapshot);
  const occasion = WidgetDateHelper.firstOccasionText(today, snapshot);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', borderRadius: 12, border: `1px solid ${theme.cardStroke}` }}>
      <div style={{ background: isHol ? theme.holiday : theme.accentBar, color: '#fff', padding: '5px 10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10, fontWeight: 700 }}>
        <span>{monthShortName(today, primary)}</span>
        <span>{WidgetDateHelper.weekdayName(today, fa)}</span>
      </div>
      <div style={{ flex: 1, background: theme.cardFill, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 6 }}>
        <div className="tabular-nums" style={{ fontSize: 44, fontWeight: 700, lineHeight: 1, color: isHol ? theme.holiday : theme.textPrimary }}>
          {WidgetDateHelper.dayString(today, primary, fa)}
        </div>
        {snapshot.secondary && snapshot.style.showSecondaryDates && (
          <div style={{ fontSize: 9.5, color: theme.textSecondary, marginTop: 3 }}>
            {WidgetDateHelper.secondaryDate(today, primary)}
          </div>
        )}
      </div>
      <div style={{ background: theme.pillFill, padding: '4px 8px', fontSize: 8.5, color: isHol ? theme.holiday : theme.textSecondary, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {occasion ?? WidgetDateHelper.hijriDateTitle(today, fa)}
      </div>
    </div>
  );
};

// #12 Focused Task Checklist
export const FocusedTaskChecklistWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const tasks = snapshot.items.filter((i) => i.kind === 'task' && CivilDay.fromJSON(i.day).equals(today));
  const pending = tasks.filter((t) => !t.done).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontSize: 11, fontWeight: 700 }}>
          {fa ? 'کارهای امروز' : "Today's Tasks"}{' '}
          <span style={{ color: theme.accent }}>({WidgetDateHelper.num(pending, fa)})</span>
        </div>
        <button
          className="no-drag"
          onClick={() => void window.dal.openDeepLink(`dalcalendar://new?kind=task&day=${today.iso}`)}
          style={{ width: 20, height: 20, borderRadius: 999, border: 'none', background: theme.pillFill, color: theme.accent, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <Plus size={12} />
        </button>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5, overflow: 'hidden' }}>
        {tasks.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: theme.textSecondary, fontSize: 10.5, gap: 4 }}>
            <CheckCircle2 size={20} color={theme.accent} />
            <span>{fa ? 'همه کارها انجام شد!' : 'All clear today'}</span>
          </div>
        ) : (
          tasks.slice(0, 4).map((t) => (
            <WidgetAgendaRow key={t.rowID} item={t} snapshot={snapshot} theme={theme} fontSize={10} metaSize={8.5} />
          ))
        )}
      </div>

      {tasks.length > 4 && (
        <div style={{ fontSize: 9, fontWeight: 700, color: theme.accent }}>
          {fa ? `+${digits(tasks.length - 4)} مورد دیگر` : `+${tasks.length - 4} more`}
        </div>
      )}
    </div>
  );
};

// #13 Weather & Dual-Time Tile
export const WeatherDualTimeTileWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, now, instance }) => {
  const fa = snapshot.fa;
  const localTz = resolveTimeZone(snapshot.timeZoneID);
  const city = WidgetWorldCityCatalog.cityFor(instance?.dualTimeCityId ?? 'tehran-ir') ?? WidgetWorldCityCatalog.all[0]!;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {snapshot.weather ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <WeatherConditionIcon condition={snapshot.weather.conditionRaw} size={18} />
            <div>
              <div className="tabular-nums" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1 }}>
                {snapshot.weather.temperatureCelsius.toFixed(0)}°
              </div>
              <div style={{ fontSize: 9, color: theme.textSecondary }}>
                {fa ? snapshot.weather.cityFa : snapshot.weather.cityEn}
              </div>
            </div>
          </div>
        ) : (
          <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.accent }}>{fa ? 'دو ساعت' : 'Dual Time'}</span>
        )}
      </div>

      <WidgetCard theme={theme} radius={10} padding="6px 9px">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 9.5, color: theme.textSecondary }}>{fa ? 'محلی' : 'Local'}</span>
          <span className="tabular-nums" style={{ fontSize: 14, fontWeight: 700 }}>
            {WidgetDateHelper.clockString(now, localTz, fa)}
          </span>
        </div>
      </WidgetCard>

      <WidgetCard theme={theme} radius={10} padding="6px 9px">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 9.5, color: theme.textSecondary }}>{fa ? city.fa : city.en}</span>
          <span className="tabular-nums" style={{ fontSize: 14, fontWeight: 700, color: theme.accent }}>
            {WidgetDateHelper.clockString(now, city.tz, fa)}
          </span>
        </div>
      </WidgetCard>
    </div>
  );
};

// #21 Mini Month Grid
export const MiniMonthGridSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 4 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {WidgetDateHelper.monthYearTitle(today, primary)}
        </span>
        <span className="tabular-nums" style={{ fontSize: 9, fontWeight: 700, color: '#fff', background: theme.accentBar, padding: '1px 6px', borderRadius: 999 }}>
          {WidgetDateHelper.dayString(today, primary, fa)}
        </span>
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <WidgetMonthGrid monthAnchor={today} today={today} snapshot={snapshot} theme={theme} compact showTodayCircle />
      </div>
    </div>
  );
};

// #22 Next Event Spotlight
export const NextEventSpotlightSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today, now }) => {
  const fa = snapshot.fa;
  const tz = resolveTimeZone(snapshot.timeZoneID);
  const upcoming = snapshot.items
    .filter((i) => i.kind === 'event' && (i.startMs === undefined ? CivilDay.fromJSON(i.day).compareTo(today) >= 0 : i.startMs >= now.getTime()))
    .sort((a, b) => (a.startMs ?? CivilDay.fromJSON(a.day).noonMs) - (b.startMs ?? CivilDay.fromJSON(b.day).noonMs));
  const next = upcoming[0];

  let relative = '';
  if (next?.startMs !== undefined) {
    const mins = Math.max(1, Math.round((next.startMs - now.getTime()) / 60_000));
    if (mins < 60) relative = fa ? `${digits(mins)} دقیقه دیگر` : `in ${mins}m`;
    else {
      const hrs = Math.round(mins / 60);
      relative = hrs < 24 ? (fa ? `${digits(hrs)} ساعت دیگر` : `in ${hrs}h`) : WidgetDateHelper.dayMonthShort(CivilDay.fromJSON(next.day), snapshot.persianPrimary ? 'persian' : 'gregorian');
    }
  } else if (next) {
    relative = fa ? 'تمام روز' : 'All day';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: theme.accent }}>{fa ? 'رویداد بعدی' : 'NEXT EVENT'}</span>
        <Clock size={12} color={theme.accent} />
      </div>

      {next ? (
        <WidgetCard theme={theme} radius={12} padding="9px 10px" style={{ flex: 1, justifyContent: 'center', marginTop: 6, marginBottom: 6 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
            {next.title}
          </div>
          <div className="tabular-nums" style={{ fontSize: 10, color: theme.textSecondary, marginTop: 4 }}>
            {next.startMs !== undefined ? WidgetDateHelper.clockString(new Date(next.startMs), tz, fa) : relative}
          </div>
        </WidgetCard>
      ) : (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: theme.textSecondary }}>
          {fa ? 'رویدادی در پیش نیست' : 'No upcoming events'}
        </div>
      )}

      <div style={{ fontSize: 9.5, fontWeight: 700, color: theme.accent }}>
        {next ? relative : WidgetDateHelper.dayMonthShort(today, snapshot.persianPrimary ? 'persian' : 'gregorian')}
      </div>
    </div>
  );
};

// #23 Holiday Countdown
export const HolidayCountdownSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const next = WidgetDateHelper.upcomingHolidays(today, snapshot, 6).find((h) => h.isHoliday)
    ?? WidgetDateHelper.upcomingHolidays(today, snapshot, 1)[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: theme.holiday }}>{fa ? 'تعطیلی بعدی' : 'NEXT HOLIDAY'}</div>
      {next ? (
        <>
          <div>
            <div className="tabular-nums" style={{ fontSize: 34, fontWeight: 700, lineHeight: 1, color: theme.holiday }}>
              {WidgetDateHelper.num(next.daysAway, fa)}
            </div>
            <div style={{ fontSize: 10, color: theme.textSecondary }}>{fa ? 'روز مانده' : 'days away'}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {next.title}
            </div>
            <div style={{ fontSize: 9.5, color: theme.textSecondary }}>
              {WidgetDateHelper.dayMonthShort(next.day, primary)}
            </div>
          </div>
        </>
      ) : (
        <div style={{ fontSize: 11, color: theme.textSecondary }}>{fa ? 'تعطیلی یافت نشد' : 'None soon'}</div>
      )}
    </div>
  );
};

// #24 Analog Clock
export const AnalogClockSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, now, instance }) => {
  const fa = snapshot.fa;
  const city = WidgetWorldCityCatalog.cityFor(instance?.analogClockCityId ?? 'tehran-ir') ?? WidgetWorldCityCatalog.all[0]!;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 10 }}>
        <span style={{ fontWeight: 700 }}>{fa ? city.fa : city.en}</span>
        <span className="tabular-nums" style={{ color: theme.accent, fontWeight: 700 }}>
          {WidgetDateHelper.clockString(now, city.tz, fa)}
        </span>
      </div>
      <AnalogClockFace date={now} timeZone={city.tz} theme={theme} size={108} />
      <div dir="ltr" style={{ fontSize: 8.5, color: theme.textSecondary }}>
        {WidgetDateHelper.utcOffset(city.tz, now)}
      </div>
    </div>
  );
};

// #25 Quick Launchpad
export const QuickLaunchpadSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const actions = [
    { label: fa ? 'رویداد' : 'Event', icon: <CalendarPlus size={15} />, url: `dalcalendar://new?kind=event&day=${today.iso}` },
    { label: fa ? 'کار جدید' : 'Task', icon: <Plus size={15} />, url: `dalcalendar://new?kind=task&day=${today.iso}` },
    { label: fa ? 'امروز' : 'Today', icon: <Calendar size={15} />, url: 'dalcalendar://today' },
    { label: fa ? 'تبدیل' : 'Convert', icon: <ArrowLeftRight size={15} />, url: `dalcalendar://convert?day=${today.iso}` },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 7, height: '100%' }}>
      {actions.map((a, idx) => (
        <button
          key={idx}
          className="no-drag"
          onClick={() => void window.dal.openDeepLink(a.url)}
          style={{
            borderRadius: 12,
            border: `0.75px solid ${theme.cardStroke}`,
            background: theme.cardFill,
            color: theme.textPrimary,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            cursor: 'pointer',
          }}
        >
          <span style={{ color: theme.accent }}>{a.icon}</span>
          <span style={{ fontSize: 10, fontWeight: 700 }}>{a.label}</span>
        </button>
      ))}
    </div>
  );
};

// #26 Seasons Wheel
export const SeasonsWheelSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const season = WidgetDateHelper.seasonState(today, primary, fa);
  const segColors = ['#1FB37A', '#F0A41E', '#CC6624', theme.accentBar];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 10 }}>
        <span style={{ fontWeight: 700 }}>{season.currentName}</span>
        <span className="tabular-nums" style={{ color: theme.accent, fontWeight: 700 }}>
          {fa ? `${digits(season.yearPercent)}٪` : `${season.yearPercent}%`}
        </span>
      </div>

      <div style={{ position: 'relative', width: 92, height: 92, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="92" height="92" viewBox="0 0 92 92">
          {season.segments.map((seg, i) => {
            const r = 37;
            const c = 2 * Math.PI * r;
            const arcLen = c * 0.21;
            const gapLen = c - arcLen;
            const rotateDeg = -90 + i * 90 + 7;
            return (
              <g key={i} transform={`rotate(${rotateDeg} 46 46)`}>
                <circle cx="46" cy="46" r={r} fill="none" stroke={theme.divider} strokeWidth="7" strokeDasharray={`${arcLen} ${gapLen}`} strokeLinecap="round" />
                {seg.fraction > 0 && (
                  <circle
                    cx="46"
                    cy="46"
                    r={r}
                    fill="none"
                    stroke={segColors[i]}
                    strokeWidth="7"
                    strokeDasharray={`${arcLen * seg.fraction} ${c}`}
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
        </svg>
        <div style={{ position: 'absolute', textAlign: 'center' }}>
          <div className="tabular-nums" style={{ fontSize: 17, fontWeight: 700 }}>
            {WidgetDateHelper.num(season.dayInSeason, fa)}
          </div>
          <div className="tabular-nums" style={{ fontSize: 8.5, color: theme.textSecondary }}>
            /{WidgetDateHelper.num(season.seasonLength, fa)}
          </div>
        </div>
      </div>

      <div style={{ fontSize: 9, color: theme.textSecondary }}>
        {fa ? `فصل‌های سال ${digits(season.yearNumber)}` : `Seasons · ${season.yearNumber}`}
      </div>
    </div>
  );
};

// #27 Tri-Calendar
export const TriCalendarSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 5 }}>
      <WidgetCard theme={theme} radius={10} padding="5px 9px" accentBorder={theme.accentBar} style={{ flex: 1, justifyContent: 'center' }}>
        <div style={{ fontSize: 8.5, fontWeight: 700, color: theme.accent }}>{fa ? 'شمسی' : 'PERSIAN'}</div>
        <div style={{ fontSize: 11.5, fontWeight: 700 }}>{WidgetDateHelper.dayMonthYearTitle(today, 'persian')}</div>
      </WidgetCard>
      <WidgetCard theme={theme} radius={10} padding="5px 9px" style={{ flex: 1, justifyContent: 'center' }}>
        <div style={{ fontSize: 8.5, fontWeight: 700, color: theme.textSecondary }}>{fa ? 'میلادی' : 'GREGORIAN'}</div>
        <div dir="ltr" style={{ fontSize: 11.5, fontWeight: 700, textAlign: fa ? 'right' : 'left' }}>
          {WidgetDateHelper.dayMonthYearTitle(today, 'gregorian')}
        </div>
      </WidgetCard>
      <WidgetCard theme={theme} radius={10} padding="5px 9px" style={{ flex: 1, justifyContent: 'center' }}>
        <div style={{ fontSize: 8.5, fontWeight: 700, color: theme.textSecondary }}>{fa ? 'هجری قمری' : 'ISLAMIC HIJRI'}</div>
        <div style={{ fontSize: 11.5, fontWeight: 700 }}>{WidgetDateHelper.hijriDateTitle(today, fa)}</div>
      </WidgetCard>
    </div>
  );
};

// #28 Overdue Radar
export const OverdueRadarSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const overdue = snapshot.overdue;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.overdueTint }}>{fa ? 'معوقه‌ها' : 'OVERDUE'}</span>
        <span className="tabular-nums" style={{ fontSize: 9.5, fontWeight: 700, color: theme.overdueTint, background: theme.pillFill, padding: '1px 6px', borderRadius: 999 }}>
          {WidgetDateHelper.num(overdue.length, fa)}
        </span>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5, overflow: 'hidden' }}>
        {overdue.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, color: theme.textSecondary }}>
            {fa ? 'کار عقب‌افتاده‌ای نیست' : 'Zero overdue'}
          </div>
        ) : (
          overdue.slice(0, 4).map((ov) => {
            const daysAgo = Math.max(1, CivilDay.fromJSON(ov.day).daysBetween(today));
            return (
              <WidgetAgendaRow
                key={ov.rowID}
                item={ov}
                snapshot={snapshot}
                theme={theme}
                fontSize={10}
                metaSize={8.5}
                customMeta={fa ? `${digits(daysAgo)}ر` : `${daysAgo}d`}
              />
            );
          })
        )}
      </div>
    </div>
  );
};

// #29 Year Matrix
export const YearMatrixSmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const curMonth = today.parts(primary).month;
  const info = WidgetDateHelper.yearProgressInfo(today, primary, fa);
  const names = primary === 'persian' ? PERSIAN_MONTHS : WESTERN_MONTHS;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10 }}>
        <span style={{ fontWeight: 700 }}>{WidgetDateHelper.num(today.parts(primary).year, fa)}</span>
        <span className="tabular-nums" style={{ color: theme.accent, fontWeight: 700 }}>{info.percentText}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4, flex: 1 }}>
        {names.map((name, idx) => {
          const m = idx + 1;
          const past = m < curMonth;
          const current = m === curMonth;
          return (
            <div
              key={m}
              style={{
                borderRadius: 6,
                background: current ? theme.accentBar : past ? theme.pillFill : theme.cardFill,
                border: `0.75px solid ${current ? theme.accentBar : theme.cardStroke}`,
                color: current ? '#fff' : past ? theme.textPrimary : theme.textMuted,
                fontSize: 8.5,
                fontWeight: current ? 700 : 500,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {name.slice(0, 4)}
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 9, color: theme.textSecondary, textAlign: 'center' }}>{info.remainingText}</div>
    </div>
  );
};

// #30 Weather & Day
export const WeatherDaySmallWidget: React.FC<WidgetViewProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {snapshot.weather ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <WeatherConditionIcon condition={snapshot.weather.conditionRaw} size={22} />
            <span className="tabular-nums" style={{ fontSize: 22, fontWeight: 700 }}>
              {snapshot.weather.temperatureCelsius.toFixed(0)}°
            </span>
          </div>
        ) : (
          <span style={{ fontSize: 11, color: theme.textSecondary }}>{fa ? 'آب‌وهوا خاموش' : 'Weather off'}</span>
        )}
      </div>

      <div>
        <div style={{ fontSize: 10, fontWeight: 700, color: theme.accent }}>{WidgetDateHelper.weekdayName(today, fa)}</div>
        <div style={{ fontSize: 16, fontWeight: 700, marginTop: 1 }}>{WidgetDateHelper.dayMonthShort(today, primary)}</div>
        {snapshot.secondary && snapshot.style.showSecondaryDates && (
          <div style={{ fontSize: 9.5, color: theme.textSecondary }}>
            {WidgetDateHelper.secondaryDate(today, primary)}
          </div>
        )}
      </div>
    </div>
  );
};
