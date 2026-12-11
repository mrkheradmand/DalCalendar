import citiesData from '../data/cities.json' with { type: 'json' };
import { digits } from './calendar.ts';

export interface WeatherCity {
  readonly id: string;
  readonly en: string;
  readonly fa: string;
  readonly countryEn: string;
  readonly countryFa: string;
  readonly lat: number;
  readonly lon: number;
  readonly tz?: string;
}

export type TemperatureUnit = 'celsius' | 'fahrenheit';
export type WeatherRefreshInterval = 15 | 30 | 60;
export type WeatherCondition = 'clearDay' | 'clearNight' | 'cloudy' | 'rain' | 'snow' | 'wind';
export type WeatherProviderId = 'openMeteo' | 'metNorway' | 'wttrIn' | 'openWeatherMap' | 'weatherAPI';

export interface WeatherSnapshot {
  readonly cityID: string;
  readonly provider: WeatherProviderId;
  readonly temperatureCelsius: number;
  readonly windSpeedKmh: number;
  readonly isDay: boolean;
  readonly condition: WeatherCondition;
  readonly fetchedAtMs: number;
}

export type WeatherErrorCode =
  | 'missingAPIKey'
  | 'unauthorized'
  | 'rateLimited'
  | 'httpStatus'
  | 'invalidResponse'
  | 'network';

export class WeatherError extends Error {
  readonly code: WeatherErrorCode;
  readonly status?: number;

  constructor(code: WeatherErrorCode, status?: number) {
    super(status ? `${code}:${status}` : code);
    this.code = code;
    this.status = status;
  }
}

export const WIND_THRESHOLD_KMH = 35.0;
export const WEATHER_CITIES: readonly WeatherCity[] = citiesData as readonly WeatherCity[];

export function isValidCityCoordinate(city: Pick<WeatherCity, 'lat' | 'lon'>): boolean {
  return (
    Number.isFinite(city.lat) &&
    Number.isFinite(city.lon) &&
    city.lat >= -90 &&
    city.lat <= 90 &&
    city.lon >= -180 &&
    city.lon <= 180
  );
}

export function normalizeSearchText(text: string): string {
  const folded = text.normalize('NFKD').replace(/[\u0300-\u036f\u064B-\u065F\u0670]/g, '').toLowerCase();
  let out = '';
  let lastWasSpace = true;
  for (const ch of folded) {
    const code = ch.codePointAt(0)!;
    if (code === 0x0622 || code === 0x0623 || code === 0x0625 || code === 0x0671) {
      out += '\u0627';
      lastWasSpace = false;
    } else if (code === 0x064a || code === 0x0649) {
      out += '\u06cc';
      lastWasSpace = false;
    } else if (code === 0x0643) {
      out += '\u06a9';
      lastWasSpace = false;
    } else if (code === 0x0629 || code === 0x06c0) {
      out += '\u0647';
      lastWasSpace = false;
    } else if (code === 0x200c || code === 0x200d || code === 0x0640) {
      if (!lastWasSpace) {
        out += ' ';
        lastWasSpace = true;
      }
    } else if (/[\p{L}\p{N}]/u.test(ch)) {
      out += ch;
      lastWasSpace = false;
    } else if (!lastWasSpace) {
      out += ' ';
      lastWasSpace = true;
    }
  }
  return out.trim();
}

export function filterWeatherCities(cities: readonly WeatherCity[], query: string): WeatherCity[] {
  const needle = normalizeSearchText(query);
  if (!needle) return [...cities];
  const compactNeedle = needle.replace(/ /g, '');
  const ranked: Array<{ rank: number; index: number; city: WeatherCity }> = [];

  for (let index = 0; index < cities.length; index++) {
    const city = cities[index]!;
    const en = normalizeSearchText(city.en);
    const fa = normalizeSearchText(city.fa);
    const cEn = normalizeSearchText(city.countryEn);
    const cFa = normalizeSearchText(city.countryFa);
    const enCompact = en.replace(/ /g, '');
    const faCompact = fa.replace(/ /g, '');

    if (
      en.startsWith(needle) ||
      fa.startsWith(needle) ||
      enCompact.startsWith(compactNeedle) ||
      faCompact.startsWith(compactNeedle)
    ) {
      ranked.push({ rank: 0, index, city });
    } else if (
      en.includes(needle) ||
      fa.includes(needle) ||
      enCompact.includes(compactNeedle) ||
      faCompact.includes(compactNeedle)
    ) {
      ranked.push({ rank: 1, index, city });
    } else if (cEn.includes(needle) || cFa.includes(needle)) {
      ranked.push({ rank: 2, index, city });
    }
  }
  ranked.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.index - b.index));
  return ranked.map((r) => r.city);
}

