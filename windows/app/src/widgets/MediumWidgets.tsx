import React from 'react';
import {
  ArrowLeftRight,
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {
  CivilDay,
  digits,
  getWidgetMonthOffset,
  resolveTimeZone,
  WIDGET_KIND_IDS,
  WidgetWorldCityCatalog,
  type WidgetUIState,
} from '@dal/core';
import { WidgetDateHelper } from '../shared/widgetTheme';
import {
  monthShortName,
  WidgetAgendaRow,
  WidgetCard,
  WidgetCountdownBar,
  WidgetMonthGrid,
  WidgetWeatherPill,
} from '../components/WidgetPrimitives';
import type { WidgetViewProps } from './SmallWidgets';

export interface MediumWidgetProps extends WidgetViewProps {
  uiState: WidgetUIState;
}

// #4 Today + Live Agenda Split
export const TodayAgendaSplitWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const todayItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today));
  const visible = todayItems.slice(0, 4);
  const overdueCount = snapshot.overdue.length;
  const occasion = WidgetDateHelper.firstOccasionText(today, snapshot);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 11 }}>
      <div style={{ width: 136, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: theme.accent, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {WidgetDateHelper.weekdayName(today, fa, !fa)}
          </span>
          <WidgetWeatherPill weather={snapshot.weather} fa={fa} theme={theme} compact />
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
            <span className="tabular-nums" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1 }}>
              {WidgetDateHelper.dayString(today, primary, fa)}
            </span>
            <span style={{ fontSize: 13, fontWeight: 700 }}>{monthShortName(today, primary)}</span>
          </div>
          {snapshot.secondary && snapshot.style.showSecondaryDates && (
            <div className="tabular-nums" style={{ fontSize: 9.5, color: theme.textSecondary, marginTop: 2 }}>
              {WidgetDateHelper.secondaryDate(today, primary)}
            </div>
          )}
        </div>

        <div style={{ fontSize: 9, color: theme.textSecondary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {occasion ? `✦ ${occasion}` : WidgetDateHelper.yearProgressInfo(today, primary, fa).remainingText}
        </div>
      </div>

      <div style={{ width: 0.75, background: theme.divider }} />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700 }}>{fa ? 'برنامه امروز' : "Today's Agenda"}</span>
          {overdueCount > 0 && (
            <span style={{ fontSize: 9, fontWeight: 700, color: theme.overdueTint, background: theme.pillFill, padding: '2px 6px', borderRadius: 999 }}>
              {fa ? `${digits(overdueCount)} معوقه` : `${overdueCount} overdue`}
            </span>
          )}
        </div>

        {visible.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', fontSize: 10.5, color: theme.textSecondary }}>
            {fa ? 'امروز برنامه یا کاری ثبت نشده' : 'Clear schedule today'}
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5.5 }}>
            {visible.map((item) => (
              <WidgetAgendaRow key={item.rowID} item={item} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
            ))}
          </div>
        )}

        {todayItems.length > visible.length && (
          <div style={{ fontSize: 9, fontWeight: 700, color: theme.accent }}>
            {fa ? `+${digits(todayItems.length - visible.length)} مورد دیگر` : `+${todayItems.length - visible.length} more`}
          </div>
        )}
      </div>
    </div>
  );
};

