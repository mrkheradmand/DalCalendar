import React from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  CivilDay,
  digits,
  getWidgetAgendaPage,
  getWidgetMonthOffset,
  heading,
  PERSIAN_MONTHS,
  resolveTimeZone,
  subtitle,
  WESTERN_MONTHS,
  WIDGET_KIND_IDS,
} from '@dal/core';
import { WidgetDateHelper } from '../shared/widgetTheme';
import {
  WidgetAgendaRow,
  WidgetCard,
  WidgetCountdownBar,
  WidgetMonthGrid,
  WidgetWeatherPill,
} from '../components/WidgetPrimitives';
import type { MediumWidgetProps } from './MediumWidgets';

// #8 Full Dual-Calendar Monthly Glass & #31 Full Month (Crossed Days)
export const FullDualCalendarMonthlyWidget: React.FC<
  MediumWidgetProps & { strikePassedDays?: boolean; showAddEventButton?: boolean }
> = ({ snapshot, theme, today, strikePassedDays = false, showAddEventButton = false }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 22 }}>
        <WidgetWeatherPill weather={snapshot.weather} fa={fa} theme={theme} compact />
        <span style={{ fontSize: 11.5, fontWeight: 700, textAlign: 'center' }}>
          {fa
            ? `امروز: ${WidgetDateHelper.fullHeaderDate(today, primary, true)}`
            : `Today · ${WidgetDateHelper.fullHeaderDate(today, primary, false)}`}
        </span>
        {showAddEventButton ? (
          <button
            className="no-drag"
            onClick={() => void window.dal.openDeepLink(`dalcalendar://new?kind=event&day=${today.iso}`)}
            style={{ width: 22, height: 22, borderRadius: 999, border: 'none', background: theme.pillFill, color: theme.accentBar, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Plus size={13} />
          </button>
        ) : (
          <span style={{ width: 22 }} />
        )}
      </div>

      <WidgetCountdownBar day={today} primary={primary} fa={fa} theme={theme} />

      <WidgetCard theme={theme} radius={15} padding="9px 10px" style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>{heading(today, primary)}</span>
          <span style={{ fontSize: 10.5, color: theme.textSecondary }}>{subtitle(today, primary)}</span>
        </div>
        <WidgetMonthGrid
          monthAnchor={today}
          today={today}
          snapshot={snapshot}
          theme={theme}
          expanded
          showTodayCircle={false}
          strikePassedDays={strikePassedDays}
        />
      </WidgetCard>
    </div>
  );
};

// #18 Dual-Month 60-Day Planner
export const DualMonthPlannerWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today }) => {
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const nextMonth = today.moveMonth(1, primary);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 8 }}>
      <WidgetCard theme={theme} radius={13} padding="8px 10px" style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 700 }}>{heading(today, primary)}</span>
          <span style={{ fontSize: 9.5, color: theme.textSecondary }}>{subtitle(today, primary)}</span>
        </div>
        <WidgetMonthGrid monthAnchor={today} today={today} snapshot={snapshot} theme={theme} compact showTodayCircle />
      </WidgetCard>

      <WidgetCard theme={theme} radius={13} padding="8px 10px" style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 12, fontWeight: 700 }}>{heading(nextMonth, primary)}</span>
          <span style={{ fontSize: 9.5, color: theme.textSecondary }}>{subtitle(nextMonth, primary)}</span>
        </div>
        <WidgetMonthGrid monthAnchor={nextMonth} today={today} snapshot={snapshot} theme={theme} compact showTodayCircle={false} />
      </WidgetCard>
    </div>
  );
};

