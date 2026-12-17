import type {
  AgendaItem,
  EditRange,
  OptionsState,
  WeatherSnapshot,
  WidgetSnapshot,
  WidgetUIState,
} from '@dal/core';

export type WidgetResizeEdge =
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'topLeft'
  | 'topRight'
  | 'bottomLeft'
  | 'bottomRight';

export interface PlacedWidgetInstance {
  instanceId: string;
  kind: string;
  x: number;
  y: number;
  scale?: number;
  locked: boolean;
  alwaysOnTop: boolean;
  dualTimeCityId: string;
  worldClockCityIds: [string, string, string];
  analogClockCityId: string;
}

export interface DalAppState {
  snapshot: WidgetSnapshot;
  uiState: WidgetUIState;
  options: OptionsState;
  agendaItems: AgendaItem[];
  layout: PlacedWidgetInstance[];
  weatherSnapshot: WeatherSnapshot | null;
  systemDark: boolean;
  appVersion: string;
  instance: PlacedWidgetInstance | null;
  hasWeatherApiKeys: {
    openWeatherMap: boolean;
    weatherAPI: boolean;
  };
}

export interface DalBridgeAPI {
  getState(): Promise<DalAppState>;
  onStateChanged(callback: (state: DalAppState) => void): () => void;
  toggleTask(payload: {
    itemID: string;
    occurrenceDay?: { year: number; month: number; day: number };
    rowID: string;
  }): Promise<boolean>;
  saveAgendaItem(payload: {
    item: AgendaItem;
    original?: AgendaItem;
    range?: EditRange;
  }): Promise<boolean>;
  deleteAgendaItem(payload: { item: AgendaItem; range?: EditRange }): Promise<boolean>;
  stepMonthOffset(payload: { delta: number; widgetKind?: string }): Promise<WidgetUIState>;
  stepAgendaPage(payload: { delta: number; pageCount: number; widgetKind?: string }): Promise<WidgetUIState>;
  updateOptions(patch: Partial<OptionsState>): Promise<OptionsState>;
  resetWidgetStyle(): Promise<OptionsState>;
  refreshWeather(): Promise<WeatherSnapshot | null>;
  saveWeatherApiKey(provider: string, key: string): Promise<boolean>;
  openDeepLink(url: string): Promise<void>;
  openWindow(route: string, params?: Record<string, string>): Promise<void>;
  closeSelf(): Promise<void>;
  pinWidget(kind: string): Promise<PlacedWidgetInstance | null>;
  removeWidget(instanceId: string): Promise<boolean>;
  updateWidgetInstance(instanceId: string, patch: Partial<PlacedWidgetInstance>): Promise<PlacedWidgetInstance | null>;
  showWidgetContextMenu(instanceId: string): Promise<void>;
  startResize(instanceId: string, edge: WidgetResizeEdge): Promise<void>;
  exportBackup(): Promise<boolean>;
  importBackup(): Promise<{ ok: boolean; error?: string }>;
  exportTasksCsv(): Promise<boolean>;
  exportEventsIcs(): Promise<boolean>;
  checkForUpdates(): Promise<{ status: string; latestVersion?: string; url?: string }>;
  getAutoLaunch(): Promise<boolean>;
  setAutoLaunch(enabled: boolean): Promise<boolean>;
  copyText(text: string): Promise<boolean>;
  quitApp(): Promise<void>;
}

declare global {
  interface Window {
    dal: DalBridgeAPI;
  }
}