// #5 Compact Month Mini-Grid
export const CompactMonthMiniGridWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today, uiState }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const offset = getWidgetMonthOffset(uiState, WIDGET_KIND_IDS.compactMonthGrid);
  const shownMonth = offset === 0 ? today : today.moveMonth(offset, primary);
  const titleText =
    offset === 0
      ? WidgetDateHelper.dayMonthYearTitle(today, primary)
      : WidgetDateHelper.monthYearTitle(shownMonth, primary);
  const progress = WidgetDateHelper.yearProgressInfo(today, primary, fa);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 10 }}>
      <div style={{ width: 142, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
            <span className="tabular-nums" style={{ fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {titleText}
            </span>
            <div dir="ltr" className="no-drag" style={{ display: 'flex', gap: 3 }}>
              <button
                onClick={() => void window.dal.stepMonthOffset({ delta: -1, widgetKind: WIDGET_KIND_IDS.compactMonthGrid })}
                style={navBtnStyle(theme)}
              >
                <ChevronLeft size={10} />
              </button>
              <button
                onClick={() => void window.dal.stepMonthOffset({ delta: 1, widgetKind: WIDGET_KIND_IDS.compactMonthGrid })}
                style={navBtnStyle(theme)}
              >
                <ChevronRight size={10} />
              </button>
            </div>
          </div>
          <div
            className="no-drag"
            onClick={() => void window.dal.stepMonthOffset({ delta: 0, widgetKind: WIDGET_KIND_IDS.compactMonthGrid })}
            style={{ fontSize: 9.5, color: theme.textSecondary, marginTop: 2, cursor: 'pointer' }}
          >
            {WidgetDateHelper.fullHeaderDate(today, primary === 'persian' ? 'gregorian' : 'persian', primary !== 'persian')}
          </div>
        </div>

        <div
          className="no-drag"
          onClick={() => void window.dal.stepMonthOffset({ delta: 0, widgetKind: WIDGET_KIND_IDS.compactMonthGrid })}
          style={{ cursor: 'pointer' }}
        >
          <WidgetCard theme={theme} radius={9} padding="6px 8px">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, marginBottom: 4 }}>
              <span style={{ fontWeight: 700, color: offset === 0 ? theme.textPrimary : theme.accent }}>
                {fa ? `امروز ${WidgetDateHelper.dayMonthShort(today, primary)}` : `Today · ${WidgetDateHelper.dayMonthShort(today, primary)}`}
              </span>
              <span className="tabular-nums" style={{ color: theme.textSecondary }}>{progress.percentText}</span>
            </div>
            <div style={{ height: 4, borderRadius: 999, background: theme.divider, overflow: 'hidden', marginBottom: 4 }}>
              <div style={{ height: '100%', width: `${Math.max(3, progress.fraction * 100)}%`, background: theme.accentBar, borderRadius: 999 }} />
            </div>
            <div style={{ fontSize: 8.5, color: theme.textSecondary }}>{progress.remainingText}</div>
          </WidgetCard>
        </div>

        <div style={{ display: 'flex', gap: 10, fontSize: 8.5, color: theme.textSecondary }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: theme.eventDot }} />
            {fa ? 'رویداد' : 'Event'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: theme.taskDot }} />
            {fa ? 'کار' : 'Task'}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>
        <WidgetMonthGrid monthAnchor={shownMonth} today={today} snapshot={snapshot} theme={theme} compact showTodayCircle={false} />
      </div>
    </div>
  );
};

// #6 Up Next & Nowruz Strip
export const UpNextNowruzStripWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today, now }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const todayItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today));
  const nextEvent = todayItems.find((i) => i.kind === 'event' && (i.startMs === undefined || i.startMs >= now.getTime()));
  const topTask = todayItems.find((i) => i.kind === 'task' && !i.done);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 8 }}>
      <WidgetCountdownBar day={today} primary={primary} fa={fa} theme={theme} compact />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, flex: 1 }}>
        <WidgetCard theme={theme} radius={11} padding="8px 10px" style={{ justifyContent: 'space-between' }}>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: theme.eventDot }}>{fa ? 'رویداد بعدی' : 'NEXT EVENT'}</span>
          {nextEvent ? (
            <WidgetAgendaRow item={nextEvent} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
          ) : (
            <span style={{ fontSize: 10, color: theme.textSecondary }}>{fa ? 'رویدادی نیست' : 'No more events'}</span>
          )}
        </WidgetCard>

        <WidgetCard theme={theme} radius={11} padding="8px 10px" style={{ justifyContent: 'space-between' }}>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: theme.taskDot }}>{fa ? 'کار اولویت‌دار' : 'TOP TASK'}</span>
          {topTask ? (
            <WidgetAgendaRow item={topTask} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
          ) : (
            <span style={{ fontSize: 10, color: theme.textSecondary }}>{fa ? 'کاری باقی نمانده' : 'No open tasks'}</span>
          )}
        </WidgetCard>
      </div>
    </div>
  );
};

// #7 Holidays & Observances
export const HolidaysHorizonWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const upcoming = WidgetDateHelper.upcomingHolidays(today, snapshot, 3);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 7 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11.5, fontWeight: 700 }}>{fa ? 'تعطیلات و مناسبت‌های پیش‌رو' : 'Upcoming Holidays & Observances'}</span>
        <span style={{ fontSize: 9.5, color: theme.textSecondary }}>{WidgetDateHelper.dayMonthShort(today, primary)}</span>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5 }}>
        {upcoming.map((h) => (
          <WidgetCard key={h.id} theme={theme} radius={9} padding="5px 9px" style={{ flex: 1, justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: h.isHoliday ? theme.holiday : theme.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {h.title}
              </span>
              <span className="tabular-nums" style={{ fontSize: 9.5, color: theme.textSecondary, flexShrink: 0 }}>
                {WidgetDateHelper.dayMonthShort(h.day, primary)} · {fa ? `${digits(h.daysAway)} روز` : `${h.daysAway}d`}
              </span>
            </div>
          </WidgetCard>
        ))}
      </div>
    </div>
  );
};