// #9 Agenda Command Center
export const AgendaCommandCenterWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today, uiState }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const tomorrow = today.adding(1);
  const todayItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today));
  const overdueItems = snapshot.overdue;
  const tomorrowItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(tomorrow));

  const pageSize = overdueItems.length > 0 ? 4 : 5;
  const totalPages = Math.max(1, Math.ceil(todayItems.length / pageSize));
  const safePage = Math.min(Math.max(0, getWidgetAgendaPage(uiState, WIDGET_KIND_IDS.agendaCommandCenter)), totalPages - 1);
  const visibleToday = todayItems.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const eventsCount = todayItems.filter((i) => i.kind === 'event').length;
  const tasksCount = todayItems.filter((i) => i.kind === 'task').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 7 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>{WidgetDateHelper.fullHeaderDate(today, primary, fa)}</div>
          <div style={{ fontSize: 9.5, color: theme.textSecondary }}>
            {WidgetDateHelper.secondaryDate(today, primary)} · {WidgetDateHelper.yearProgressInfo(today, primary, fa).remainingText}
          </div>
        </div>
        <WidgetWeatherPill weather={snapshot.weather} fa={fa} theme={theme} />
      </div>

      <div style={{ height: 0.75, background: theme.divider }} />

      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 700 }}>{fa ? 'امروز' : 'Today'}</span>
            <span style={{ fontSize: 9.5, color: theme.textSecondary }}>
              {fa ? `${digits(eventsCount)} رویداد · ${digits(tasksCount)} کار` : `${eventsCount} ev · ${tasksCount} tasks`}
            </span>
          </div>
          {totalPages > 1 && (
            <div dir="ltr" className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                onClick={() => void window.dal.stepAgendaPage({ delta: -1, pageCount: totalPages, widgetKind: WIDGET_KIND_IDS.agendaCommandCenter })}
                style={smallCircleBtn(theme)}
              >
                <ChevronLeft size={9} />
              </button>
              <span className="tabular-nums" style={{ fontSize: 9, fontWeight: 700, color: theme.textSecondary }}>
                {WidgetDateHelper.num(safePage + 1, fa)}/{WidgetDateHelper.num(totalPages, fa)}
              </span>
              <button
                onClick={() => void window.dal.stepAgendaPage({ delta: 1, pageCount: totalPages, widgetKind: WIDGET_KIND_IDS.agendaCommandCenter })}
                style={smallCircleBtn(theme)}
              >
                <ChevronRight size={9} />
              </button>
            </div>
          )}
        </div>

        <WidgetCard theme={theme} radius={12} padding="7px 9px" style={{ flex: 1, gap: 5 }}>
          {visibleToday.length === 0 ? (
            <div style={{ fontSize: 10.5, color: theme.textSecondary }}>{fa ? 'امروز برنامه یا کاری ثبت نشده' : 'No events or tasks today'}</div>
          ) : (
            visibleToday.map((item) => (
              <WidgetAgendaRow key={item.rowID} item={item} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
            ))
          )}
        </WidgetCard>
      </div>

      {overdueItems[0] && (
        <WidgetCard theme={theme} radius={10} padding="5px 9px">
          <WidgetAgendaRow
            item={overdueItems[0]}
            snapshot={snapshot}
            theme={theme}
            fontSize={10}
            metaSize={8.5}
            customMeta={
              overdueItems.length > 1
                ? fa
                  ? `معوقه (+${digits(overdueItems.length - 1)})`
                  : `Overdue (+${overdueItems.length - 1})`
                : fa
                  ? 'معوقه'
                  : 'Overdue'
            }
          />
        </WidgetCard>
      )}

      <WidgetCard theme={theme} radius={10} padding="5px 9px">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 9.5, fontWeight: 700, color: theme.textSecondary }}>
            {fa ? 'فردا' : 'Tomorrow'}
          </span>
          <span style={{ fontSize: 10, color: theme.textPrimary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }}>
            {tomorrowItems[0] ? tomorrowItems[0].title : fa ? 'برنامه‌ای نیست' : 'Clear'}
          </span>
        </div>
      </WidgetCard>
    </div>
  );
};

