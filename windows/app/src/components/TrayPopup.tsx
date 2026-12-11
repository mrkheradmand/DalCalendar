import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  LayoutGrid,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import {
  CivilDay,
  digits,
  heading,
  occasions,
  regionalHolidays,
  resolveTimeZone,
  shouldShowOccasion,
  subtitle,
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

  useEffect(() => {
    if (initialDayISO) {
      const parsed = CivilDay.parseISO(initialDayISO);
      if (parsed) setSelected(parsed);
    }
  }, [initialDayISO]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') void window.dal.closeSelf();
      else if (e.key === 'Enter') setSelected(today);
      else if (e.key === 'ArrowLeft') setSelected((d) => d.adding(fa ? 1 : -1));
      else if (e.key === 'ArrowRight') setSelected((d) => d.adding(fa ? -1 : 1));
      else if (e.key === 'ArrowUp') setSelected((d) => d.adding(-7));
      else if (e.key === 'ArrowDown') setSelected((d) => d.adding(7));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fa, today]);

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

  const moveMonth = (delta: number) => {
    setSelected((prev) => prev.moveMonth(delta, primary));
  };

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
            <IconBtn theme={theme} onClick={() => moveMonth(-1)}>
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
            <IconBtn theme={theme} onClick={() => moveMonth(1)}>
              <ChevronRight size={13} />
            </IconBtn>
          </div>
        </div>

        <WidgetMonthGrid
          monthAnchor={selected}
          today={today}
          snapshot={snapshot}
          theme={theme}
          showTodayCircle={true}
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
    </div>
  );
};

const IconBtn: React.FC<{
  title?: string;
  theme: { pillFill: string; textPrimary: string };
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, theme, onClick, children }) => (
  <button
    title={title}
    onClick={onClick}
    style={{
      width: 24,
      height: 24,
      borderRadius: 7,
      border: 'none',
      background: theme.pillFill,
      color: theme.textPrimary,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
    }}
  >
    {children}
  </button>
);
