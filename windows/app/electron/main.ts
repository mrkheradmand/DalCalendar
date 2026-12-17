import { checkWindowsUpdates } from '../src/shared/windowsUpdates.ts';
import {
  app,
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  nativeTheme,
  Notification,
  screen,
  shell,
  Tray,
} from 'electron';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  Agenda,
  applyLocalBackup,
  applyPendingActions,
  buildWidgetSnapshot,
  CivilDay,
  createDefaultOptions,
  DEFAULT_WIDGET_STYLE,
  exportEventsICS,
  fetchWeather,
  formatMenuBarDisplay,
  normalizeWidgetUIState,
  parseDeepLinkURL,
  resetMonthOffsetState,
  resolveTimeZone,
  stepAgendaPageState,
  stepMonthOffsetState,
  toggleTaskOptimistically,
  WEATHER_CITIES,
  type AgendaItem,
  type EditRange,
  type LocalBackup,
  type OptionsState,
  type WeatherSnapshot,
  type WidgetSnapshot,
  type WidgetUIState,
} from '../../core/src/index.ts';
import {
  createFileAgendaPersistence,
  createFileWidgetStore,
  defaultWindowsDataDir,
} from '../../core/src/storage.ts';
import { ensureAppIcons } from './icons.ts';
import {
  clampWidgetScale,
  getWidgetCatalogEntry,
  scaledWidgetDimensions,
  WIDGET_FAMILY_DIMENSIONS,
} from '../src/shared/widgetCatalog.ts';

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

declare const __DAL_WINDOWS_VERSION__: string;
const APP_VERSION = __DAL_WINDOWS_VERSION__;

const dataDir = defaultWindowsDataDir();
const optionsPath = path.join(dataDir, 'options.json');
const layoutPath = path.join(dataDir, 'widgets-layout.json');
const secretsPath = path.join(dataDir, 'weather-keys.json');

const agendaPersistence = createFileAgendaPersistence(dataDir);
const widgetStore = createFileWidgetStore(dataDir);

let options: OptionsState = loadOptions();
let weatherKeys: Record<string, string> = loadJsonSafe(secretsPath, {});
let weatherSnapshot: WeatherSnapshot | null = null;
let agenda = new Agenda(agendaPersistence);
let widgetLayout: PlacedWidgetInstance[] = [];

let tray: Tray | null = null;
let popupWindow: BrowserWindow | null = null;
let galleryWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let converterWindow: BrowserWindow | null = null;
let editorWindow: BrowserWindow | null = null;
const widgetWindows = new Map<string, BrowserWindow>();
const firedReminderKeys = new Set<string>();

function loadJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function saveJsonAtomic(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function loadOptions(): OptionsState {
  const defaults = createDefaultOptions();
  const saved = loadJsonSafe<Partial<OptionsState>>(optionsPath, {});
  return {
    ...defaults,
    ...saved,
    widgetStyle: {
      ...DEFAULT_WIDGET_STYLE,
      ...(saved.widgetStyle ?? {}),
    },
  };
}

function saveOptions(): void {
  saveJsonAtomic(optionsPath, options);
}

function isPersianUI(): boolean {
  if (options.language === 'fa') return true;
  if (options.language === 'en') return false;
  return app.getLocale().toLowerCase().startsWith('fa');
}

function currentToday(): CivilDay {
  return CivilDay.fromDate(new Date(), resolveTimeZone(options.timeZoneID));
}

function buildCurrentSnapshot(): WidgetSnapshot {
  const snap = buildWidgetSnapshot({
    options,
    agenda,
    weatherSnapshot,
    today: currentToday(),
    fa: isPersianUI(),
  });
  widgetStore.saveSnapshot(snap);
  return snap;
}

function loadUIState(): WidgetUIState {
  const today = currentToday();
  const loaded = widgetStore.loadUIState();
  const normalized = loaded ? normalizeWidgetUIState(loaded, today) : normalizeWidgetUIState({ dayISO: '', monthOffset: 0, agendaPage: 0, monthOffsets: {}, agendaPages: {} }, today);
  return normalized;
}

function getRendererBaseURL(): string {
  if (process.env.VITE_DEV_SERVER_URL) {
    return process.env.VITE_DEV_SERVER_URL;
  }
  return `file://${path.join(__dirname, '../dist/index.html')}`;
}

function buildRouteURL(route: string, query: Record<string, string> = {}): string {
  const base = getRendererBaseURL();
  const url = new URL(base);
  const search = new URLSearchParams({ route, ...query });
  url.hash = `#/?${search.toString()}`;
  return url.toString();
}

function getFullStatePayload(instance?: PlacedWidgetInstance) {
  const snapshot = buildCurrentSnapshot();
  const uiState = loadUIState();
  return {
    snapshot,
    uiState,
    options,
    agendaItems: agenda.items,
    layout: widgetLayout,
    weatherSnapshot,
    systemDark: nativeTheme.shouldUseDarkColors,
    appVersion: APP_VERSION,
    instance: instance ?? null,
    hasWeatherApiKeys: {
      openWeatherMap: Boolean(weatherKeys.openWeatherMap?.trim()),
      weatherAPI: Boolean(weatherKeys.weatherAPI?.trim()),
    },
  };
}

function broadcastState(): void {
  const snapshot = buildCurrentSnapshot();
  const uiState = loadUIState();
  const basePayload = {
    snapshot,
    uiState,
    options,
    agendaItems: agenda.items,
    layout: widgetLayout,
    weatherSnapshot,
    systemDark: nativeTheme.shouldUseDarkColors,
    appVersion: APP_VERSION,
    hasWeatherApiKeys: {
      openWeatherMap: Boolean(weatherKeys.openWeatherMap?.trim()),
      weatherAPI: Boolean(weatherKeys.weatherAPI?.trim()),
    },
  };

  for (const win of [popupWindow, galleryWindow, settingsWindow, converterWindow, editorWindow]) {
    if (win && !win.isDestroyed()) {
      win.webContents.send('dal:state-changed', { ...basePayload, instance: null });
    }
  }
  for (const [id, win] of widgetWindows.entries()) {
    if (win.isDestroyed()) continue;
    const inst = widgetLayout.find((w) => w.instanceId === id) ?? null;
    win.webContents.send('dal:state-changed', { ...basePayload, instance: inst });
  }
  refreshTrayTooltip();
}

function refreshTrayTooltip(): void {
  if (!tray) return;
  const label = formatMenuBarDisplay(options, isPersianUI());
  tray.setToolTip(`DalCalendar · ${label}`);
}

function createInitialLayoutIfNeeded(): void {
  if (fs.existsSync(layoutPath)) {
    widgetLayout = loadJsonSafe<PlacedWidgetInstance[]>(layoutPath, []);
    return;
  }
  const work = screen.getPrimaryDisplay().workArea;
  const smallDim = WIDGET_FAMILY_DIMENSIONS.small;
  const medDim = WIDGET_FAMILY_DIMENSIONS.medium;
  const rightMargin = 20;
  const topMargin = 20;

  widgetLayout = [
    {
      instanceId: crypto.randomUUID(),
      kind: 'DalCalendarWidget01_TodayGlass',
      x: work.x + work.width - smallDim.width - rightMargin,
      y: work.y + topMargin,
      locked: false,
      alwaysOnTop: false,
      dualTimeCityId: 'tehran-ir',
      worldClockCityIds: ['tehran-ir', 'london-gb', 'toronto-ca'],
      analogClockCityId: 'tehran-ir',
    },
    {
      instanceId: crypto.randomUUID(),
      kind: 'DalCalendarWidget04_TodayAgendaSplit',
      x: work.x + work.width - medDim.width - rightMargin,
      y: work.y + topMargin + smallDim.height + 14,
      locked: false,
      alwaysOnTop: false,
      dualTimeCityId: 'tehran-ir',
      worldClockCityIds: ['tehran-ir', 'london-gb', 'toronto-ca'],
      analogClockCityId: 'tehran-ir',
    },
  ];
  saveJsonAtomic(layoutPath, widgetLayout);
}

function saveLayout(): void {
  saveJsonAtomic(layoutPath, widgetLayout);
}

const preloadPath = path.join(__dirname, 'preload.cjs');

function spawnWidgetWindow(instance: PlacedWidgetInstance): void {
  const entry = getWidgetCatalogEntry(instance.kind);
  if (!entry) return;
  const baseDims = WIDGET_FAMILY_DIMENSIONS[entry.family];
  const dims = scaledWidgetDimensions(entry.family, instance.scale);

  const win = new BrowserWindow({
    width: dims.width,
    height: dims.height,
    x: Math.round(instance.x),
    y: Math.round(instance.y),
    frame: false,
    transparent: true,
    resizable: !instance.locked,
    maximizable: false,
    minimizable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: instance.alwaysOnTop,
    movable: !instance.locked,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setAspectRatio(baseDims.width / baseDims.height);
  win.loadURL(buildRouteURL('widget', { instanceId: instance.instanceId, kind: instance.kind }));
  win.on('moved', () => {
    if (win.isDestroyed()) return;
    const [x, y] = win.getPosition();
    const target = widgetLayout.find((w) => w.instanceId === instance.instanceId);
    if (target) {
      target.x = x;
      target.y = y;
      saveLayout();
    }
  });
  win.on('resized', () => {
    if (win.isDestroyed()) return;
    const [w] = win.getSize();
    const target = widgetLayout.find((item) => item.instanceId === instance.instanceId);
    if (target) {
      target.scale = clampWidgetScale(w / baseDims.width);
      saveLayout();
      broadcastState();
    }
  });
  win.on('closed', () => {
    widgetWindows.delete(instance.instanceId);
  });

  widgetWindows.set(instance.instanceId, win);
}

function toggleTrayPopup(selectedDayISO?: string): void {
  if (popupWindow && !popupWindow.isDestroyed()) {
    if (popupWindow.isVisible() && !selectedDayISO) {
      popupWindow.hide();
      return;
    }
    if (selectedDayISO) {
      popupWindow.loadURL(buildRouteURL('popup', { day: selectedDayISO }));
    }
    positionPopupWindow(popupWindow);
    popupWindow.show();
    popupWindow.focus();
    return;
  }

  popupWindow = new BrowserWindow({
    width: 374,
    height: 620,
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  popupWindow.loadURL(buildRouteURL('popup', selectedDayISO ? { day: selectedDayISO } : {}));
  popupWindow.once('ready-to-show', () => {
    if (!popupWindow || popupWindow.isDestroyed()) return;
    positionPopupWindow(popupWindow);
    popupWindow.show();
    popupWindow.focus();
  });
  popupWindow.on('blur', () => {
    if (!options.keepPopupOpen && popupWindow && !popupWindow.isDestroyed()) {
      popupWindow.hide();
    }
  });
  popupWindow.on('closed', () => {
    popupWindow = null;
  });
}

function positionPopupWindow(win: BrowserWindow): void {
  const work = screen.getPrimaryDisplay().workArea;
  const [w, h] = win.getSize();
  const x = work.x + work.width - w - 12;
  const y = work.y + work.height - h - 12;
  win.setPosition(Math.round(x), Math.round(y));
}

function openUtilityWindow(
  kind: 'gallery' | 'settings' | 'converter' | 'editor',
  query: Record<string, string> = {},
): void {
  const specs = {
    gallery: { width: 920, height: 680, title: 'DalCalendar — Widget Gallery', existing: galleryWindow },
    settings: { width: 660, height: 620, title: 'DalCalendar — Settings', existing: settingsWindow },
    converter: { width: 440, height: 390, title: 'DalCalendar — Convert Date', existing: converterWindow },
    editor: { width: 490, height: 520, title: 'DalCalendar — Task & Event Editor', existing: editorWindow },
  }[kind];

  if (specs.existing && !specs.existing.isDestroyed()) {
    if (Object.keys(query).length > 0) {
      specs.existing.loadURL(buildRouteURL(kind, query));
    }
    specs.existing.show();
    specs.existing.focus();
    return;
  }

  const win = new BrowserWindow({
    width: specs.width,
    height: specs.height,
    title: specs.title,
    frame: false,
    transparent: true,
    resizable: kind === 'gallery' || kind === 'settings',
    minWidth: kind === 'gallery' ? 760 : undefined,
    minHeight: kind === 'gallery' ? 540 : undefined,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadURL(buildRouteURL(kind, query));
  win.on('closed', () => {
    if (kind === 'gallery') galleryWindow = null;
    if (kind === 'settings') settingsWindow = null;
    if (kind === 'converter') converterWindow = null;
    if (kind === 'editor') editorWindow = null;
  });

  if (kind === 'gallery') galleryWindow = win;
  if (kind === 'settings') settingsWindow = win;
  if (kind === 'converter') converterWindow = win;
  if (kind === 'editor') editorWindow = win;
}

function handleDeepLink(rawUrl: string): void {
  const link = parseDeepLinkURL(rawUrl);
  if (!link) return;
  switch (link.kind) {
    case 'today':
      toggleTrayPopup(currentToday().iso);
      break;
    case 'day':
      toggleTrayPopup(link.day.iso);
      break;
    case 'newItem':
      openUtilityWindow('editor', {
        kind: link.itemKind,
        day: (link.day ?? currentToday()).iso,
      });
      break;
    case 'convert':
      openUtilityWindow('converter', {
        day: (link.day ?? currentToday()).iso,
      });
      break;
  }
}

async function refreshWeatherNow(): Promise<void> {
  if (!options.weatherEnabled) return;
  const city = WEATHER_CITIES.find((c) => c.id === options.weatherCityId) ?? WEATHER_CITIES[0]!;
  const apiKey = weatherKeys[options.weatherProvider];
  try {
    weatherSnapshot = await fetchWeather(options.weatherProvider, city, apiKey, `DalCalendar/${APP_VERSION}`);
    broadcastState();
  } catch {
    // Keep prior weather snapshot on transient network error
  }
}

function checkLocalReminders(): void {
  if (!Notification.isSupported()) return;
  const now = new Date();
  const zone = resolveTimeZone(options.timeZoneID);
  const today = currentToday();
  const items = agenda.on(today, zone);
  const fa = isPersianUI();

  for (const item of items) {
    if (item.reminderMinutes === undefined) continue;
    if (item.kind === 'task' && item.done) continue;
    const key = `${item.id}:${today.iso}:${item.reminderMinutes}`;
    if (firedReminderKeys.has(key)) continue;

    let triggerMs: number;
    if (item.startMs !== undefined) {
      triggerMs = item.startMs - item.reminderMinutes * 60_000;
    } else {
      const hours = Math.floor(item.reminderMinutes / 60);
      const mins = item.reminderMinutes % 60;
      const localDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, mins, 0, 0);
      triggerMs = localDate.getTime();
    }

    const diff = now.getTime() - triggerMs;
    if (diff >= 0 && diff < 60_000) {
      firedReminderKeys.add(key);
      const notif = new Notification({
        title: item.title,
        body: item.kind === 'event' ? (fa ? 'یادآور رویداد دال' : 'DalCalendar Event Reminder') : (fa ? 'یادآور کار دال' : 'DalCalendar Task Reminder'),
      });
      notif.on('click', () => toggleTrayPopup(today.iso));
      notif.show();
    }
  }
}

function createTray(iconPath: string): void {
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon);
  refreshTrayTooltip();

  const buildMenu = () => {
    const fa = isPersianUI();
    return Menu.buildFromTemplate([
      { label: fa ? 'باز کردن تقویم' : 'Open Calendar', click: () => toggleTrayPopup() },
      { label: fa ? 'کار جدید...' : 'New Task...', click: () => openUtilityWindow('editor', { kind: 'task', day: currentToday().iso }) },
      { label: fa ? 'رویداد جدید...' : 'New Event...', click: () => openUtilityWindow('editor', { kind: 'event', day: currentToday().iso }) },
      { label: fa ? 'تبدیل تاریخ' : 'Convert Date', click: () => openUtilityWindow('converter', { day: currentToday().iso }) },
      { type: 'separator' },
      { label: fa ? 'گالری ویجت‌های دسکتاپ (۳۱)' : 'Desktop Widget Gallery (31)', click: () => openUtilityWindow('gallery') },
      { label: fa ? 'تنظیمات' : 'Settings...', click: () => openUtilityWindow('settings') },
      { type: 'separator' },
      { label: fa ? 'خروج از دال' : 'Quit DalCalendar', click: () => app.quit() },
    ]);
  };

  tray.on('click', () => toggleTrayPopup());
  tray.on('right-click', () => tray?.popUpContextMenu(buildMenu()));
}

function showWidgetContextMenu(instanceId: string): void {
  const inst = widgetLayout.find((w) => w.instanceId === instanceId);
  if (!inst) return;
  const fa = isPersianUI();
  const win = widgetWindows.get(instanceId);

  const menu = Menu.buildFromTemplate([
    {
      label: fa ? 'قفل‌کردن جایگاه' : 'Lock Position',
      type: 'checkbox',
      checked: inst.locked,
      click: () => {
        inst.locked = !inst.locked;
        win?.setMovable(!inst.locked);
        win?.setResizable(!inst.locked);
        saveLayout();
        broadcastState();
      },
    },
    {
      label: fa ? 'نمایش روی همه پنجره‌ها' : 'Always on Top',
      type: 'checkbox',
      checked: inst.alwaysOnTop,
      click: () => {
        inst.alwaysOnTop = !inst.alwaysOnTop;
        win?.setAlwaysOnTop(inst.alwaysOnTop);
        saveLayout();
        broadcastState();
      },
    },
    {
      label: fa ? 'بازنشانی اندازه' : 'Reset Size',
      enabled: Math.abs(clampWidgetScale(inst.scale) - 1) > 0.01,
      click: () => {
        const entry = getWidgetCatalogEntry(inst.kind);
        if (!entry) return;
        const base = WIDGET_FAMILY_DIMENSIONS[entry.family];
        inst.scale = 1;
        win?.setSize(base.width, base.height);
        saveLayout();
        broadcastState();
      },
    },
    { type: 'separator' },
    {
      label: fa ? 'افزودن ویجت دیگر...' : 'Add Another Widget...',
      click: () => openUtilityWindow('gallery'),
    },
    {
      label: fa ? 'تنظیمات ظاهر ویجت‌ها...' : 'Customize Widget Style...',
      click: () => openUtilityWindow('settings', { tab: 'widgets' }),
    },
    { type: 'separator' },
    {
      label: fa ? 'حذف این ویجت' : 'Remove Widget',
      click: () => {
        widgetLayout = widgetLayout.filter((w) => w.instanceId !== instanceId);
        saveLayout();
        win?.close();
        broadcastState();
      },
    },
  ]);
  menu.popup({ window: win });
}

function registerIpcHandlers(): void {
  ipcMain.handle('dal:get-state', (event) => {
    const senderWin = BrowserWindow.fromWebContents(event.sender);
    let matchedInstance: PlacedWidgetInstance | undefined;
    for (const [id, win] of widgetWindows.entries()) {
      if (win === senderWin) {
        matchedInstance = widgetLayout.find((w) => w.instanceId === id);
        break;
      }
    }
    return getFullStatePayload(matchedInstance);
  });

  ipcMain.handle('dal:toggle-task', (_e, payload: { itemID: string; occurrenceDay?: { year: number; month: number; day: number }; rowID: string }) => {
    toggleTaskOptimistically(widgetStore, payload);
    applyPendingActions(widgetStore, agenda, resolveTimeZone(options.timeZoneID), currentToday());
    broadcastState();
    return true;
  });

  ipcMain.handle('dal:save-agenda-item', (_e, payload: { item: AgendaItem; original?: AgendaItem; range?: EditRange }) => {
    if (payload.original && payload.range) {
      agenda.edit(payload.item, payload.original, payload.range, false);
    } else {
      agenda.put(payload.item);
    }
    broadcastState();
    return true;
  });

  ipcMain.handle('dal:delete-agenda-item', (_e, payload: { item: AgendaItem; range?: EditRange }) => {
    if (payload.range) {
      agenda.edit(payload.item, payload.item, payload.range, true);
    } else {
      agenda.remove(payload.item);
    }
    broadcastState();
    return true;
  });

  ipcMain.handle('dal:step-month-offset', (_e, payload: { delta: number; widgetKind?: string }) => {
    const today = currentToday();
    const cur = loadUIState();
    const next =
      payload.delta === 0
        ? resetMonthOffsetState(cur, today, payload.widgetKind ?? '')
        : stepMonthOffsetState(cur, payload.delta, today, payload.widgetKind ?? '');
    widgetStore.saveUIState(next);
    broadcastState();
    return next;
  });

  ipcMain.handle('dal:step-agenda-page', (_e, payload: { delta: number; pageCount: number; widgetKind?: string }) => {
    const today = currentToday();
    const cur = loadUIState();
    const next = stepAgendaPageState(cur, payload.delta, payload.pageCount, today, payload.widgetKind ?? '');
    widgetStore.saveUIState(next);
    broadcastState();
    return next;
  });

  ipcMain.handle('dal:update-options', async (_e, patch: Partial<OptionsState>) => {
    const weatherChanged =
      (patch.weatherEnabled !== undefined && patch.weatherEnabled !== options.weatherEnabled) ||
      (patch.weatherCityId !== undefined && patch.weatherCityId !== options.weatherCityId) ||
      (patch.weatherProvider !== undefined && patch.weatherProvider !== options.weatherProvider);
    options = {
      ...options,
      ...patch,
      widgetStyle: {
        ...options.widgetStyle,
        ...(patch.widgetStyle ?? {}),
      },
    };
    saveOptions();
    broadcastState();
    if (weatherChanged && options.weatherEnabled) {
      await refreshWeatherNow();
    }
    return options;
  });

  ipcMain.handle('dal:reset-widget-style', () => {
    options = {
      ...options,
      widgetStyle: {
        ...DEFAULT_WIDGET_STYLE,
        customAccentColor: options.countdownColor,
      },
    };
    saveOptions();
    broadcastState();
    return options;
  });

  ipcMain.handle('dal:refresh-weather', async () => {
    await refreshWeatherNow();
    return weatherSnapshot;
  });

  ipcMain.handle('dal:save-weather-api-key', (_e, payload: { provider: string; key: string }) => {
    weatherKeys[payload.provider] = payload.key.trim();
    saveJsonAtomic(secretsPath, weatherKeys);
    broadcastState();
    return true;
  });

  ipcMain.handle('dal:open-deep-link', (_e, url: string) => {
    handleDeepLink(url);
  });

  ipcMain.handle('dal:open-window', (_e, payload: { route: 'gallery' | 'settings' | 'converter' | 'editor'; params?: Record<string, string> }) => {
    openUtilityWindow(payload.route, payload.params ?? {});
  });

  ipcMain.handle('dal:close-self', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win === popupWindow) win?.hide();
    else win?.close();
  });

  ipcMain.handle('dal:pin-widget', (_e, kind: string) => {
    const entry = getWidgetCatalogEntry(kind);
    if (!entry) return null;
    const dims = WIDGET_FAMILY_DIMENSIONS[entry.family];
    const work = screen.getPrimaryDisplay().workArea;
    const offset = (widgetLayout.length % 6) * 26;
    const inst: PlacedWidgetInstance = {
      instanceId: crypto.randomUUID(),
      kind,
      x: Math.max(work.x + 16, Math.round(work.x + work.width / 2 - dims.width / 2 + offset)),
      y: Math.max(work.y + 16, Math.round(work.y + work.height / 2 - dims.height / 2 + offset)),
      locked: false,
      alwaysOnTop: false,
      dualTimeCityId: 'tehran-ir',
      worldClockCityIds: ['tehran-ir', 'london-gb', 'toronto-ca'],
      analogClockCityId: 'tehran-ir',
    };
    widgetLayout.push(inst);
    saveLayout();
    spawnWidgetWindow(inst);
    broadcastState();
    return inst;
  });

  ipcMain.handle('dal:remove-widget', (_e, instanceId: string) => {
    widgetLayout = widgetLayout.filter((w) => w.instanceId !== instanceId);
    saveLayout();
    const win = widgetWindows.get(instanceId);
    if (win && !win.isDestroyed()) win.close();
    broadcastState();
    return true;
  });

  ipcMain.handle('dal:update-widget-instance', (_e, payload: { instanceId: string; patch: Partial<PlacedWidgetInstance> }) => {
    const target = widgetLayout.find((w) => w.instanceId === payload.instanceId);
    if (!target) return null;
    Object.assign(target, payload.patch);
    saveLayout();
    const win = widgetWindows.get(payload.instanceId);
    if (win && !win.isDestroyed()) {
      if (payload.patch.alwaysOnTop !== undefined) win.setAlwaysOnTop(target.alwaysOnTop);
      if (payload.patch.locked !== undefined) {
        win.setMovable(!target.locked);
        win.setResizable(!target.locked);
      }
      if (payload.patch.scale !== undefined) {
        const entry = getWidgetCatalogEntry(target.kind);
        if (entry) {
          const dims = scaledWidgetDimensions(entry.family, target.scale);
          target.scale = dims.scale;
          win.setSize(dims.width, dims.height);
        }
      }
    }
    broadcastState();
    return target;
  });

  ipcMain.handle('dal:show-widget-context-menu', (_e, instanceId: string) => {
    showWidgetContextMenu(instanceId);
  });

  ipcMain.handle('dal:start-resize', () => {
    // Handled natively in standalone WinForms host; Electron uses native edge drag.
  });

  ipcMain.handle('dal:export-backup', async () => {
    const backup: LocalBackup = {
      version: 1,
      items: agenda.items,
      language: options.language,
      appearance: options.appearance,
      persianPrimary: options.persianPrimary,
      secondary: options.secondary,
      tehran: options.timeZoneID === 'Asia/Tehran',
      names: options.names,
      religious: options.religious,
      cultural: options.cultural,
      professions: options.professions,
      international: options.international,
      followRegion: options.followRegion,
      us: options.us,
      ca: options.ca,
      menuBarDateFormat: options.menuBarDateFormat,
      menuBarAgendaIndicator: options.menuBarAgendaIndicator,
      countdownColor: options.countdownColor,
      darkCountdownCard: options.darkCountdownCard,
      darkMonthGrid: options.darkMonthGrid,
      keepPopupOpen: options.keepPopupOpen,
      timeZoneID: options.timeZoneID,
      widgetStyle: options.widgetStyle,
    };
    const res = await dialog.showSaveDialog({
      defaultPath: `DalCalendar-Backup-${currentToday().iso}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) return false;
    fs.writeFileSync(res.filePath, JSON.stringify(backup, null, 2), 'utf8');
    return true;
  });

  ipcMain.handle('dal:import-backup', async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (res.canceled || res.filePaths.length === 0) return { ok: false };
    try {
      const parsed = JSON.parse(fs.readFileSync(res.filePaths[0]!, 'utf8')) as LocalBackup;
      options = applyLocalBackup(parsed, options);
      saveOptions();
      agenda.commit(parsed.items);
      broadcastState();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle('dal:export-tasks-csv', async () => {
    const res = await dialog.showSaveDialog({
      defaultPath: 'Tasks.csv',
      filters: [{ name: 'CSV', extensions: ['csv'] }],
    });
    if (res.canceled || !res.filePath) return false;
    const rows = ['id,title,date,done,repeat'];
    for (const item of agenda.items) {
      if (item.kind !== 'task') continue;
      const title = `"${item.title.replace(/"/g, '""')}"`;
      const day = CivilDay.fromJSON(item.date).iso;
      rows.push(`${item.id},${title},${day},${item.done},${item.rule?.unit ?? 'none'}`);
    }
    fs.writeFileSync(res.filePath, '\uFEFF' + rows.join('\r\n'), 'utf8');
    return true;
  });

  ipcMain.handle('dal:export-events-ics', async () => {
    const res = await dialog.showSaveDialog({
      defaultPath: 'Events.ics',
      filters: [{ name: 'iCalendar', extensions: ['ics'] }],
    });
    if (res.canceled || !res.filePath) return false;
    fs.writeFileSync(res.filePath, exportEventsICS(agenda.items), 'utf8');
    return true;
  });

  ipcMain.handle('dal:check-updates', async () => {
    try {
      const result = await checkWindowsUpdates(APP_VERSION);
      if (result.status === 'available') void shell.openExternal(result.url);
      return result;
    } catch {
      return { status: 'failed' };
    }
  });

  ipcMain.handle('dal:get-auto-launch', () => {
    return app.getLoginItemSettings().openAtLogin;
  });

  ipcMain.handle('dal:set-auto-launch', (_e, enabled: boolean) => {
    app.setLoginItemSettings({ openAtLogin: enabled });
    return app.getLoginItemSettings().openAtLogin;
  });

  ipcMain.handle('dal:copy-text', (_e, text: string) => {
    clipboard.writeText(text);
    return true;
  });

  ipcMain.handle('dal:quit', () => {
    app.quit();
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.setAppUserModelId('local.jey.DalCalendar');
  app.setAsDefaultProtocolClient('dalcalendar');

  app.on('second-instance', (_event, argv) => {
    const urlArg = argv.find((a) => a.startsWith('dalcalendar://'));
    if (urlArg) handleDeepLink(urlArg);
    else toggleTrayPopup();
  });

  app.whenReady().then(() => {
    const iconsDir = path.join(dataDir, 'icons');
    const icons = ensureAppIcons(iconsDir);

    registerIpcHandlers();
    createTray(icons.trayPng);
    createInitialLayoutIfNeeded();
    for (const instance of widgetLayout) {
      spawnWidgetWindow(instance);
    }

    if (options.weatherEnabled) {
      void refreshWeatherNow();
    }

    nativeTheme.on('updated', () => broadcastState());

    setInterval(() => {
      checkLocalReminders();
      refreshTrayTooltip();
    }, 30_000);

    setInterval(() => {
      if (options.weatherEnabled) void refreshWeatherNow();
    }, options.weatherRefreshMinutes * 60_000);

    if (process.argv.includes('--open')) {
      toggleTrayPopup();
    }

    if (process.argv.includes('--smoke-test')) {
      setTimeout(() => {
        app.exit(0);
      }, 2000);
    }

    const launchLink = process.argv.find((a) => a.startsWith('dalcalendar://'));
    if (launchLink) handleDeepLink(launchLink);

    app.on('window-all-closed', () => {
      // Keep tray-resident app alive when utility windows close
    });
  });
}
