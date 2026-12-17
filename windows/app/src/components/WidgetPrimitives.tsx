import React from 'react';
import {
  Check,
  Cloud,
  CloudRain,
  MoonStar,
  Snowflake,
  Sun,
  Wind,
} from 'lucide-react';
import {
  CivilDay,
  digits,
  formatWidgetWeatherTemp,
  PERSIAN_MONTHS,
  resolveTimeZone,
  WESTERN_MONTHS,
  type WidgetAgendaItem,
  type WidgetSnapshot,
  type WidgetWeatherData,
} from '@dal/core';
import { WidgetDateHelper, type ResolvedWidgetTheme } from '../shared/widgetTheme';

export const WeatherConditionIcon: React.FC<{
  condition: string;
  size?: number;
  color?: string;
}> = ({ condition, size = 12, color }) => {
  switch (condition) {
    case 'clearNight':
      return <MoonStar size={size} color={color ?? '#93C5FD'} />;
    case 'cloudy':
      return <Cloud size={size} color={color ?? '#9CA3AF'} />;
    case 'rain':
      return <CloudRain size={size} color={color ?? '#60A5FA'} />;
    case 'snow':
      return <Snowflake size={size} color={color ?? '#67E8F9'} />;
    case 'wind':
      return <Wind size={size} color={color ?? '#5EEAD4'} />;
    default:
      return <Sun size={size} color={color ?? '#F59E0B'} />;
  }
};

export const WidgetWeatherPill: React.FC<{
  weather: WidgetWeatherData | null;
  fa: boolean;
  theme: ResolvedWidgetTheme;
  compact?: boolean;
}> = ({ weather, fa, theme, compact = false }) => {
  if (!weather) return null;
  const temp = formatWidgetWeatherTemp(weather, fa);
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: compact ? '2px 6px' : '3px 8px',
        borderRadius: 999,
        background: theme.pillFill,
        fontSize: compact ? 10 : 11,
        fontWeight: 700,
        color: theme.textPrimary,
        flexShrink: 0,
      }}
      className="tabular-nums"
    >
      <WeatherConditionIcon condition={weather.conditionRaw} size={compact ? 11 : 12} />
      <span>{temp}</span>
      {!compact && (
        <span style={{ fontWeight: 400, fontSize: 10, color: theme.textSecondary }}>
          {fa && weather.cityFa ? weather.cityFa : weather.cityEn}
        </span>
      )}
    </div>
  );
};

export const WidgetShell: React.FC<{
  theme: ResolvedWidgetTheme;
  fa: boolean;
  padding?: number;
  onClickBackground?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
}> = ({ theme, fa, padding = 12, onClickBackground, onContextMenu, children }) => (
  <div
    dir={fa ? 'rtl' : 'ltr'}
    onContextMenu={onContextMenu}
    onDoubleClick={onClickBackground}
    className="drag-region"
    style={{
      width: '100%',
      height: '100%',
      borderRadius: 20,
      padding,
      background: theme.background,
      border: `1px solid ${theme.border}`,
      color: theme.textPrimary,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      position: 'relative',
    }}
  >
    {children}
  </div>
);

export const WidgetCard: React.FC<{
  theme: ResolvedWidgetTheme;
  radius?: number;
  padding?: string;
  accentBorder?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ theme, radius = 12, padding = '7px 9px', accentBorder, style, children }) => (
  <div
    style={{
      borderRadius: radius,
      padding,
      background: theme.cardFill,
      border: accentBorder ? `1.25px solid ${accentBorder}` : `0.75px solid ${theme.cardStroke}`,
      display: 'flex',
      flexDirection: 'column',
      minWidth: 0,
      minHeight: 0,
      ...style,
    }}
  >
    {children}
  </div>
);