// #14 7-Day Week Strip + Agenda
export const WeekStripAgendaWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const wd = today.parts(primary).weekday; // 1=Sun..7=Sat
  const offsetFromWeekStart = primary === 'persian' ? (wd === 7 ? 0 : wd) : wd - 1;
  const weekStart = today.adding(-offsetFromWeekStart);
  const days = Array.from({ length: 7 }, (_, i) => weekStart.adding(i));
  const todayItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today)).slice(0, 2);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 7 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {days.map((d) => {
          const isToday = d.equals(today);
          const isHol = WidgetDateHelper.isDayHoliday(d, snapshot);
          const hasEv = snapshot.items.some((i) => i.kind === 'event' && CivilDay.fromJSON(i.day).equals(d));
          const hasTk = snapshot.items.some((i) => i.kind === 'task' && !i.done && CivilDay.fromJSON(i.day).equals(d));
          return (
            <div
              key={d.iso}
              style={{
                borderRadius: 10,
                padding: '4px 2px',
                background: isToday ? theme.accentBar : theme.cardFill,
                border: `0.75px solid ${isToday ? theme.accentBar : theme.cardStroke}`,
                color: isToday ? '#fff' : isHol ? theme.holiday : theme.textPrimary,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <span style={{ fontSize: 8.5, opacity: isToday ? 0.9 : 0.7 }}>{WidgetDateHelper.weekdayName(d, fa, true).slice(0, 3)}</span>
              <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 700 }}>{WidgetDateHelper.dayString(d, primary, fa)}</span>
              <div style={{ display: 'flex', gap: 2, height: 4 }}>
                {hasEv && <span style={{ width: 4, height: 4, borderRadius: '50%', background: isToday ? '#fff' : theme.eventDot }} />}
                {hasTk && <span style={{ width: 4, height: 4, borderRadius: '50%', background: isToday ? '#FDE68A' : theme.taskDot }} />}
              </div>
            </div>
          );
        })}
      </div>

      <WidgetCard theme={theme} radius={10} padding="6px 9px" style={{ flex: 1, justifyContent: 'center', gap: 4 }}>
        {todayItems.length === 0 ? (
          <span style={{ fontSize: 10.5, color: theme.textSecondary }}>{fa ? 'امروز برنامه‌ای نیست' : 'No agenda items today'}</span>
        ) : (
          todayItems.map((item) => (
            <WidgetAgendaRow key={item.rowID} item={item} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
          ))
        )}
      </WidgetCard>
    </div>
  );
};

// #15 World Clocks & Dual Date
export const WorldClocksDualBarWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today, now, instance }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const ids = instance?.worldClockCityIds ?? ['tehran-ir', 'london-gb', 'toronto-ca'];
  const cities = ids.map((id, idx) => WidgetWorldCityCatalog.cityFor(id) ?? WidgetWorldCityCatalog.all[idx]!);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11.5, fontWeight: 700 }}>{WidgetDateHelper.fullHeaderDate(today, primary, fa)}</span>
        <span style={{ fontSize: 9.5, color: theme.textSecondary }}>{WidgetDateHelper.secondaryDate(today, primary)}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, flex: 1 }}>
        {cities.map((city) => (
          <WidgetCard key={city.id} theme={theme} radius={11} padding="8px 9px" style={{ justifyContent: 'space-between' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700 }}>{fa ? city.fa : city.en}</div>
            <div className="tabular-nums" style={{ fontSize: 19, fontWeight: 700, color: theme.accent }}>
              {WidgetDateHelper.clockString(now, city.tz, fa)}
            </div>
            <div dir="ltr" style={{ fontSize: 8.5, color: theme.textSecondary }}>{WidgetDateHelper.utcOffset(city.tz, now)}</div>
          </WidgetCard>
        ))}
      </div>
    </div>
  );
};

