import fs from 'node:fs';
import path from 'node:path';
import type { AgendaItem, AgendaPersistence } from './agenda.ts';
import type {
  WidgetPendingAction,
  WidgetSnapshot,
  WidgetStorePersistence,
  WidgetUIState,
} from './widgetSnapshot.ts';

function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function readJsonOptional<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

export function defaultWindowsDataDir(): string {
  const appData = process.env.APPDATA || path.join(process.env.USERPROFILE || '.', 'AppData', 'Roaming');
  return path.join(appData, 'DalCalendar');
}

export function createFileAgendaPersistence(baseDir = defaultWindowsDataDir()): AgendaPersistence {
  const filePath = path.join(baseDir, 'agenda.json');
  return {
    load(): AgendaItem[] | null {
      return readJsonOptional<AgendaItem[]>(filePath);
    },
    save(items: AgendaItem[]): void {
      writeJsonAtomic(filePath, items);
    },
  };
}

export function createFileWidgetStore(baseDir = defaultWindowsDataDir()): WidgetStorePersistence {
  const snapshotPath = path.join(baseDir, 'widget-snapshot.json');
  const uiStatePath = path.join(baseDir, 'widget-ui-state.json');
  const actionsPath = path.join(baseDir, 'widget-actions.json');

  return {
    loadSnapshot(): WidgetSnapshot | null {
      try {
        return readJsonOptional<WidgetSnapshot>(snapshotPath);
      } catch {
        return null;
      }
    },
    saveSnapshot(snapshot: WidgetSnapshot): void {
      writeJsonAtomic(snapshotPath, snapshot);
    },
    loadUIState(): WidgetUIState | null {
      try {
        return readJsonOptional<WidgetUIState>(uiStatePath);
      } catch {
        return null;
      }
    },
    saveUIState(state: WidgetUIState): void {
      writeJsonAtomic(uiStatePath, state);
    },
    loadPendingActions(): WidgetPendingAction[] {
      try {
        return readJsonOptional<WidgetPendingAction[]>(actionsPath) ?? [];
      } catch {
        return [];
      }
    },
    savePendingActions(actions: WidgetPendingAction[]): void {
      if (actions.length === 0) {
        if (fs.existsSync(actionsPath)) fs.unlinkSync(actionsPath);
        return;
      }
      writeJsonAtomic(actionsPath, actions);
    },
  };
}
