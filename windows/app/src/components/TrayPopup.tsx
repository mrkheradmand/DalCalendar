import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  LayoutGrid,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react';
import {
  AgendaSearch,
  CivilDay,
  digits,
  heading,
  occasions,
  regionalHolidays,
  resolveTimeZone,
  shouldShowOccasion,
  subtitle,
  type AgendaSearchCategory,
  type OccasionCategory,
} from '@dal/core';
import type { DalAppState } from '../shared/dalTypes';
import { resolveWidgetTheme, WidgetDateHelper } from '../shared/widgetTheme';
import { WidgetAgendaRow, WidgetCountdownBar, WidgetMonthGrid, WidgetWeatherPill } from './WidgetPrimitives';

export const TrayPopup: React.FC<{
  state: DalAppState;
  initialDayISO?: string;
}> = ({ state, initialDayISO }) => {
  const { snapshot, options, systemDark } = state;
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const tz = resolveTimeZone(options.timeZoneID);
  const today = CivilDay.fromDate(new Date(), tz);

  const [selected, setSelected] = useState<CivilDay>(() =>
    initialDayISO ? CivilDay.parseISO(initialDayISO) ?? today : today,
  );
  const [overdueOpen, setOverdueOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<AgendaSearchCategory | 'all'>('all');

  useEffect(() => {
    if (initialDayISO) {
      const parsed = CivilDay.parseISO(initialDayISO);
      if (parsed) setSelected(parsed);
    }
  }, [initialDayISO]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false);
          return;
        }
        void window.dal.closeSelf();
        return;
      }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter') setSelected(today);
      else if (e.key === 'ArrowLeft') setSelected((d) => d.adding(primary === 'persian' ? 1 : -1));
      else if (e.key === 'ArrowRight') setSelected((d) => d.adding(primary === 'persian' ? -1 : 1));
      else if (e.key === 'ArrowUp') setSelected((d) => d.adding(-7));
      else if (e.key === 'ArrowDown') setSelected((d) => d.adding(7));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [primary, today, searchOpen]);

  const theme = resolveWidgetTheme(
    { ...options.widgetStyle, preset: 'system' },
    systemDark,
    options.countdownColor,
  );

  const rows = snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(selected));
  const overdue = selected.equals(today) ? snapshot.overdue : [];
  const tomorrow = selected.equals(today)
    ? snapshot.items.filter((i) => CivilDay.fromJSON(i.day).equals(today.adding(1)))
    : [];

  const holidayNames = [
    ...occasions(selected)
      .filter((o) => shouldShowOccasion(options, o))
      .map((o) => (fa ? o.fa : o.en) + (o.estimated ? (fa ? ' · پیش‌بینی‌شده' : ' · Estimated') : '')),
    ...regionalHolidays(selected, new Set(snapshot.regions)).map((r) => `${fa ? r.fa : r.en} (${r.region})`),
  ];

  const searchObservances = useMemo(() => {
    if (!searchOpen) return [];
    const cats = new Set<OccasionCategory>();
    if (options.cultural) cats.add('cultural');
    if (options.religious) cats.add('religious');
    if (options.professions) cats.add('professions');
    if (options.international) cats.add('international');
    return AgendaSearch.observances(AgendaSearch.dateRange(today), cats, new Set(snapshot.regions));
  }, [
    searchOpen,
    today.iso,
    options.cultural,
    options.religious,
    options.professions,
    options.international,
    snapshot.regions,
  ]);

  const searchResults = useMemo(() => {
    if (!searchOpen) return [];
    const filterCats: ReadonlySet<AgendaSearchCategory> =
      searchCategory === 'all' ? new Set(['event', 'task', 'observance']) : new Set([searchCategory]);
    return AgendaSearch.results({
      query: searchQuery,
      categories: filterCats,
      today,
      timeZone: tz,
      local: state.agendaItems,
      observances: searchObservances,
    });
  }, [searchOpen, searchQuery, searchCategory, today.iso, tz, state.agendaItems, searchObservances]);

  return (
    <div
      dir={fa ? 'rtl' : 'ltr'}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 18,
        background: theme.background,
        border: `1px solid ${theme.border}`,
        color: theme.textPrimary,
        display: 'flex',
        flexDirection: 'column',
        padding: 12,
        gap: 8,
        overflow: 'hidden',
      }}
    >
      {/* Top Header */}
      <div className="drag-region" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <button
            onClick={() => setSelected(today)}
            style={{
              background: 'transparent',
              border: 'none',
              color: theme.textPrimary,
              textAlign: fa ? 'right' : 'left',
              cursor: 'pointer',
              padding: 0,
            }}
            title={fa ? 'بازگشت به امروز' : 'Jump to Today'}
          >
            <div style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.2 }}>
              {WidgetDateHelper.fullHeaderDate(today, primary, fa)}
            </div>
            {options.secondary && (
              <div style={{ fontSize: 10.5, color: theme.textSecondary }}>
                {WidgetDateHelper.secondaryDate(today, primary)}
              </div>
            )}
          </button>
        </div>

        <div className="no-drag" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <WidgetWeatherPill weather={snapshot.weather} fa={fa} theme={theme} compact />
          <IconBtn
            title={fa ? 'جستجو' : 'Search'}
            theme={theme}
            active={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search size={13} />
          </IconBtn>
          <IconBtn title={fa ? 'گالری ویجت‌ها' : 'Widget Gallery'} theme={theme} onClick={() => void window.dal.openWindow('gallery')}>
            <LayoutGrid size={13} />
          </IconBtn>
          <IconBtn title={fa ? 'تبدیل تاریخ' : 'Convert Date'} theme={theme} onClick={() => void window.dal.openWindow('converter', { day: selected.iso })}>
            <ArrowLeftRight size={13} />
          </IconBtn>
          <IconBtn title={fa ? 'تنظیمات' : 'Settings'} theme={theme} onClick={() => void window.dal.openWindow('settings')}>
            <Settings size={13} />
          </IconBtn>
          <IconBtn title={fa ? 'بستن' : 'Close'} theme={theme} onClick={() => void window.dal.closeSelf()}>
            <X size={13} />
          </IconBtn>
        </div>
      </div>

      {/* Countdown Bar */}
      <WidgetCountdownBar day={today} primary={primary} fa={fa} theme={theme} />

      {searchOpen ? (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            borderRadius: 14,
            padding: 10,
            background: theme.cardFill,
            border: `1px solid ${theme.cardStroke}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={fa ? 'جستجوی رویداد، کار یا مناسبت...' : 'Search events, tasks, or observances...'}
              style={{
                flex: 1,
                borderRadius: 8,
                border: `1px solid ${theme.cardStroke}`,
                background: theme.background,
                color: theme.textPrimary,
                padding: '6px 10px',
                fontSize: 12,
                outline: 'none',
              }}
            />
            <button
              onClick={() => setSearchOpen(false)}
              style={{
                border: 'none',
                borderRadius: 8,
                padding: '6px 10px',
                background: theme.pillFill,
                color: theme.textPrimary,
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {fa ? 'بستن' : 'Done'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {(
              [
                { id: 'all', fa: 'همه', en: 'All' },
                { id: 'event', fa: 'رویداد', en: 'Events' },
                { id: 'task', fa: 'کار', en: 'Tasks' },
                { id: 'observance', fa: 'مناسبت', en: 'Observances' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSearchCategory(cat.id)}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '3px 9px',
                  background: searchCategory === cat.id ? theme.accentBar : theme.pillFill,
                  color: searchCategory === cat.id ? '#fff' : theme.textPrimary,
                  fontSize: 10.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {fa ? cat.fa : cat.en}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {searchResults.length === 0 ? (
              <div style={{ fontSize: 11, color: theme.textSecondary, padding: '12px 4px', textAlign: 'center' }}>
                {fa ? 'موردی یافت نشد.' : 'No matching items found.'}
              </div>
            ) : (
              searchResults.slice(0, 60).map((item) => (
                <button
                  key={`${item.category}:${item.id}:${item.day.iso}`}
                  onClick={() => {
                    setSelected(item.day);
                    setSearchOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    width: '100%',
                    textAlign: fa ? 'right' : 'left',
                    borderRadius: 9,
                    border: `1px solid ${theme.divider}`,
                    background: theme.background,
                    color: theme.textPrimary,
                    padding: '6px 9px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        textDecoration: item.completed ? 'line-through' : 'none',
                        opacity: item.completed ? 0.65 : 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {fa && item.alternateTitle ? item.alternateTitle : item.title}
                    </div>
                    <div style={{ fontSize: 9.5, color: theme.textSecondary }}>
                      {WidgetDateHelper.dayMonthYearTitle(item.day, primary)}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: 999,
                      background: theme.pillFill,
                      color:
                        item.category === 'observance'
                          ? theme.holiday
                          : item.category === 'event'
                            ? theme.eventDot
                            : theme.taskDot,
                      flexShrink: 0,
                    }}
                  >
                    {item.category === 'event'
                      ? fa
                        ? 'رویداد'
                        : 'Event'
                      : item.category === 'task'
                        ? fa
                          ? 'کار'
                          : 'Task'
                        : fa
                          ? 'مناسبت'
                          : 'Observance'}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Month Grid Card */}
          <div
            style={{
              borderRadius: 14,
              padding: '8px 10px',
              background: options.darkMonthGrid ? 'rgba(28, 28, 33, 0.86)' : theme.cardFill,
              border: `1px solid ${theme.cardStroke}`,
              color: options.darkMonthGrid ? '#F4F6FA' : theme.textPrimary,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700 }}>{heading(selected, primary)}</div>
                <div style={{ fontSize: 10, color: theme.textSecondary }}>{subtitle(selected, primary)}</div>
              </div>
              <div dir="ltr" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <IconBtn title={fa ? 'روز قبل' : 'Previous day'} theme={theme} onClick={() => setSelected((d) => d.adding(-1))}>
                  <ChevronLeft size={13} />
                </IconBtn>
                <button
                  onClick={() => setSelected(today)}
                  style={{
                    border: 'none',
                    borderRadius: 999,
                    padding: '3px 8px',
                    background: theme.pillFill,
                    color: theme.textPrimary,
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {fa ? 'امروز' : 'Today'}
                </button>
                <IconBtn title={fa ? 'روز بعد' : 'Next day'} theme={theme} onClick={() => setSelected((d) => d.adding(1))}>
                  <ChevronRight size={13} />
                </IconBtn>
                <IconBtn title={fa ? 'هفته قبل' : 'Previous week'} theme={theme} onClick={() => setSelected((d) => d.adding(-7))}>
                  <ChevronUp size={13} />
                </IconBtn>
                <IconBtn title={fa ? 'هفته بعد' : 'Next week'} theme={theme} onClick={() => setSelected((d) => d.adding(7))}>
                  <ChevronDown size={13} />
                </IconBtn>
              </div>
            </div>

            <WidgetMonthGrid
              monthAnchor={selected}
              today={today}
              snapshot={snapshot}
              theme={theme}
              showTodayCircle={!options.crossOutPastDays}
              strikePassedDays={options.crossOutPastDays}
              selectedDay={selected}
              onSelectDay={setSelected}
            />
          </div>

          {/* Holiday Chips */}
          {holidayNames.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {holidayNames.slice(0, 3).map((name, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: theme.pillFill,
                    color: theme.holiday,
                    fontWeight: 600,
                  }}
                >
                  {name}
                </span>
              ))}
            </div>
          )}

          {/* Agenda Section */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              borderRadius: 14,
              padding: '8px 10px',
              background: theme.cardFill,
              border: `1px solid ${theme.cardStroke}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700 }}>
                {selected.equals(today)
                  ? fa
                    ? 'برنامه امروز'
                    : "Today's Agenda"
                  : WidgetDateHelper.dayMonthShort(selected, primary)}
              </span>
              <button
                onClick={() => void window.dal.openWindow('editor', { kind: 'task', day: selected.iso })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  border: 'none',
                  borderRadius: 8,
                  padding: '3px 8px',
                  background: theme.accentBar,
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Plus size={12} />
                {fa ? 'افزودن' : 'Add'}
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 5 }}>
              {rows.length === 0 ? (
                <div style={{ fontSize: 11, color: theme.textSecondary, padding: '8px 0' }}>
                  {fa ? 'برای این روز موردی ثبت نشده است.' : 'No tasks or events on this day.'}
                </div>
              ) : (
                rows.map((item) => (
                  <div
                    key={item.rowID}
                    onDoubleClick={() =>
                      void window.dal.openWindow('editor', {
                        id: item.id,
                        day: selected.iso,
                      })
                    }
                  >
                    <WidgetAgendaRow item={item} snapshot={snapshot} theme={theme} fontSize={11.5} metaSize={9.5} />
                  </div>
                ))
              )}

              {overdue.length > 0 && (
                <div style={{ marginTop: 4 }}>
                  <button
                    onClick={() => setOverdueOpen((v) => !v)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      border: 'none',
                      background: 'transparent',
                      color: theme.overdueTint,
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {overdueOpen ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    {fa ? `معوقه (${digits(overdue.length)})` : `Overdue (${overdue.length})`}
                  </button>
                  {overdueOpen && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                      {overdue.map((ov) => (
                        <WidgetAgendaRow
                          key={ov.rowID}
                          item={ov}
                          snapshot={snapshot}
                          theme={theme}
                          fontSize={11}
                          metaSize={9}
                          customMeta={WidgetDateHelper.dayMonthShort(CivilDay.fromJSON(ov.day), primary)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tomorrow.length > 0 && (
                <div style={{ marginTop: 4, borderTop: `1px solid ${theme.divider}`, paddingTop: 5 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: theme.textSecondary, marginBottom: 4 }}>
                    {fa ? 'فردا' : 'Tomorrow'}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {tomorrow.slice(0, 3).map((tm) => (
                      <WidgetAgendaRow key={tm.rowID} item={tm} snapshot={snapshot} theme={theme} fontSize={10.5} metaSize={9} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const IconBtn: React.FC<{
  title?: string;
  active?: boolean;
  theme: { pillFill: string; textPrimary: string; accentBar?: string };
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, active, theme, onClick, children }) => (
  <button
    title={title}
    onClick={onClick}
    style={{
      width: 24,
      height: 24,
      borderRadius: 7,
      border: 'none',
      background: active && theme.accentBar ? theme.accentBar : theme.pillFill,
      color: active ? '#fff' : theme.textPrimary,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
    }}
  >
    {children}
  </button>
);