// #19 Daily Time-Blocking
export const DailyTimeBlockingWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today, now }) => {
  const fa = snapshot.fa;
  const tz = resolveTimeZone(snapshot.timeZoneID);
  const todayItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today));
  const timedEvents = todayItems.filter((i) => i.kind === 'event' && i.startMs !== undefined);
  const openTasks = todayItems.filter((i) => i.kind === 'task');
  const { hour: curHour, minute: curMin } = WidgetDateHelper.clockParts(now, tz);
  const slots = [8, 10, 12, 14, 16, 18, 20];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 7 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, fontWeight: 700 }}>{WidgetDateHelper.fullHeaderDate(today, snapshot.persianPrimary ? 'persian' : 'gregorian', fa)}</span>
        <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: theme.accent }}>
          {WidgetDateHelper.clockString(now, tz, fa)}
        </span>
      </div>

      <WidgetCard theme={theme} radius={12} padding="8px 10px" style={{ flex: 1, gap: 4, justifyContent: 'space-between' }}>
        {slots.map((h) => {
          const matching = timedEvents.filter((ev) => {
            const c = WidgetDateHelper.clockParts(new Date(ev.startMs!), tz);
            return c.hour >= h && c.hour < h + 2;
          });
          const isCurrentSlot = curHour >= h && curHour < h + 2;
          return (
            <div key={h} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 24 }}>
              <span dir="ltr" className="tabular-nums" style={{ width: 34, fontSize: 9.5, color: isCurrentSlot ? theme.accent : theme.textSecondary, fontWeight: isCurrentSlot ? 700 : 500 }}>
                {String(h).padStart(2, '0')}:00
              </span>
              <div style={{ flex: 1, height: 1, background: isCurrentSlot ? theme.accentBar : theme.divider, position: 'relative' }}>
                {isCurrentSlot && (
                  <span style={{ position: 'absolute', top: -3, left: `${((curHour - h) * 60 + curMin) / 120 * 100}%`, width: 7, height: 7, borderRadius: '50%', background: theme.accentBar }} />
                )}
              </div>
              <div style={{ minWidth: 120, maxWidth: 185, textAlign: fa ? 'left' : 'right', fontSize: 10, fontWeight: 600, color: matching[0] ? theme.textPrimary : theme.textMuted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {matching[0] ? matching[0].title : '—'}
              </div>
            </div>
          );
        })}
      </WidgetCard>

      <WidgetCard theme={theme} radius={11} padding="6px 9px" style={{ gap: 4 }}>
        <div style={{ fontSize: 9.5, fontWeight: 700, color: theme.textSecondary }}>{fa ? 'کارهای امروز' : 'Tasks'}</div>
        {openTasks.length === 0 ? (
          <div style={{ fontSize: 10, color: theme.textSecondary }}>{fa ? 'کاری ثبت نشده' : 'No tasks'}</div>
        ) : (
          openTasks.slice(0, 2).map((t) => (
            <WidgetAgendaRow key={t.rowID} item={t} snapshot={snapshot} theme={theme} fontSize={10} metaSize={8.5} />
          ))
        )}
      </WidgetCard>
    </div>
  );
};

