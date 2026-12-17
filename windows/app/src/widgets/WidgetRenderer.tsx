import React, { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { CivilDay, resolveTimeZone, WidgetWorldCityCatalog } from '@dal/core';
import type { DalAppState, PlacedWidgetInstance, WidgetResizeEdge } from '../shared/dalTypes';
import { getWidgetCatalogEntry, WIDGET_FAMILY_DIMENSIONS } from '../shared/widgetCatalog';
import { resolveWidgetTheme } from '../shared/widgetTheme';
import { WidgetShell } from '../components/WidgetPrimitives';
import {
  AnalogClockSmallWidget,
  DualDateFlipWeatherWidget,
  FocusedTaskChecklistWidget,
  HolidayCountdownSmallWidget,
  MiniMonthGridSmallWidget,
  NextEventSpotlightSmallWidget,
  NowruzCountdownRingWidget,
  OverdueRadarSmallWidget,
  QuickLaunchpadSmallWidget,
  SeasonsWheelSmallWidget,
  TearOffCalendarPosterWidget,
  TodayGlassTileWidget,
  TriCalendarSmallWidget,
  WeatherDaySmallWidget,
  WeatherDualTimeTileWidget,
  YearMatrixSmallWidget,
} from './SmallWidgets';
import {
  CompactMonthMiniGridWidget,
  HolidaysHorizonWidget,
  PersianSeasonsMilestonesWidget,
  QuickActionsOverdueRadarWidget,
  TodayAgendaSplitWidget,
  UpNextNowruzStripWidget,
  WeekStripAgendaWidget,
  WorldClocksDualBarWidget,
} from './MediumWidgets';
import {
  AgendaCommandCenterWidget,
  DailyTimeBlockingWidget,
  DualMonthPlannerWidget,
  FullDualCalendarMonthlyWidget,
  PanoramicDesktopBoardWidget,
  YearGlancePaginatedBoardWidget,
} from './LargeAndXLWidgets';

const CLOCK_KINDS = new Set([
  'DalCalendarWidget03_DualDateFlip',
  'DalCalendarWidget13_WeatherDualTime',
  'DalCalendarWidget15_WorldClocksBar',
  'DalCalendarWidget19_TimeBlocking',
  'DalCalendarWidget22_NextEventSpotlight',
  'DalCalendarWidget24_AnalogClock',
]);

export const WidgetFace: React.FC<{
  kind: string;
  state: DalAppState;
  now: Date;
  instance?: PlacedWidgetInstance | null;
}> = ({ kind, state, now, instance }) => {
  const { snapshot, uiState, systemDark, options } = state;
  const tz = resolveTimeZone(snapshot.timeZoneID);
  const today = CivilDay.fromDate(now, tz);
  const theme = resolveWidgetTheme(snapshot.style, systemDark, options.countdownColor);

  switch (kind) {
    case 'DalCalendarWidget01_TodayGlass':
      return <TodayGlassTileWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget02_NowruzRing':
      return <NowruzCountdownRingWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget03_DualDateFlip':
      return <DualDateFlipWeatherWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget04_TodayAgendaSplit':
      return <TodayAgendaSplitWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget05_CompactMonthGrid':
      return <CompactMonthMiniGridWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget06_UpNextNowruz':
      return <UpNextNowruzStripWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget07_HolidaysHorizon':
      return <HolidaysHorizonWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget08_FullMonthlyGlass':
      return <FullDualCalendarMonthlyWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget09_AgendaCommandCenter':
      return <AgendaCommandCenterWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget10_PanoramicBoard':
      return <PanoramicDesktopBoardWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget11_TearOffPoster':
      return <TearOffCalendarPosterWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget12_FocusedChecklist':
      return <FocusedTaskChecklistWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget13_WeatherDualTime':
      return <WeatherDualTimeTileWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget14_WeekStripAgenda':
      return <WeekStripAgendaWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget15_WorldClocksBar':
      return <WorldClocksDualBarWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget16_PersianSeasons':
      return <PersianSeasonsMilestonesWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget17_QuickActionsOverdue':
      return <QuickActionsOverdueRadarWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget18_DualMonthPlanner':
      return <DualMonthPlannerWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget19_TimeBlocking':
      return <DailyTimeBlockingWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget20_YearGlanceBoard':
      return <YearGlancePaginatedBoardWidget snapshot={snapshot} theme={theme} today={today} now={now} uiState={uiState} instance={instance} />;
    case 'DalCalendarWidget21_MiniMonthGrid':
      return <MiniMonthGridSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget22_NextEventSpotlight':
      return <NextEventSpotlightSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget23_HolidayCountdown':
      return <HolidayCountdownSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget24_AnalogClock':
      return <AnalogClockSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget25_QuickLaunchpad':
      return <QuickLaunchpadSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget26_SeasonsWheel':
      return <SeasonsWheelSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget27_TriCalendar':
      return <TriCalendarSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget28_OverdueRadar':
      return <OverdueRadarSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget29_YearMatrix':
      return <YearMatrixSmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget30_WeatherDay':
      return <WeatherDaySmallWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
    case 'DalCalendarWidget31_FullMonthlyCrossed':
      return (
        <FullDualCalendarMonthlyWidget
          snapshot={snapshot}
          theme={theme}
          today={today}
          now={now}
          uiState={uiState}
          instance={instance}
          strikePassedDays
          showAddEventButton
        />
      );
    default:
      return <TodayGlassTileWidget snapshot={snapshot} theme={theme} today={today} now={now} instance={instance} />;
  }
};

const RESIZE_HANDLES: Array<{
  edge: WidgetResizeEdge;
  cursor: string;
  style: React.CSSProperties;
}> = [
  { edge: 'topLeft', cursor: 'nwse-resize', style: { top: 0, left: 0, width: 12, height: 12 } },
  { edge: 'topRight', cursor: 'nesw-resize', style: { top: 0, right: 0, width: 12, height: 12 } },
  { edge: 'bottomLeft', cursor: 'nesw-resize', style: { bottom: 0, left: 0, width: 12, height: 12 } },
  { edge: 'bottomRight', cursor: 'nwse-resize', style: { bottom: 0, right: 0, width: 14, height: 14 } },
  { edge: 'top', cursor: 'ns-resize', style: { top: 0, left: 12, right: 12, height: 5 } },
  { edge: 'bottom', cursor: 'ns-resize', style: { bottom: 0, left: 12, right: 14, height: 5 } },
  { edge: 'left', cursor: 'ew-resize', style: { left: 0, top: 12, bottom: 12, width: 5 } },
  { edge: 'right', cursor: 'ew-resize', style: { right: 0, top: 12, bottom: 14, width: 5 } },
];

export const DesktopWidgetWindow: React.FC<{
  kind: string;
  instanceId: string;
  state: DalAppState;
}> = ({ kind, instanceId, state }) => {
  const [now, setNow] = useState(() => new Date());
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [hovered, setHovered] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));

  useEffect(() => {
    const intervalMs = kind === 'DalCalendarWidget24_AnalogClock' ? 1000 : CLOCK_KINDS.has(kind) ? 15_000 : 60_000;
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [kind]);

  useEffect(() => {
    const onResize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { snapshot, systemDark, options, instance } = state;
  const theme = resolveWidgetTheme(snapshot.style, systemDark, options.countdownColor);
  const catalogEntry = getWidgetCatalogEntry(kind);
  const baseDim = WIDGET_FAMILY_DIMENSIONS[catalogEntry?.family ?? 'small'];
  const scale = Math.max(0.5, Math.min(viewport.width / baseDim.width, viewport.height / baseDim.height));
  const fa = snapshot.fa;

  const padding = kind === 'DalCalendarWidget11_TearOffPoster' ? 8 : 12;

  return (
    <div
      dir="ltr"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: '100vw',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          width: baseDim.width,
          height: baseDim.height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        <WidgetShell
          theme={theme}
          fa={fa}
          padding={padding}
          onClickBackground={() => void window.dal.openDeepLink('dalcalendar://today')}
          onContextMenu={(e) => {
            e.preventDefault();
            void window.dal.showWidgetContextMenu(instanceId);
          }}
        >
          <WidgetFace kind={kind} state={state} now={now} instance={instance} />

          {catalogEntry?.configurableCities && instance && (
            <button
              className="no-drag"
              title={fa ? 'تغییر شهر ساعت' : 'Choose City'}
              onClick={(e) => {
                e.stopPropagation();
                setCityPickerOpen((v) => !v);
              }}
              style={{
                position: 'absolute',
                bottom: 8,
                [fa ? 'left' : 'right']: 8,
                width: 20,
                height: 20,
                borderRadius: 999,
                border: 'none',
                background: theme.pillFill,
                color: theme.textSecondary,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                opacity: 0.72,
              }}
            >
              <Globe size={11} />
            </button>
          )}

          {cityPickerOpen && instance && catalogEntry?.configurableCities && (
            <div
              className="no-drag"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                inset: 6,
                borderRadius: 14,
                background: theme.scheme === 'dark' ? 'rgba(18, 20, 28, 0.96)' : 'rgba(255, 255, 255, 0.97)',
                border: `1px solid ${theme.cardStroke}`,
                padding: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                zIndex: 20,
              }}
            >
              <div style={{ display: 'flex', gap: 4 }}>
                <input
                  autoFocus
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={fa ? 'جستجوی شهر...' : 'Search city...'}
                  style={{
                    flex: 1,
                    padding: '4px 7px',
                    borderRadius: 7,
                    border: `1px solid ${theme.cardStroke}`,
                    background: theme.cardFill,
                    color: theme.textPrimary,
                    fontSize: 10.5,
                    outline: 'none',
                  }}
                />
                <button
                  onClick={() => setCityPickerOpen(false)}
                  style={{ border: 'none', borderRadius: 7, padding: '4px 8px', background: theme.pillFill, color: theme.textPrimary, fontSize: 10, cursor: 'pointer' }}
                >
                  ×
                </button>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
                {WidgetWorldCityCatalog.search(cityQuery).slice(0, 25).map((city) => (
                  <button
                    key={city.id}
                    onClick={() => {
                      if (catalogEntry.configurableCities === 'dualTime') {
                        void window.dal.updateWidgetInstance(instance.instanceId, { dualTimeCityId: city.id });
                      } else if (catalogEntry.configurableCities === 'analogClock') {
                        void window.dal.updateWidgetInstance(instance.instanceId, { analogClockCityId: city.id });
                      } else {
                        const next: [string, string, string] = [city.id, instance.worldClockCityIds[1], instance.worldClockCityIds[2]];
                        void window.dal.updateWidgetInstance(instance.instanceId, { worldClockCityIds: next });
                      }
                      setCityPickerOpen(false);
                    }}
                    style={{
                      textAlign: fa ? 'right' : 'left',
                      padding: '4px 7px',
                      borderRadius: 6,
                      border: 'none',
                      background: theme.cardFill,
                      color: theme.textPrimary,
                      fontSize: 10,
                      cursor: 'pointer',
                    }}
                  >
                    {fa ? city.fa : city.en} · {city.tz}
                  </button>
                ))}
              </div>
            </div>
          )}
        </WidgetShell>
      </div>

      {!instance?.locked && RESIZE_HANDLES.map((h) => (
        <div
          key={h.edge}
          className="no-drag"
          onMouseDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            void window.dal.startResize(instanceId, h.edge);
          }}
          style={{
            position: 'absolute',
            zIndex: 30,
            cursor: h.cursor,
            ...h.style,
          }}
        />
      ))}

      {!instance?.locked && (
        <svg
          width={10}
          height={10}
          viewBox="0 0 10 10"
          style={{
            position: 'absolute',
            bottom: 3,
            right: 3,
            zIndex: 25,
            pointerEvents: 'none',
            opacity: hovered ? 0.55 : 0,
            transition: 'opacity 150ms ease',
            color: theme.textSecondary,
          }}
        >
          <path d="M9 3.5L3.5 9M9 6.5L6.5 9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};