export const WidgetCountdownBar: React.FC<{
  day: CivilDay;
  primary: 'persian' | 'gregorian';
  fa: boolean;
  theme: ResolvedWidgetTheme;
  compact?: boolean;
}> = ({ day, primary, fa, theme, compact = false }) => {
  const info = WidgetDateHelper.yearProgressInfo(day, primary, fa);
  return (
    <WidgetCard theme={theme} radius={10} padding={compact ? '5px 8px' : '6px 10px'}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
        <span style={{ fontSize: compact ? 9.5 : 10.5, fontWeight: 700, color: theme.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {info.remainingText}
        </span>
        <span className="tabular-nums" style={{ fontSize: compact ? 9.5 : 10, fontWeight: 700, color: theme.accent }}>
          {info.percentText}
        </span>
      </div>
      <div style={{ height: 4, borderRadius: 999, background: theme.divider, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${Math.max(2, Math.min(100, info.fraction * 100))}%`,
            borderRadius: 999,
            background: theme.accentBar,
          }}
        />
      </div>
    </WidgetCard>
  );
};

export const WidgetAgendaRow: React.FC<{
  item: WidgetAgendaItem;
  snapshot: WidgetSnapshot;
  theme: ResolvedWidgetTheme;
  fontSize?: number;
  metaSize?: number;
  customMeta?: string;
  interactive?: boolean;
}> = ({ item, snapshot, theme, fontSize = 10.5, metaSize = 9, customMeta, interactive = true }) => {
  const fa = snapshot.fa;
  const tz = resolveTimeZone(snapshot.timeZoneID);
  const dotColor =
    item.colorHex !== undefined
      ? `rgb(${(item.colorHex >> 16) & 255}, ${(item.colorHex >> 8) & 255}, ${item.colorHex & 255})`
      : item.kind === 'event'
        ? theme.eventDot
        : theme.taskDot;

  const meta =
    customMeta ??
    (item.startMs !== undefined
      ? WidgetDateHelper.clockString(new Date(item.startMs), tz, fa)
      : item.kind === 'event'
        ? fa
          ? 'تمام روز'
          : 'All day'
        : '');

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!interactive || item.kind !== 'task') return;
    void window.dal.toggleTask({
      itemID: item.id,
      occurrenceDay: item.occurrenceDay,
      rowID: item.rowID,
    });
  };

  return (
    <div
      className="no-drag"
      onClick={handleToggle}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        minWidth: 0,
        cursor: interactive && item.kind === 'task' ? 'pointer' : 'default',
      }}
    >
      {item.kind === 'task' ? (
        <div
          style={{
            width: 13,
            height: 13,
            borderRadius: '50%',
            border: `1.5px solid ${item.done ? theme.accent : dotColor}`,
            background: item.done ? theme.accent : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {item.done && <Check size={8} strokeWidth={3} color="#fff" />}
        </div>
      ) : (
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            background: dotColor,
            flexShrink: 0,
          }}
        />
      )}
      <span
        style={{
          fontSize,
          fontWeight: item.kind === 'event' ? 600 : 400,
          color: item.done ? theme.textMuted : theme.textPrimary,
          textDecoration: item.done ? 'line-through' : 'none',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          flex: 1,
          minWidth: 0,
        }}
      >
        {item.title}
      </span>
      {meta && (
        <span
          className="tabular-nums"
          style={{
            fontSize: metaSize,
            color: theme.textSecondary,
            flexShrink: 0,
          }}
        >
          {meta}
        </span>
      )}
    </div>
  );
};

export const WidgetMonthGrid: React.FC<{
  monthAnchor: CivilDay;
  today: CivilDay;
  snapshot: WidgetSnapshot;
  theme: ResolvedWidgetTheme;
  compact?: boolean;
  expanded?: boolean;
  showTodayCircle?: boolean;
  strikePassedDays?: boolean;
  onSelectDay?: (day: CivilDay) => void;
  selectedDay?: CivilDay;
}> = ({
  monthAnchor,
  today,
  snapshot,
  theme,
  compact = false,
  expanded = false,
  showTodayCircle = true,
  strikePassedDays = false,
  onSelectDay,
  selectedDay,
}) => {
  const primary = snapshot.persianPrimary ? 'persian' : 'gregorian';
  const activeMonth = monthAnchor.parts(primary).month;
  const headers =
    primary === 'persian'
      ? ['ج', 'پ', 'چ', 'س', 'د', 'ی', 'ش']
      : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  const raw = monthAnchor.grid(primary);
  const rows: CivilDay[][] = [];
  for (let i = 0; i < raw.length; i += 7) {
    const slice = raw.slice(i, i + 7);
    rows.push(primary === 'persian' ? [...slice].reverse() : slice);
  }
  const isSixRow = rows.length >= 6;
  const secondary = primary === 'persian' ? 'gregorian' : 'persian';

  return (
    <div
      dir="ltr"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 1.5 : 3,
        flex: expanded ? 1 : undefined,
        justifyContent: expanded ? 'space-between' : undefined,
        minHeight: 0,
      }}
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', textAlign: 'center' }}>
        {headers.map((h, idx) => {
          const isWeekend = primary === 'persian' && idx === 0;
          return (
            <span
              key={idx}
              style={{
                fontSize: compact ? 8 : 9.5,
                fontWeight: 700,
                color: isWeekend ? theme.holiday : theme.textSecondary,
              }}
            >
              {h}
            </span>
          );
        })}
      </div>

      {rows.map((row, rIdx) => (
        <div
          key={rIdx}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: compact ? 1 : 2,
            flex: expanded ? 1 : undefined,
            alignItems: 'center',
          }}
        >
          {row.map((day) => {
            const pParts = day.parts(primary);
            const inMonth = pParts.month === activeMonth;
            const isToday = day.equals(today);
            const isSelected = selectedDay ? day.equals(selectedDay) : false;
            const isHol = WidgetDateHelper.isDayHoliday(day, snapshot);
            const isSecHol = WidgetDateHelper.isSecondaryDayHoliday(day, snapshot);
            const hasEv = snapshot.items.some((i) => i.kind === 'event' && CivilDay.fromJSON(i.day).equals(day));
            const hasTk = snapshot.items.some((i) => i.kind === 'task' && !i.done && CivilDay.fromJSON(i.day).equals(day));
            const isPast = strikePassedDays && inMonth && day.compareTo(today) < 0;

            const dText = primary === 'persian' ? digits(pParts.day) : String(pParts.day);
            const secDay = day.parts(secondary).day;
            const secText = secondary === 'persian' ? digits(secDay) : String(secDay);

            return (
              <div
                key={day.iso}
                className={onSelectDay ? 'no-drag' : undefined}
                onClick={onSelectDay ? () => onSelectDay(day) : undefined}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: compact ? (isSixRow ? 16 : 19) : expanded ? '100%' : 28,
                  borderRadius: compact ? 6 : 8,
                  cursor: onSelectDay ? 'pointer' : 'default',
                  background: isSelected
                    ? theme.accentBar
                    : isToday && showTodayCircle
                      ? theme.todayRingFill
                      : 'transparent',
                  border: isToday && showTodayCircle && !isSelected ? `1px solid ${theme.todayRingStroke}` : 'none',
                  opacity: inMonth ? 1 : 0.34,
                }}
              >
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: compact ? (isSixRow ? 8.5 : 9.5) : 11,
                    fontWeight: isToday || isSelected ? 700 : 500,
                    color: isSelected ? '#fff' : isHol ? theme.holiday : theme.textPrimary,
                    lineHeight: 1.05,
                    textDecoration: isPast ? 'line-through' : 'none',
                  }}
                >
                  {dText}
                </span>
                {!compact && snapshot.secondary && snapshot.style.showSecondaryDates && (
                  <span
                    className="tabular-nums"
                    style={{
                      fontSize: 7.5,
                      color: isSelected ? 'rgba(255,255,255,0.85)' : isSecHol ? theme.holiday : theme.textMuted,
                      lineHeight: 1,
                    }}
                  >
                    {secText}
                  </span>
                )}
                {snapshot.style.showDots && (hasEv || hasTk) && (
                  <div style={{ display: 'flex', gap: 2, marginTop: 1 }}>
                    {hasEv && (
                      <span
                        style={{
                          width: compact ? 3 : 4,
                          height: compact ? 3 : 4,
                          borderRadius: '50%',
                          background: isSelected ? '#fff' : theme.eventDot,
                        }}
                      />
                    )}
                    {hasTk && (
                      <span
                        style={{
                          width: compact ? 3 : 4,
                          height: compact ? 3 : 4,
                          borderRadius: '50%',
                          background: isSelected ? '#FDE68A' : theme.taskDot,
                        }}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const AnalogClockFace: React.FC<{
  date: Date;
  timeZone: string;
  theme: ResolvedWidgetTheme;
  size?: number;
}> = ({ date, timeZone, theme, size = 104 }) => {
  const { hour, minute, second } = WidgetDateHelper.clockParts(date, timeZone);
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minAngle = (minute + second / 60) * 6;
  const secAngle = second * 6;

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="46" fill={theme.cardFill} stroke={theme.cardStroke} strokeWidth="2" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const r1 = i % 3 === 0 ? 37 : 40;
        const r2 = 43;
        return (
          <line
            key={i}
            x1={50 + Math.sin(angle) * r1}
            y1={50 - Math.cos(angle) * r1}
            x2={50 + Math.sin(angle) * r2}
            y2={50 - Math.cos(angle) * r2}
            stroke={i % 3 === 0 ? theme.textPrimary : theme.textMuted}
            strokeWidth={i % 3 === 0 ? 2 : 1.2}
            strokeLinecap="round"
          />
        );
      })}
      {/* Hour hand */}
      <line
        x1="50"
        y1="50"
        x2={50 + Math.sin((hourAngle * Math.PI) / 180) * 24}
        y2={50 - Math.cos((hourAngle * Math.PI) / 180) * 24}
        stroke={theme.textPrimary}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* Minute hand */}
      <line
        x1="50"
        y1="50"
        x2={50 + Math.sin((minAngle * Math.PI) / 180) * 34}
        y2={50 - Math.cos((minAngle * Math.PI) / 180) * 34}
        stroke={theme.textPrimary}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Second hand */}
      <line
        x1="50"
        y1="56"
        x2={50 + Math.sin((secAngle * Math.PI) / 180) * 37}
        y2={50 - Math.cos((secAngle * Math.PI) / 180) * 37}
        stroke={theme.accentBar}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="50" cy="50" r="3" fill={theme.accentBar} />
    </svg>
  );
};

export function monthShortName(day: CivilDay, kind: 'persian' | 'gregorian'): string {
  const m = day.parts(kind).month - 1;
  return kind === 'persian' ? PERSIAN_MONTHS[m]! : WESTERN_MONTHS[m]!;
}