// #10 Panoramic Studio Board (Extra Large)
export const PanoramicDesktopBoardWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today, uiState }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const offset = getWidgetMonthOffset(uiState, WIDGET_KIND_IDS.panoramicBoard);
  const shownMonth = offset === 0 ? today : today.moveMonth(offset, primary);
  const headerMonthTitle = offset === 0 ? WidgetDateHelper.dayMonthYearTitle(today, primary) : WidgetDateHelper.monthYearTitle(shownMonth, primary);

  const todayItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today));
  const tomorrowFirst = snapshot.items.find((i) => CivilDay.fromJSON(i.day).equals(today.adding(1)));
  const nextHoliday = WidgetDateHelper.upcomingHolidays(today, snapshot, 1)[0];
  const occasion = WidgetDateHelper.firstOccasionText(today, snapshot);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 14 }}>
      {/* Month Pane */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div className="tabular-nums" style={{ fontSize: 15, fontWeight: 700 }}>{headerMonthTitle}</div>
            <div style={{ fontSize: 10, color: theme.textSecondary }}>{subtitle(shownMonth, primary)}</div>
          </div>
          <div dir="ltr" className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button onClick={() => void window.dal.stepMonthOffset({ delta: -1, widgetKind: WIDGET_KIND_IDS.panoramicBoard })} style={smallCircleBtn(theme, 21)}>
              <ChevronLeft size={11} />
            </button>
            <button
              onClick={() => void window.dal.stepMonthOffset({ delta: 0, widgetKind: WIDGET_KIND_IDS.panoramicBoard })}
              style={{ border: 'none', borderRadius: 999, padding: '3px 9px', background: theme.pillFill, color: theme.textPrimary, fontSize: 9.5, fontWeight: 700, cursor: 'pointer' }}
            >
              {fa ? 'امروز' : 'Today'}
            </button>
            <button onClick={() => void window.dal.stepMonthOffset({ delta: 1, widgetKind: WIDGET_KIND_IDS.panoramicBoard })} style={smallCircleBtn(theme, 21)}>
              <ChevronRight size={11} />
            </button>
          </div>
        </div>

        <WidgetCard theme={theme} radius={14} padding="7px 9px" style={{ flex: 1 }}>
          <WidgetMonthGrid monthAnchor={shownMonth} today={today} snapshot={snapshot} theme={theme} expanded showTodayCircle />
        </WidgetCard>

        <WidgetCountdownBar day={today} primary={primary} fa={fa} theme={theme} />
      </div>

      <div style={{ width: 0.75, background: theme.divider }} />

      {/* Agenda & Info Pane */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 700 }}>{WidgetDateHelper.fullHeaderDate(today, primary, fa)}</div>
            <div style={{ fontSize: 10, color: theme.textSecondary }}>
              {occasion ? `✦ ${occasion}` : WidgetDateHelper.secondaryDate(today, primary)}
            </div>
          </div>
          <WidgetWeatherPill weather={snapshot.weather} fa={fa} theme={theme} />
        </div>

        <WidgetCard theme={theme} radius={13} padding="8px 10px" style={{ flex: 1, gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700 }}>{fa ? 'برنامه امروز' : "Today's Agenda"}</span>
            {snapshot.overdue.length > 0 && (
              <span style={{ fontSize: 9, fontWeight: 700, color: theme.overdueTint }}>
                {fa ? `${digits(snapshot.overdue.length)} معوقه` : `${snapshot.overdue.length} overdue`}
              </span>
            )}
          </div>
          {todayItems.length === 0 ? (
            <div style={{ fontSize: 11, color: theme.textSecondary }}>{fa ? 'امروز برنامه یا کاری ثبت نشده' : 'Clear schedule today'}</div>
          ) : (
            todayItems.slice(0, 5).map((item) => (
              <WidgetAgendaRow key={item.rowID} item={item} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
            ))
          )}
        </WidgetCard>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <WidgetCard theme={theme} radius={11} padding="7px 9px">
            <div style={{ fontSize: 9, fontWeight: 700, color: theme.textSecondary }}>{fa ? 'فردا' : 'TOMORROW'}</div>
            <div style={{ fontSize: 10.5, fontWeight: 600, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {tomorrowFirst ? tomorrowFirst.title : fa ? 'آزاد' : 'Free day'}
            </div>
          </WidgetCard>

          <WidgetCard theme={theme} radius={11} padding="7px 9px">
            <div style={{ fontSize: 9, fontWeight: 700, color: theme.holiday }}>{fa ? 'تعطیلی بعدی' : 'NEXT HOLIDAY'}</div>
            <div style={{ fontSize: 10.5, fontWeight: 600, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {nextHoliday ? `${nextHoliday.title} (${fa ? `${digits(nextHoliday.daysAway)}ر` : `${nextHoliday.daysAway}d`})` : '—'}
            </div>
          </WidgetCard>
        </div>
      </div>
    </div>
  );
};

// #20 Year-at-a-Glance Board (Extra Large)
export const YearGlancePaginatedBoardWidget: React.FC<MediumWidgetProps> = ({ snapshot, theme, today, uiState }) => {
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const curMonth = today.parts(primary).month;
  const names = primary === 'persian' ? PERSIAN_MONTHS : WESTERN_MONTHS;
  const info = WidgetDateHelper.yearProgressInfo(today, primary, fa);

  const todayItems = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today));
  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(todayItems.length / pageSize));
  const safePage = Math.min(Math.max(0, getWidgetAgendaPage(uiState, WIDGET_KIND_IDS.yearGlanceBoard)), totalPages - 1);
  const visible = todayItems.slice(safePage * pageSize, (safePage + 1) * pageSize);
  const upcoming = WidgetDateHelper.upcomingHolidays(today, snapshot, 2);

  return (
    <div style={{ display: 'flex', height: '100%', gap: 14 }}>
      {/* 12-Month Map */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>
            {fa ? `نمای سال ${digits(today.parts(primary).year)}` : `Year ${today.parts(primary).year}`}
          </span>
          <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 700, color: theme.accent }}>{info.percentText}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(4, 1fr)', gap: 6, flex: 1 }}>
          {names.map((name, idx) => {
            const m = idx + 1;
            const past = m < curMonth;
            const current = m === curMonth;
            return (
              <WidgetCard
                key={m}
                theme={theme}
                radius={10}
                padding="6px 8px"
                accentBorder={current ? theme.accentBar : undefined}
                style={{ justifyContent: 'space-between', opacity: past ? 0.72 : 1 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 700 }}>
                  <span style={{ color: current ? theme.accent : theme.textPrimary }}>{name}</span>
                  <span className="tabular-nums" style={{ color: theme.textSecondary }}>{WidgetDateHelper.num(m, fa)}</span>
                </div>
                <div style={{ height: 4, borderRadius: 999, background: theme.divider, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: past ? '100%' : current ? `${Math.round((today.parts(primary).day / 30) * 100)}%` : '0%',
                      background: theme.accentBar,
                      borderRadius: 999,
                    }}
                  />
                </div>
              </WidgetCard>
            );
          })}
        </div>

        <WidgetCountdownBar day={today} primary={primary} fa={fa} theme={theme} />
      </div>

      <div style={{ width: 0.75, background: theme.divider }} />

      {/* Paginated Agenda + Upcoming Occasions */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 13.5, fontWeight: 700 }}>{WidgetDateHelper.fullHeaderDate(today, primary, fa)}</span>
          {totalPages > 1 && (
            <div dir="ltr" className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button onClick={() => void window.dal.stepAgendaPage({ delta: -1, pageCount: totalPages, widgetKind: WIDGET_KIND_IDS.yearGlanceBoard })} style={smallCircleBtn(theme)}>
                <ChevronLeft size={10} />
              </button>
              <span className="tabular-nums" style={{ fontSize: 9.5, fontWeight: 700 }}>
                {WidgetDateHelper.num(safePage + 1, fa)}/{WidgetDateHelper.num(totalPages, fa)}
              </span>
              <button onClick={() => void window.dal.stepAgendaPage({ delta: 1, pageCount: totalPages, widgetKind: WIDGET_KIND_IDS.yearGlanceBoard })} style={smallCircleBtn(theme)}>
                <ChevronRight size={10} />
              </button>
            </div>
          )}
        </div>

        <WidgetCard theme={theme} radius={13} padding="9px 10px" style={{ flex: 1, gap: 6 }}>
          {visible.length === 0 ? (
            <div style={{ fontSize: 11, color: theme.textSecondary }}>{fa ? 'امروز موردی نیست' : 'Clear schedule today'}</div>
          ) : (
            visible.map((item) => (
              <WidgetAgendaRow key={item.rowID} item={item} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
            ))
          )}
        </WidgetCard>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {upcoming.map((u) => (
            <WidgetCard key={u.id} theme={theme} radius={10} padding="6px 9px">
              <div style={{ fontSize: 9.5, fontWeight: 700, color: u.isHoliday ? theme.holiday : theme.accent, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {u.title}
              </div>
              <div style={{ fontSize: 8.5, color: theme.textSecondary }}>
                {WidgetDateHelper.dayMonthShort(u.day, primary)} · {fa ? `${digits(u.daysAway)} روز` : `${u.daysAway}d`}
              </div>
            </WidgetCard>
          ))}
        </div>
      </div>
    </div>
  );
};

function smallCircleBtn(theme: { pillFill: string; textPrimary: string }, size = 18): React.CSSProperties {
  return {
    width: size,
    height: size,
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
