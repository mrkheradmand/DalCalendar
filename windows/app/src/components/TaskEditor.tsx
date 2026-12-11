import React, { useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  CivilDay,
  createAgendaItem,
  FastTimeInput,
  resolveTimeZone,
  type AgendaItem,
  type EditRange,
  type ItemKind,
  type MissingDay,
  type RepeatUnit,
} from '@dal/core';
import type { DalAppState } from '../shared/dalTypes';
import { resolveWidgetTheme, selectControlStyle, WidgetDateHelper } from '../shared/widgetTheme';

export const TaskEditor: React.FC<{
  state: DalAppState;
  initialKind?: ItemKind;
  initialDayISO?: string;
  editItemId?: string;
}> = ({ state, initialKind = 'task', initialDayISO, editItemId }) => {
  const { options, agendaItems, systemDark, snapshot } = state;
  const fa = snapshot.fa;
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const tz = resolveTimeZone(options.timeZoneID);
  const today = CivilDay.fromDate(new Date(), tz);

  const existing = useMemo(
    () => (editItemId ? agendaItems.find((i) => i.id === editItemId) : undefined),
    [agendaItems, editItemId],
  );

  const [kind, setKind] = useState<ItemKind>(existing?.kind ?? initialKind);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [dayISO, setDayISO] = useState(
    existing ? CivilDay.fromJSON(existing.date).iso : initialDayISO ?? today.iso,
  );
  const [allDay, setAllDay] = useState(existing ? existing.startMs === undefined : true);
  const [hourStr, setHourStr] = useState(() => {
    if (existing?.startMs !== undefined) {
      return String(WidgetDateHelper.clockParts(new Date(existing.startMs), tz).hour).padStart(2, '0');
    }
    return '09';
  });
  const [minStr, setMinStr] = useState(() => {
    if (existing?.startMs !== undefined) {
      return String(WidgetDateHelper.clockParts(new Date(existing.startMs), tz).minute).padStart(2, '0');
    }
    return '00';
  });
  const [repeatUnit, setRepeatUnit] = useState<RepeatUnit>(existing?.rule?.unit ?? 'none');
  const [missingDay, setMissingDay] = useState<MissingDay>(existing?.rule?.missing ?? 'settings');
  const [throughISO, setThroughISO] = useState(
    existing?.rule?.through ? CivilDay.fromJSON(existing.rule.through).iso : '',
  );
  const [reminderEnabled, setReminderEnabled] = useState(existing?.reminderMinutes !== undefined);
  const [reminderMinutes, setReminderMinutes] = useState<number>(existing?.reminderMinutes ?? 15);
  const [editRange, setEditRange] = useState<EditRange>('series');

  const theme = resolveWidgetTheme(
    { ...options.widgetStyle, preset: 'system' },
    systemDark,
    options.countdownColor,
  );

  const parsedDay = CivilDay.parseISO(dayISO) ?? today;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    let startMs: number | undefined;
    if (kind === 'event' && !allDay) {
      const h = FastTimeInput.parseHour(hourStr) ?? 9;
      const m = FastTimeInput.parseMinute(minStr) ?? 0;
      const localDt = new Date(parsedDay.year, parsedDay.month - 1, parsedDay.day, h, m, 0, 0);
      startMs = localDt.getTime();
    }

    const throughDay = throughISO ? CivilDay.parseISO(throughISO) ?? undefined : undefined;
    const rule =
      repeatUnit !== 'none'
        ? {
            unit: repeatUnit,
            missing: missingDay,
            persian: primary === 'persian',
            zoneID: options.timeZoneID,
            through: throughDay ? { year: throughDay.year, month: throughDay.month, day: throughDay.day } : undefined,
          }
        : undefined;

    const nextItem: AgendaItem = existing
      ? {
          ...existing,
          kind,
          title: title.trim(),
          date: { year: parsedDay.year, month: parsedDay.month, day: parsedDay.day },
          startMs,
          rule,
          reminderMinutes: reminderEnabled ? reminderMinutes : undefined,
        }
      : createAgendaItem({
          kind,
          title: title.trim(),
          date: { year: parsedDay.year, month: parsedDay.month, day: parsedDay.day },
          startMs,
          rule,
          reminderMinutes: reminderEnabled ? reminderMinutes : undefined,
        });

    await window.dal.saveAgendaItem({
      item: nextItem,
      original: existing,
      range: existing?.rule ? editRange : undefined,
    });
    await window.dal.closeSelf();
  };

  const handleDelete = async () => {
    if (!existing) return;
    await window.dal.deleteAgendaItem({
      item: existing,
      range: existing.rule ? editRange : undefined,
    });
    await window.dal.closeSelf();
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
        <span style={{ fontSize: 13.5, fontWeight: 700 }}>
          {existing ? (fa ? 'ویرایش مورد' : 'Edit Item') : fa ? 'مورد جدید' : 'New Task or Event'}
        </span>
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

      <form onSubmit={handleSave} style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['task', 'event'] as const).map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setKind(k)}
              style={{
                flex: 1,
                padding: '7px 10px',
                borderRadius: 9,
                border: `1px solid ${kind === k ? theme.accentBar : theme.cardStroke}`,
                background: kind === k ? theme.accentBar : theme.cardFill,
                color: kind === k ? '#fff' : theme.textPrimary,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {k === 'task' ? (fa ? 'کار (Task)' : 'Task') : fa ? 'رویداد (Event)' : 'Event'}
            </button>
          ))}
        </div>

        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={fa ? 'عنوان...' : 'Title...'}
          style={{
            width: '100%',
            padding: '9px 11px',
            borderRadius: 9,
            border: `1px solid ${theme.cardStroke}`,
            background: theme.cardFill,
            color: theme.textPrimary,
            fontSize: 13,
            outline: 'none',
          }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center' }}>
          <label style={{ fontSize: 11.5, color: theme.textSecondary }}>
            {fa ? 'تاریخ' : 'Date'} ({WidgetDateHelper.dayMonthYearTitle(parsedDay, primary)})
          </label>
          <input
            type="date"
            value={dayISO}
            onChange={(e) => setDayISO(e.target.value)}
            style={selectControlStyle(theme)}
          />
        </div>

        {kind === 'event' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
              {fa ? 'تمام روز' : 'All day'}
            </label>
            {!allDay && (
              <div dir="ltr" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <input
                  value={hourStr}
                  maxLength={2}
                  onChange={(e) => setHourStr(e.target.value)}
                  style={{
                    width: 38,
                    textAlign: 'center',
                    padding: '4px 6px',
                    borderRadius: 7,
                    border: `1px solid ${theme.cardStroke}`,
                    background: theme.cardFill,
                    color: theme.textPrimary,
                    fontSize: 12.5,
                  }}
                />
                <span>:</span>
                <input
                  value={minStr}
                  maxLength={2}
                  onChange={(e) => setMinStr(e.target.value)}
                  style={{
                    width: 38,
                    textAlign: 'center',
                    padding: '4px 6px',
                    borderRadius: 7,
                    border: `1px solid ${theme.cardStroke}`,
                    background: theme.cardFill,
                    color: theme.textPrimary,
                    fontSize: 12.5,
                  }}
                />
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <div style={{ fontSize: 11, color: theme.textSecondary, marginBottom: 4 }}>{fa ? 'تکرار' : 'Repeat'}</div>
            <select
              value={repeatUnit}
              onChange={(e) => setRepeatUnit(e.target.value as RepeatUnit)}
              style={{ ...selectControlStyle(theme), width: '100%' }}
            >
              <option value="none">{fa ? 'بدون تکرار' : 'None'}</option>
              <option value="daily">{fa ? 'روزانه' : 'Daily'}</option>
              <option value="weekly">{fa ? 'هفتگی' : 'Weekly'}</option>
              <option value="monthly">{fa ? 'ماهانه' : 'Monthly'}</option>
              <option value="yearly">{fa ? 'سالانه' : 'Yearly'}</option>
            </select>
          </div>

          {repeatUnit !== 'none' && (
            <div>
              <div style={{ fontSize: 11, color: theme.textSecondary, marginBottom: 4 }}>{fa ? 'تاریخ پایان' : 'End date'}</div>
              <input
                type="date"
                value={throughISO}
                onChange={(e) => setThroughISO(e.target.value)}
                style={{ ...selectControlStyle(theme), width: '100%' }}
              />
            </div>
          )}
        </div>

        {(repeatUnit === 'monthly' || repeatUnit === 'yearly') && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, color: theme.textSecondary }}>{fa ? 'در ماه‌های کوتاه‌تر' : 'Shorter months'}</span>
            <select
              value={missingDay}
              onChange={(e) => setMissingDay(e.target.value as MissingDay)}
              style={selectControlStyle(theme)}
            >
              <option value="settings">{fa ? 'پیروی از تنظیمات' : 'Follow Settings'}</option>
              <option value="last">{fa ? 'آخرین روز ماه' : 'Last day'}</option>
              <option value="skip">{fa ? 'رد شدن' : 'Skip'}</option>
            </select>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <input type="checkbox" checked={reminderEnabled} onChange={(e) => setReminderEnabled(e.target.checked)} />
            {fa ? 'هشدار یادآور ویندوز' : 'Windows Notification Alert'}
          </label>
          {reminderEnabled && (
            <select
              value={reminderMinutes}
              onChange={(e) => setReminderMinutes(Number(e.target.value))}
              style={selectControlStyle(theme)}
            >
              {kind === 'event' && !allDay ? (
                <>
                  <option value={0}>{fa ? 'زمان رویداد' : 'At event time'}</option>
                  <option value={5}>{fa ? '۵ دقیقه قبل' : '5m before'}</option>
                  <option value={15}>{fa ? '۱۵ دقیقه قبل' : '15m before'}</option>
                  <option value={30}>{fa ? '۳۰ دقیقه قبل' : '30m before'}</option>
                  <option value={60}>{fa ? '۱ ساعت قبل' : '1h before'}</option>
                </>
              ) : (
                <>
                  <option value={540}>09:00</option>
                  <option value={720}>12:00</option>
                  <option value={1080}>18:00</option>
                </>
              )}
            </select>
          )}
        </div>

        {existing?.rule && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11.5, color: theme.textSecondary }}>{fa ? 'محدوده تغییر' : 'Apply to'}</span>
            <select
              value={editRange}
              onChange={(e) => setEditRange(e.target.value as EditRange)}
              style={selectControlStyle(theme)}
            >
              <option value="occurrence">{fa ? 'فقط همین مورد' : 'This occurrence'}</option>
              <option value="future">{fa ? 'این و موارد آینده' : 'This and future'}</option>
              <option value="series">{fa ? 'کل سری' : 'Entire series'}</option>
            </select>
          </div>
        )}

        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          {existing ? (
            <button
              type="button"
              onClick={() => void handleDelete()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '8px 12px',
                borderRadius: 9,
                border: 'none',
                background: 'rgba(220, 38, 38, 0.14)',
                color: '#EF4444',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Trash2 size={13} />
              {fa ? 'حذف' : 'Delete'}
            </button>
          ) : (
            <div />
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => void window.dal.closeSelf()}
              style={{
                padding: '8px 14px',
                borderRadius: 9,
                border: `1px solid ${theme.cardStroke}`,
                background: theme.cardFill,
                color: theme.textPrimary,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {fa ? 'انصراف' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              style={{
                padding: '8px 18px',
                borderRadius: 9,
                border: 'none',
                background: theme.accentBar,
                color: '#fff',
                fontSize: 12,
                fontWeight: 700,
                cursor: title.trim() ? 'pointer' : 'not-allowed',
                opacity: title.trim() ? 1 : 0.5,
              }}
            >
              {fa ? 'ذخیره' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