export function formatTemperature(
  celsius: number,
  unit: TemperatureUnit,
  persian: boolean,
  includeUnit = false,
): string {
  const converted = unit === 'fahrenheit' ? (celsius * 9) / 5 + 32 : celsius;
  const rounded = Math.round(converted);
  const absNum = Math.abs(rounded);
  const numStr = persian ? digits(absNum) : String(absNum);
  const sign = rounded < 0 ? (persian ? '−' : '-') : '';
  const suffix = includeUnit ? (unit === 'fahrenheit' ? '°F' : '°C') : '°';
  return `${sign}${numStr}${suffix}`;
}

export function classifyWeatherCondition(params: {
  snow: boolean;
  rain: boolean;
  cloudy: boolean;
  isDay: boolean;
  windKmh: number;
  forceWind?: boolean;
}): WeatherCondition {
  if (params.snow) return 'snow';
  if (params.rain) return 'rain';
  if (params.forceWind || params.windKmh >= WIND_THRESHOLD_KMH) return 'wind';
  if (params.cloudy) return 'cloudy';
  return params.isDay ? 'clearDay' : 'clearNight';
}

export function buildWeatherRequest(
  provider: WeatherProviderId,
  city: WeatherCity,
  apiKey?: string | null,
  userAgent = 'DalCalendar/1.12.1',
  lastModified?: string | null,
): { url: string; headers: Record<string, string> } {
  const lat = city.lat.toFixed(4);
  const lon = city.lon.toFixed(4);
  const headers: Record<string, string> = {
    'User-Agent': userAgent,
    Accept: 'application/json',
  };

  let url: string;
  switch (provider) {
    case 'openMeteo': {
      const u = new URL('https://api.open-meteo.com/v1/forecast');
      u.searchParams.set('latitude', lat);
      u.searchParams.set('longitude', lon);
      u.searchParams.set('current', 'temperature_2m,weather_code,wind_speed_10m,is_day');
      u.searchParams.set('wind_speed_unit', 'kmh');
      url = u.toString();
      break;
    }
    case 'metNorway': {
      const u = new URL('https://api.met.no/weatherapi/locationforecast/2.0/compact');
      u.searchParams.set('lat', lat);
      u.searchParams.set('lon', lon);
      url = u.toString();
      if (lastModified) headers['If-Modified-Since'] = lastModified;
      break;
    }
    case 'wttrIn':
      url = `https://wttr.in/${lat},${lon}?format=j1`;
      break;
    case 'openWeatherMap': {
      const key = (apiKey ?? '').trim();
      if (!key) throw new WeatherError('missingAPIKey');
      const u = new URL('https://api.openweathermap.org/data/2.5/weather');
      u.searchParams.set('lat', lat);
      u.searchParams.set('lon', lon);
      u.searchParams.set('units', 'metric');
      u.searchParams.set('appid', key);
      url = u.toString();
      break;
    }
    case 'weatherAPI': {
      const key = (apiKey ?? '').trim();
      if (!key) throw new WeatherError('missingAPIKey');
      const u = new URL('https://api.weatherapi.com/v1/current.json');
      u.searchParams.set('key', key);
      u.searchParams.set('q', `${lat},${lon}`);
      u.searchParams.set('aqi', 'no');
      url = u.toString();
      break;
    }
  }
  return { url, headers };
}

function parseWttrClockMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const parts = raw.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const ampm = parts[parts.length - 1]!.toUpperCase();
  if (ampm !== 'AM' && ampm !== 'PM') return null;
  const hm = parts[parts.length - 2]!.split(':');
  if (hm.length !== 2) return null;
  let h = Number.parseInt(hm[0]!, 10);
  const m = Number.parseInt(hm[1]!, 10);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 1 || h > 12 || m < 0 || m > 59) return null;
  if (ampm === 'AM') {
    if (h === 12) h = 0;
  } else if (h !== 12) {
    h += 12;
  }
  return h * 60 + m;
}

export function parseWeatherResponse(
  provider: WeatherProviderId,
  rawJson: unknown,
  city: WeatherCity,
  nowMs = Date.now(),
): WeatherSnapshot {
  const data = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
  if (!data || typeof data !== 'object') throw new WeatherError('invalidResponse');

  switch (provider) {
    case 'openMeteo': {
      const cur = (data as { current?: Record<string, number | undefined> }).current;
      if (!cur || typeof cur.temperature_2m !== 'number' || typeof cur.weather_code !== 'number') {
        throw new WeatherError('invalidResponse');
      }
      const code = cur.weather_code;
      const wind = Math.max(0, cur.wind_speed_10m ?? 0);
      const isDay = (cur.is_day ?? 1) !== 0;
      const snow = [71, 73, 75, 77, 85, 86].includes(code);
      const rain = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code);
      const cloudy = [2, 3, 45, 48].includes(code);
      return {
        cityID: city.id,
        provider,
        temperatureCelsius: cur.temperature_2m,
        windSpeedKmh: wind,
        isDay,
        condition: classifyWeatherCondition({ snow, rain, cloudy, isDay, windKmh: wind }),
        fetchedAtMs: nowMs,
      };
    }

    case 'metNorway': {
      const first = (data as any)?.properties?.timeseries?.[0];
      const temp = first?.data?.instant?.details?.air_temperature;
      if (typeof temp !== 'number') throw new WeatherError('invalidResponse');
      const windKmh = Math.max(0, (first?.data?.instant?.details?.wind_speed ?? 0) * 3.6);
      const symbol = String(
        first?.data?.next_1_hours?.summary?.symbol_code ??
          first?.data?.next_6_hours?.summary?.symbol_code ??
          first?.data?.next_12_hours?.summary?.symbol_code ??
          'clearsky_day',
      ).toLowerCase();
      const isDay = !symbol.includes('_night');
      const snow = symbol.includes('snow') || symbol.includes('sleet');
      const rain = symbol.includes('rain') || symbol.includes('thunder');
      const cloudy = symbol.includes('cloudy') || symbol.includes('fog');
      return {
        cityID: city.id,
        provider,
        temperatureCelsius: temp,
        windSpeedKmh: windKmh,
        isDay,
        condition: classifyWeatherCondition({ snow, rain, cloudy, isDay, windKmh }),
        fetchedAtMs: nowMs,
      };
    }

    case 'wttrIn': {
      const current = (data as any)?.current_condition?.[0];
      if (!current) throw new WeatherError('invalidResponse');
      const temp = Number.parseFloat(String(current.temp_C ?? '').trim());
      const code = Number.parseInt(String(current.weatherCode ?? '').trim(), 10);
      if (!Number.isFinite(temp) || !Number.isInteger(code)) throw new WeatherError('invalidResponse');
      const wind = Math.max(0, Number.parseFloat(String(current.windspeedKmph ?? '0').trim()) || 0);
      const astronomy = (data as any)?.weather?.[0]?.astronomy?.[0];
      const obsMin = parseWttrClockMinutes(current.localObsDateTime);
      const riseMin = parseWttrClockMinutes(astronomy?.sunrise);
      const setMin = parseWttrClockMinutes(astronomy?.sunset);
      let isDay: boolean;
      if (obsMin !== null && riseMin !== null && setMin !== null) {
        isDay = obsMin >= riseMin && obsMin < setMin;
      } else {
        const utcSec = (nowMs / 1000) % 86400;
        const solarHours = ((utcSec / 3600 + city.lon / 15 + 24) % 24);
        isDay = solarHours >= 6 && solarHours < 18;
      }
      const snowCodes = new Set([179, 182, 185, 227, 230, 317, 320, 323, 326, 329, 332, 335, 338, 350, 362, 365, 368, 371, 374, 377, 392, 395]);
      const rainCodes = new Set([176, 200, 263, 266, 281, 284, 293, 296, 299, 302, 305, 308, 311, 314, 353, 356, 359, 386, 389]);
      const cloudyCodes = new Set([116, 119, 122, 143, 248, 260]);
      return {
        cityID: city.id,
        provider,
        temperatureCelsius: temp,
        windSpeedKmh: wind,
        isDay,
        condition: classifyWeatherCondition({
          snow: snowCodes.has(code),
          rain: rainCodes.has(code),
          cloudy: cloudyCodes.has(code),
          isDay,
          windKmh: wind,
        }),
        fetchedAtMs: nowMs,
      };
    }

    case 'openWeatherMap': {
      const item = (data as any)?.weather?.[0];
      const temp = (data as any)?.main?.temp;
      if (!item || typeof temp !== 'number' || typeof item.id !== 'number') {
        throw new WeatherError('invalidResponse');
      }
      const windKmh = Math.max(0, ((data as any)?.wind?.speed ?? 0) * 3.6);
      const icon: string | undefined = item.icon;
      let isDay = true;
      if (icon?.endsWith('n')) isDay = false;
      else if (icon?.endsWith('d')) isDay = true;
      else if (typeof (data as any)?.sys?.sunrise === 'number' && typeof (data as any)?.sys?.sunset === 'number') {
        const t = (data as any).dt ?? nowMs / 1000;
        isDay = t >= (data as any).sys.sunrise && t < (data as any).sys.sunset;
      }
      const id: number = item.id;
      const snow = id >= 600 && id <= 699;
      const rain = id >= 200 && id <= 599;
      const forceWind = id === 771 || id === 781;
      const cloudy = (id >= 700 && id <= 770) || (id >= 802 && id <= 804);
      return {
        cityID: city.id,
        provider,
        temperatureCelsius: temp,
        windSpeedKmh: windKmh,
        isDay,
        condition: classifyWeatherCondition({ snow, rain, cloudy, isDay, windKmh, forceWind }),
        fetchedAtMs: nowMs,
      };
    }

    case 'weatherAPI': {
      const cur = (data as any)?.current;
      if (!cur || typeof cur.temp_c !== 'number' || typeof cur.condition?.code !== 'number') {
        throw new WeatherError('invalidResponse');
      }
      const code: number = cur.condition.code;
      const wind = Math.max(0, cur.wind_kph ?? 0);
      const isDay = cur.is_day !== 0;
      const snowCodes = new Set([1066, 1069, 1072, 1114, 1117, 1204, 1207, 1210, 1213, 1216, 1219, 1222, 1225, 1237, 1249, 1252, 1255, 1258, 1261, 1264, 1279, 1282]);
      const rainCodes = new Set([1063, 1087, 1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1240, 1243, 1246, 1273, 1276]);
      const cloudyCodes = new Set([1003, 1006, 1009, 1030, 1135, 1147]);
      return {
        cityID: city.id,
        provider,
        temperatureCelsius: cur.temp_c,
        windSpeedKmh: wind,
        isDay,
        condition: classifyWeatherCondition({
          snow: snowCodes.has(code),
          rain: rainCodes.has(code),
          cloudy: cloudyCodes.has(code),
          isDay,
          windKmh: wind,
        }),
        fetchedAtMs: nowMs,
      };
    }
  }
}

export async function fetchWeather(
  provider: WeatherProviderId,
  city: WeatherCity,
  apiKey?: string | null,
  userAgent = 'DalCalendar/1.12.1',
): Promise<WeatherSnapshot> {
  const req = buildWeatherRequest(provider, city, apiKey, userAgent);
  let res: Response;
  try {
    res = await fetch(req.url, { headers: req.headers });
  } catch {
    throw new WeatherError('network');
  }
  if (res.status === 401 || res.status === 403) throw new WeatherError('unauthorized', res.status);
  if (res.status === 429) throw new WeatherError('rateLimited', res.status);
  if (!res.ok) throw new WeatherError('httpStatus', res.status);
  const json = await res.json();
  return parseWeatherResponse(provider, json, city);
}
