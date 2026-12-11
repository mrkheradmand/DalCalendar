import colorsData from '../data/colors.json' with { type: 'json' };

export type CountdownColorId =
  | 'cobalt'
  | 'sky'
  | 'cyan'
  | 'teal'
  | 'emerald'
  | 'leaf'
  | 'olive'
  | 'indigo'
  | 'violet'
  | 'lavender'
  | 'amber'
  | 'marigold'
  | 'burntOrange'
  | 'coral'
  | 'crimson'
  | 'rose'
  | 'plum'
  | 'bronze'
  | 'slate'
  | 'graphite';

export type ColorScheme = 'light' | 'dark';

export interface CountdownColorEntry {
  readonly id: CountdownColorId;
  readonly en: string;
  readonly fa: string;
  readonly hex: string;
  readonly rgb: number;
}

export interface RGBAColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export const COUNTDOWN_COLORS: readonly CountdownColorEntry[] = colorsData as readonly CountdownColorEntry[];

const COLOR_MAP = new Map<string, CountdownColorEntry>(
  COUNTDOWN_COLORS.map((c) => [c.id, c]),
);

export function getCountdownColorEntry(id: CountdownColorId | string): CountdownColorEntry {
  return COLOR_MAP.get(id) ?? COUNTDOWN_COLORS[0]!;
}

export function countdownColorTitle(id: CountdownColorId, persian: boolean): string {
  const entry = getCountdownColorEntry(id);
  return persian ? entry.fa : entry.en;
}

export function countdownColorRGB(
  id: CountdownColorId,
  scheme: ColorScheme,
  forText = false,
): RGBAColor {
  if (id === 'cobalt') {
    // Matches SwiftUI's .blue system color in light/dark sRGB
    return scheme === 'dark'
      ? { r: 10 / 255, g: 132 / 255, b: 1, a: 1 }
      : { r: 0, g: 122 / 255, b: 1, a: 1 };
  }
  const { rgb } = getCountdownColorEntry(id);
  const lift = scheme === 'dark' ? 0.4 : 0.0;
  const scale = scheme === 'light' && forText ? 0.68 : 1 - lift;
  const channel = (shift: number): number => (((rgb >> shift) & 0xff) / 255) * scale + lift;
  return {
    r: channel(16),
    g: channel(8),
    b: channel(0),
    a: 1,
  };
}

export function rgbaToCss(color: RGBAColor): string {
  const r = Math.round(Math.max(0, Math.min(1, color.r)) * 255);
  const g = Math.round(Math.max(0, Math.min(1, color.g)) * 255);
  const b = Math.round(Math.max(0, Math.min(1, color.b)) * 255);
  const a = Math.max(0, Math.min(1, color.a));
  return a >= 0.999 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(4))})`;
}
