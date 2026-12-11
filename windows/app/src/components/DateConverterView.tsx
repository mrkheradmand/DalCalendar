import React, { useState } from 'react';
import { ArrowUpDown, Check, Copy, X } from 'lucide-react';
import { CivilDay, digits, resolveTimeZone, type CalendarKind } from '@dal/core';
import type { DalAppState } from '../shared/dalTypes';
import { resolveWidgetTheme, WidgetDateHelper } from '../shared/widgetTheme';

function formatInputText(day: CivilDay, kind: CalendarKind): string {
  const p = day.parts(kind);
  return [p.year, p.month, p.day].map((n) => (kind === 'persian' ? digits(n) : String(n))).join('/');
}

export const DateConverterView: React.FC<{
  state: DalAppState;
  initialDayISO?: string;
}> = ({ state, initialDayISO }) => {
  const { options, systemDark, snapshot } = state;
  const fa = snapshot.fa;
  const tz = resolveTimeZone(options.timeZoneID);
  const today = CivilDay.fromDate(new Date(), tz);
  const startDay = initialDayISO ? CivilDay.parseISO(initialDayISO) ?? today : today;

  const [source, setSource] = useState<CalendarKind>(options.persianPrimary ? 'persian' : 'gregorian');
  const [input, setInput] = useState<string>(() => formatInputText(startDay, options.persianPrimary ? 'persian' : 'gregorian'));
  const [copied, setCopied] = useState(false);

  const destination: CalendarKind = source === 'persian' ? 'gregorian' : 'persian';
  const parsed = CivilDay.parseInput(input, source);
  const converted = parsed ? WidgetDateHelper.dayMonthYearTitle(parsed, destination) : null;

  const theme = resolveWidgetTheme(
    { ...options.widgetStyle, preset: 'system' },
    systemDark,
    options.countdownColor,
  );

  const swap = () => {
    const active = parsed ?? startDay;
    const nextSource = destination;
    setSource(nextSource);
    setInput(formatInputText(active, nextSource));
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!converted) return;
    await window.dal.copyText(converted);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      dir={fa ? 'rtl' : 'ltr'}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 16,
        background: theme.background,
        border: `1px solid ${theme.border}`,
        color: theme.textPrimary,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        className="drag-region"
        style={{
          padding: '10px 14px',
          borderBottom: `1px solid ${theme.divider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: 13.5, fontWeight: 700 }}>{fa ? 'تبدیل تاریخ' : 'Convert Date'}</span>
        <button
          onClick={() => void window.dal.closeSelf()}
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            border: 'none',
            background: theme.pillFill,
            color: theme.textPrimary,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={13} />
        </button>
      </div>

      <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'center' }}>
        <div style={{ padding: 13, borderRadius: 14, background: theme.cardFill, border: `1px solid ${theme.cardStroke}` }}>
          <div style={{ fontSize: 11.5, color: theme.textSecondary, marginBottom: 6 }}>
            {fa ? 'مبدأ: ' : 'From: '}
            <strong style={{ color: theme.textPrimary }}>
              {source === 'persian' ? (fa ? 'شمسی' : 'Persian') : fa ? 'میلادی' : 'Gregorian'}
            </strong>
          </div>
          <input
            dir="ltr"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setCopied(false);
            }}
            placeholder={fa ? 'سال/ماه/روز' : 'Year/month/day'}
            style={{
              width: '100%',
              padding: '8px 11px',
              borderRadius: 9,
              border: `1px solid ${theme.cardStroke}`,
              background: theme.scheme === 'dark' ? 'rgba(0,0,0,0.22)' : '#fff',
              color: theme.textPrimary,
              fontSize: 16,
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1, height: 1, background: theme.divider }} />
          <button
            onClick={swap}
            style={{
              width: 34,
              height: 28,
              borderRadius: 8,
              border: 'none',
              background: theme.pillFill,
              color: theme.accent,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            title={fa ? 'جابه‌جایی تقویم‌ها' : 'Swap calendars'}
          >
            <ArrowUpDown size={14} />
          </button>
          <div style={{ flex: 1, height: 1, background: theme.divider }} />
        </div>

        <div
          style={{
            padding: 13,
            borderRadius: 14,
            background: theme.cardFill,
            border: `1px solid ${theme.accentBar}`,
          }}
        >
          <div style={{ fontSize: 11.5, color: theme.textSecondary, marginBottom: 6 }}>
            {fa ? 'مقصد: ' : 'To: '}
            <strong style={{ color: theme.textPrimary }}>
              {destination === 'persian' ? (fa ? 'شمسی' : 'Persian') : fa ? 'میلادی' : 'Gregorian'}
            </strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div className="tabular-nums" style={{ fontSize: 22, fontWeight: 700, color: theme.textPrimary }}>
              {converted ?? (fa ? 'تاریخ معتبر وارد کنید' : 'Enter a valid date')}
            </div>
            <button
              onClick={() => void handleCopy()}
              disabled={!converted}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 8,
                border: 'none',
                background: theme.pillFill,
                color: theme.accent,
                fontSize: 12,
                fontWeight: 700,
                cursor: converted ? 'pointer' : 'not-allowed',
              }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? (fa ? 'کپی شد' : 'Copied') : fa ? 'کپی' : 'Copy'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
