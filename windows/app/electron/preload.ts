import { contextBridge, ipcRenderer } from 'electron';

export const dalBridge = {
  getState: () => ipcRenderer.invoke('dal:get-state'),
  onStateChanged: (callback: (state: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, state: unknown) => callback(state);
    ipcRenderer.on('dal:state-changed', listener);
    return () => ipcRenderer.removeListener('dal:state-changed', listener);
  },
  toggleTask: (payload: { itemID: string; occurrenceDay?: { year: number; month: number; day: number }; rowID: string }) =>
    ipcRenderer.invoke('dal:toggle-task', payload),
  saveAgendaItem: (payload: { item: unknown; original?: unknown; range?: 'occurrence' | 'future' | 'series' }) =>
    ipcRenderer.invoke('dal:save-agenda-item', payload),
  deleteAgendaItem: (payload: { item: unknown; range?: 'occurrence' | 'future' | 'series' }) =>
    ipcRenderer.invoke('dal:delete-agenda-item', payload),
  stepMonthOffset: (payload: { delta: number; widgetKind?: string }) =>
    ipcRenderer.invoke('dal:step-month-offset', payload),
  stepAgendaPage: (payload: { delta: number; pageCount: number; widgetKind?: string }) =>
    ipcRenderer.invoke('dal:step-agenda-page', payload),
  updateOptions: (patch: Record<string, unknown>) =>
    ipcRenderer.invoke('dal:update-options', patch),
  resetWidgetStyle: () =>
    ipcRenderer.invoke('dal:reset-widget-style'),
  refreshWeather: () =>
    ipcRenderer.invoke('dal:refresh-weather'),
  saveWeatherApiKey: (provider: string, key: string) =>
    ipcRenderer.invoke('dal:save-weather-api-key', { provider, key }),
  openDeepLink: (url: string) =>
    ipcRenderer.invoke('dal:open-deep-link', url),
  openWindow: (route: string, params?: Record<string, string>) =>
    ipcRenderer.invoke('dal:open-window', { route, params }),
  closeSelf: () =>
    ipcRenderer.invoke('dal:close-self'),
  pinWidget: (kind: string) =>
    ipcRenderer.invoke('dal:pin-widget', kind),
  removeWidget: (instanceId: string) =>
    ipcRenderer.invoke('dal:remove-widget', instanceId),
  updateWidgetInstance: (instanceId: string, patch: Record<string, unknown>) =>
    ipcRenderer.invoke('dal:update-widget-instance', { instanceId, patch }),
  showWidgetContextMenu: (instanceId: string) =>
    ipcRenderer.invoke('dal:show-widget-context-menu', instanceId),
  startResize: (instanceId: string, edge: string) =>
    ipcRenderer.invoke('dal:start-resize', { instanceId, edge }),
  exportBackup: () =>
    ipcRenderer.invoke('dal:export-backup'),
  importBackup: () =>
    ipcRenderer.invoke('dal:import-backup'),
  exportTasksCsv: () =>
    ipcRenderer.invoke('dal:export-tasks-csv'),
  exportEventsIcs: () =>
    ipcRenderer.invoke('dal:export-events-ics'),
  checkForUpdates: () =>
    ipcRenderer.invoke('dal:check-updates'),
  getAutoLaunch: () =>
    ipcRenderer.invoke('dal:get-auto-launch'),
  setAutoLaunch: (enabled: boolean) =>
    ipcRenderer.invoke('dal:set-auto-launch', enabled),
  copyText: (text: string) =>
    ipcRenderer.invoke('dal:copy-text', text),
  quitApp: () =>
    ipcRenderer.invoke('dal:quit'),
};

contextBridge.exposeInMainWorld('dal', dalBridge);