// #16 Seasons & Milestones
export const PersianSeasonsMilestonesWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const season = WidgetDateHelper.seasonState(today, primary, fa);
  const milestones = WidgetDateHelper.nextMilestones(today, primary, snapshot.secondary && snapshot.style.showSecondaryDates, fa).slice(0, 3);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 10 }}>
      <div style={{ width: 155, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700 }}>{season.currentName}</div>
          <div style={{ fontSize: 9.5, color: theme.textSecondary }}>
            {fa ? `روز ${digits(season.dayInSeason)} از ${digits(season.seasonLength)}` : `Day ${season.dayInSeason} of ${season.seasonLength}`}
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {season.segments.map((seg, i) => (
            <div key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, marginBottom: 2 }}>
                <span style={{ fontWeight: seg.active ? 700 : 400 }}>{seg.name}</span>
                <span className="tabular-nums">{fa ? `${digits(Math.round(seg.fraction * 100))}٪` : `${Math.round(seg.fraction * 100)}%`}</span>
              </div>
              <div style={{ height: 4, borderRadius: 999, background: theme.divider, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${seg.fraction * 100}%`, background: theme.accentBar, borderRadius: 999 }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ width: 0.75, background: theme.divider }} />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700 }}>{fa ? 'رویدادهای فصلی' : 'Upcoming Milestones'}</div>
        {milestones.map((m) => (
          <WidgetCard key={m.id} theme={theme} radius={9} padding="5px 8px" style={{ flex: 1, justifyContent: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.title}</span>
              <span className="tabular-nums" style={{ fontSize: 9, fontWeight: 700, color: theme.accent, flexShrink: 0 }}>
                {fa ? `${digits(m.daysAway)} روز` : `${m.daysAway}d`}
              </span>
            </div>
            <div style={{ fontSize: 8.5, color: theme.textSecondary }}>{m.dateLabel}</div>
          </WidgetCard>
        ))}
      </div>
    </div>
  );
};

// #17 Quick Actions & Overdue
export const QuickActionsOverdueRadarWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today }) => {
  const fa = snapshot.fa;
  const overdue = snapshot.overdue;
  const buttons = [
    { label: fa ? 'رویداد' : 'Event', icon: <CalendarPlus size={14} />, url: `dalcalendar://new?kind=event&day=${today.iso}` },
    { label: fa ? 'کار' : 'Task', icon: <Plus size={14} />, url: `dalcalendar://new?kind=task&day=${today.iso}` },
    { label: fa ? 'امروز' : 'Today', icon: <Calendar size={14} />, url: 'dalcalendar://today' },
    { label: fa ? 'تبدیل' : 'Convert', icon: <ArrowLeftRight size={14} />, url: `dalcalendar://convert?day=${today.iso}` },
  ];

  return (
    <div style={{ display: 'flex', height: '100%', gap: 10 }}>
      <div style={{ width: 132, display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: 6, flexShrink: 0 }}>
        {buttons.map((b, i) => (
          <button
            key={i}
            className="no-drag"
            onClick={() => void window.dal.openDeepLink(b.url)}
            style={{
              borderRadius: 10,
              border: `0.75px solid ${theme.cardStroke}`,
              background: theme.cardFill,
              color: theme.textPrimary,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              cursor: 'pointer',
            }}
          >
            <span style={{ color: theme.accent }}>{b.icon}</span>
            <span style={{ fontSize: 9.5, fontWeight: 700 }}>{b.label}</span>
          </button>
        ))}
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: theme.overdueTint }}>{fa ? 'کارهای معوقه' : 'Overdue Tasks'}</span>
          <span className="tabular-nums" style={{ fontSize: 9.5, fontWeight: 700, color: theme.overdueTint }}>
            {WidgetDateHelper.num(overdue.length, fa)}
          </span>
        </div>
        <WidgetCard theme={theme} radius={10} padding="7px 9px" style={{ flex: 1, gap: 5, justifyContent: overdue.length ? 'flex-start' : 'center' }}>
          {overdue.length === 0 ? (
            <span style={{ fontSize: 10.5, color: theme.textSecondary, textAlign: 'center' }}>{fa ? 'هیچ کار معوقه‌ای ندارید' : 'All caught up!'}</span>
          ) : (
            overdue.slice(0, 4).map((ov) => (
              <WidgetAgendaRow
                key={ov.rowID}
                item={ov}
                snapshot={snapshot}
                theme={theme}
                fontSize={10}
                metaSize={8.5}
                customMeta={WidgetDateHelper.dayMonthShort(CivilDay.fromJSON(ov.day), snapshot.persianPrimary ? 'persian' : 'gregorian')}
              />
            ))
          )}
        </WidgetCard>
      </div>
    </div>
  );
};

function navBtnStyle(theme: { pillFill: string; textPrimary: string }): React.CSSProperties {
  return {
    width: 18,
    height: 18,
    borderRadius: '50%',
    border: 'none',
    background: theme.pillFill,
    color: theme.textPrimary,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  };
}
