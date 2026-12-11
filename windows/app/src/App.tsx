import React, { useEffect, useState } from 'react';
import type { ItemKind } from '@dal/core';
import type { DalAppState } from './shared/dalTypes';
import { resolveWidgetTheme } from './shared/widgetTheme';
import { TrayPopup } from './components/TrayPopup';
import { TaskEditor } from './components/TaskEditor';
import { DateConverterView } from './components/DateConverterView';
import { SettingsView } from './components/SettingsView';
import { WidgetGallery } from './components/WidgetGallery';
import { DesktopWidgetWindow } from './widgets/WidgetRenderer';

function parseHashRoute(): { route: string; params: URLSearchParams } {
  const rawHash = window.location.hash.replace(/^#/, '');
  const qIdx = rawHash.indexOf('?');
  const queryStr = qIdx >= 0 ? rawHash.slice(qIdx + 1) : '';
  const params = new URLSearchParams(queryStr);
  return {
    route: params.get('route') ?? 'popup',
    params,
  };
}

export const App: React.FC = () => {
  const [state, setState] = useState<DalAppState | null>(null);
  const [routeInfo, setRouteInfo] = useState(parseHashRoute);

  useEffect(() => {
    let mounted = true;
    void window.dal.getState().then((initial) => {
      if (mounted) setState(initial);
    });
    const unsubscribe = window.dal.onStateChanged((next) => {
      if (mounted) setState(next);
    });
    const onHash = () => setRouteInfo(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => {
      mounted = false;
      unsubscribe();
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  if (!state) return null;

  const { route, params } = routeInfo;

  const activeTheme = resolveWidgetTheme(
    route === 'widget' ? state.snapshot.style : { ...state.options.widgetStyle, preset: 'system' },
    state.systemDark,
    state.options.countdownColor,
  );
  document.documentElement.dataset.scheme = activeTheme.scheme;

  switch (route) {
    case 'widget':
      return (
        <DesktopWidgetWindow
          kind={params.get('kind') ?? 'DalCalendarWidget01_TodayGlass'}
          instanceId={params.get('instanceId') ?? ''}
          state={state}
        />
      );
    case 'gallery':
      return <WidgetGallery state={state} />;
    case 'settings':
      return <SettingsView state={state} initialTab={params.get('tab') ?? undefined} />;
    case 'converter':
      return <DateConverterView state={state} initialDayISO={params.get('day') ?? undefined} />;
    case 'editor':
      return (
        <TaskEditor
          state={state}
          initialKind={(params.get('kind') as ItemKind | null) ?? 'task'}
          initialDayISO={params.get('day') ?? undefined}
          editItemId={params.get('id') ?? undefined}
        />
      );
    case 'popup':
    default:
      return <TrayPopup state={state} initialDayISO={params.get('day') ?? undefined} />;
  }
};
