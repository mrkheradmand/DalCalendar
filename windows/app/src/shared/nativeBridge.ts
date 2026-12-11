import {
  Agenda,
  applyLocalBackup,
  buildWidgetSnapshot,
  CivilDay,
  createDefaultOptions,
  DEFAULT_WIDGET_STYLE,
  exportEventsICS,
  fetchWeather,
  formatMenuBarDate,
  normalizeWidgetUIState,
  resetMonthOffsetState,
  resolveTimeZone,
  stepAgendaPageState,
  stepMonthOffsetState,
  WEATHER_CITIES,
  type AgendaItem,
  type LocalBackup,
  type OptionsState,
  type WeatherSnapshot,
  type WidgetUIState,
} from '@dal/core';
import type { DalAppState, DalBridgeAPI, PlacedWidgetInstance } from './dalTypes';

interface WebViewHostApi {
  postMessage(message: unknown): void;
  addEventListener(type: 'message', listener: (event: { data: unknown }) => void): void;
}

declare global {
  interface Window {
    chrome?: {
      webview?: WebViewHostApi;
    };
  }
}

export function installDalBridgeIfNeeded(): void {
  if (window.dal) return;
  const webview = window.chrome?.webview;
  if (!webview) return;

  let nextId = 1;
  const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  const listeners = new Set<(state: DalAppState) => void>();

  function rpc<T = unknown>(type: string, args: Record<string, unknown> = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      webview!.postMessage({ id, type, args });
    });
  }

  async function readJson<T>(name: string, fallback: T): Promise<T> {
    const raw = await rpc<string | null>('readFile', { name });
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  async function writeJson(name: string, value: unknown, broadcast = true): Promise<void> {
    await rpc('writeFile', { name, content: JSON.stringify(value, null, 2), broadcast });
  }

  async function loadAllState(): Promise<DalAppState> {
    const [hostInfo, rawOptions, rawAgenda, rawWeather, rawKeys, rawUiState] = await Promise.all([
      rpc<{
        systemDark: boolean;
        appVersion: string;
        systemPersian: boolean;
        layout: PlacedWidgetInstance[];
        instance: PlacedWidgetInstance | null;
      }>('getHostInfo'),
      readJson<Partial<OptionsState>>('options.json', {}),
      readJson<AgendaItem[]>('agenda.json', []),
      readJson<WeatherSnapshot | null>('weather-cache.json', null),
      readJson<Record<string, string>>('weather-keys.json', {}),
      readJson<WidgetUIState | null>('widget-ui-state.json', null),
    ]);

    const defaults = createDefaultOptions();
    const options: OptionsState = {
      ...defaults,
      ...rawOptions,
      widgetStyle: {
        ...DEFAULT_WIDGET_STYLE,
        ...(rawOptions.widgetStyle ?? {}),
      },
    };

    const agenda = new Agenda(null);
    agenda.items = rawAgenda;

    const fa =
      options.language === 'fa' ? true : options.language === 'en' ? false : hostInfo.systemPersian;
    const tz = resolveTimeZone(options.timeZoneID);
    const today = CivilDay.fromDate(new Date(), tz);

    const uiState = rawUiState
      ? normalizeWidgetUIState(rawUiState, today)
      : normalizeWidgetUIState(
          { dayISO: '', monthOffset: 0, agendaPage: 0, monthOffsets: {}, agendaPages: {} },
          today,
        );

    const snapshot = buildWidgetSnapshot({
      options,
      agenda,
      weatherSnapshot: rawWeather,
      today,
      fa,
    });

    const primary = options.persianPrimary ? 'persian' : 'gregorian';
    void rpc('setTrayTooltip', {
      text: `DalCalendar · ${formatMenuBarDate(today, primary, options.menuBarDateFormat)}`,
    });

    return {
      snapshot,
      uiState,
      options,
      agendaItems: agenda.items,
      layout: hostInfo.layout ?? [],
      weatherSnapshot: rawWeather,
      systemDark: hostInfo.systemDark,
      appVersion: hostInfo.appVersion,
      instance: hostInfo.instance ?? null,
      hasWeatherApiKeys: {
        openWeatherMap: Boolean(rawKeys.openWeatherMap?.trim()),
        weatherAPI: Boolean(rawKeys.weatherAPI?.trim()),
      },
    };
  }

  async function emitState(): Promise<void> {
    if (listeners.size === 0) return;
    const state = await loadAllState();
    for (const cb of listeners) cb(state);
  }

  webview.addEventListener('message', (event) => {
    const msg = typeof event.data === 'string' ? JSON.parse(event.data) : (event.data as Record<string, unknown>);
    if (!msg || typeof msg !== 'object') return;

    if ('replyTo' in msg && msg.replyTo !== undefined) {
      const entry = pending.get(Number(msg.replyTo));
      if (entry) {
        pending.delete(Number(msg.replyTo));
        if ('error' in msg && msg.error) entry.reject(new Error(String(msg.error)));
        else entry.resolve(msg.result);
      }
      return;
    }

    if (msg.event === 'dal:files-changed') {
      void emitState();
    }
  });

  // Native Win32 window drag on .drag-region elements
  window.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('.no-drag, button, input, select, textarea, a')) return;
    if (target.closest('.drag-region')) {
      void rpc('startDrag');
    }
  });

  async function refreshWeatherNow(): Promise<WeatherSnapshot | null> {
    const rawOptions = await readJson<Partial<OptionsState>>('options.json', {});
    const options = { ...createDefaultOptions(), ...rawOptions };
    if (!options.weatherEnabled) return null;
    const keys = await readJson<Record<string, string>>('weather-keys.json', {});
    const city = WEATHER_CITIES.find((c) => c.id === options.weatherCityId) ?? WEATHER_CITIES[0]!;
    try {
      const snap = await fetchWeather(
        options.weatherProvider,
        city,
        keys[options.weatherProvider],
        'DalCalendar/1.12.1',
      );
      await writeJson('weather-cache.json', snap, true);
      return snap;
    } catch {
      return null;
    }
  }

  const bridge: DalBridgeAPI = {
    getState: () => loadAllState(),

    onStateChanged: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },

    toggleTask: async ({ itemID, occurrenceDay, rowID: _rowID }) => {
      const items = await readJson<AgendaItem[]>('agenda.json', []);
      const agenda = new Agenda(null);
      agenda.items = items;
      const target =
        (occurrenceDay
          ? agenda.instances(CivilDay.fromJSON(occurrenceDay), 'UTC').find((i) => i.id === itemID)
          : undefined) ?? agenda.items.find((i) => i.id === itemID);
      if (!target) return false;
      agenda.toggleDone(target);
      await writeJson('agenda.json', agenda.items, true);
      return true;
    },

    saveAgendaItem: async ({ item, original, range }) => {
      const items = await readJson<AgendaItem[]>('agenda.json', []);
      const agenda = new Agenda(null);
      agenda.items = items;
      if (original && range) agenda.edit(item, original, range, false);
      else agenda.put(item);
      await writeJson('agenda.json', agenda.items, true);
      return true;
    },

    deleteAgendaItem: async ({ item, range }) => {
      const items = await readJson<AgendaItem[]>('agenda.json', []);
      const agenda = new Agenda(null);
      agenda.items = items;
      if (range) agenda.edit(item, item, range, true);
      else agenda.remove(item);
      await writeJson('agenda.json', agenda.items, true);
      return true;
    },

    stepMonthOffset: async ({ delta, widgetKind }) => {
      const state = await loadAllState();
      const today = CivilDay.fromDate(new Date(), resolveTimeZone(state.options.timeZoneID));
      const next =
        delta === 0
          ? resetMonthOffsetState(state.uiState, today, widgetKind ?? '')
          : stepMonthOffsetState(state.uiState, delta, today, widgetKind ?? '');
      await writeJson('widget-ui-state.json', next, true);
      return next;
    },

    stepAgendaPage: async ({ delta, pageCount, widgetKind }) => {
      const state = await loadAllState();
      const today = CivilDay.fromDate(new Date(), resolveTimeZone(state.options.timeZoneID));
      const next = stepAgendaPageState(state.uiState, delta, pageCount, today, widgetKind ?? '');
      await writeJson('widget-ui-state.json', next, true);
      return next;
    },

    updateOptions: async (patch) => {
      const current = (await loadAllState()).options;
      const next: OptionsState = {
        ...current,
        ...patch,
        widgetStyle: {
          ...current.widgetStyle,
          ...(patch.widgetStyle ?? {}),
        },
      };
      await writeJson('options.json', next, true);
      if (
        next.weatherEnabled &&
        (patch.weatherEnabled !== undefined ||
          patch.weatherCityId !== undefined ||
          patch.weatherProvider !== undefined)
      ) {
        void refreshWeatherNow();
      }
      return next;
    },

    resetWidgetStyle: async () => {
      const current = (await loadAllState()).options;
      const next: OptionsState = {
        ...current,
        widgetStyle: {
          ...DEFAULT_WIDGET_STYLE,
          customAccentColor: current.countdownColor,
        },
      };
      await writeJson('options.json', next, true);
      return next;
    },

    refreshWeather: () => refreshWeatherNow(),

    saveWeatherApiKey: async (provider, key) => {
      const keys = await readJson<Record<string, string>>('weather-keys.json', {});
      keys[provider] = key.trim();
      await writeJson('weather-keys.json', keys, true);
      return true;
    },

    openDeepLink: (url) => rpc('openDeepLink', { url }),
    openWindow: (route, params) => rpc('openWindow', { route, params: params ?? {} }),
    closeSelf: () => rpc('closeSelf'),
    pinWidget: (kind) => rpc('pinWidget', { kind }),
    removeWidget: (instanceId) => rpc('removeWidget', { instanceId }),
    updateWidgetInstance: (instanceId, patch) => rpc('updateWidgetInstance', { instanceId, patch }),
    showWidgetContextMenu: (instanceId) => rpc('showWidgetContextMenu', { instanceId }),

    exportBackup: async () => {
      const s = await loadAllState();
      const o = s.options;
      const backup: LocalBackup = {
        version: 1,
        items: s.agendaItems,
        language: o.language,
        appearance: o.appearance,
        persianPrimary: o.persianPrimary,
        secondary: o.secondary,
        tehran: o.timeZoneID === 'Asia/Tehran',
        names: o.names,
        religious: o.religious,
        cultural: o.cultural,
        professions: o.professions,
        international: o.international,
        followRegion: o.followRegion,
        us: o.us,
        ca: o.ca,
        menuBarDateFormat: o.menuBarDateFormat,
        menuBarAgendaIndicator: o.menuBarAgendaIndicator,
        countdownColor: o.countdownColor,
        darkCountdownCard: o.darkCountdownCard,
        darkMonthGrid: o.darkMonthGrid,
        keepPopupOpen: o.keepPopupOpen,
        timeZoneID: o.timeZoneID,
        widgetStyle: o.widgetStyle,
      };
      const today = CivilDay.fromDate(new Date(), resolveTimeZone(o.timeZoneID));
      return rpc<boolean>('showSaveDialog', {
        defaultName: `DalCalendar-Backup-${today.iso}.json`,
        filterName: 'JSON',
        ext: 'json',
        content: JSON.stringify(backup, null, 2),
      });
    },

    importBackup: async () => {
      const content = await rpc<string | null>('showOpenDialog', { filterName: 'JSON', ext: 'json' });
      if (!content) return { ok: false };
      try {
        const parsed = JSON.parse(content) as LocalBackup;
        const current = (await loadAllState()).options;
        const nextOpts = applyLocalBackup(parsed, current);
        await writeJson('options.json', nextOpts, false);
        await writeJson('agenda.json', parsed.items, true);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    },

    exportTasksCsv: async () => {
      const items = await readJson<AgendaItem[]>('agenda.json', []);
      const rows = ['id,title,date,done,repeat'];
      for (const item of items) {
        if (item.kind !== 'task') continue;
        const title = `"${item.title.replace(/"/g, '""')}"`;
        const day = CivilDay.fromJSON(item.date).iso;
        rows.push(`${item.id},${title},${day},${item.done},${item.rule?.unit ?? 'none'}`);
      }
      return rpc<boolean>('showSaveDialog', {
        defaultName: 'Tasks.csv',
        filterName: 'CSV',
        ext: 'csv',
        content: rows.join('\r\n'),
        bom: true,
      });
    },

    exportEventsIcs: async () => {
      const items = await readJson<AgendaItem[]>('agenda.json', []);
      return rpc<boolean>('showSaveDialog', {
        defaultName: 'Events.ics',
        filterName: 'iCalendar',
        ext: 'ics',
        content: exportEventsICS(items),
      });
    },

    checkForUpdates: async () => {
      try {
        const { appVersion } = await rpc<{ appVersion: string }>('getHostInfo');
        const r = await fetch('https://api.github.com/repos/mrkheradmand/DalCalendar/releases/latest', {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!r.ok) return { status: 'failed' };
        const json = (await r.json()) as { tag_name?: string; html_url?: string };
        const tag = (json.tag_name ?? '').replace(/^v/i, '');
        const url = json.html_url ?? 'https://github.com/mrkheradmand/DalCalendar/releases';
        const available = Boolean(tag && tag !== appVersion);
        if (available) void rpc('openExternal', { url });
        return { status: available ? 'available' : 'current', latestVersion: tag || appVersion, url };
      } catch {
        return { status: 'failed' };
      }
    },

    getAutoLaunch: () => rpc<boolean>('getAutoLaunch'),
    setAutoLaunch: (enabled) => rpc<boolean>('setAutoLaunch', { enabled }),
    copyText: (text) => rpc<boolean>('copyText', { text }),
    quitApp: () => rpc('quit'),
  };

  window.dal = bridge;
}
