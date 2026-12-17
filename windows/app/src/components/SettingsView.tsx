import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  availableMenuBarDateFormats,
  CivilDay,
  COUNTDOWN_COLORS,
  filterWeatherCities,
  formatMenuBarDate,
  resolveTimeZone,
  STANDARD_TIMEZONES,
  WEATHER_CITIES,
  type CountdownColorId,
  type MenuBarDateFormat,
  type WidgetAppearanceMode,
  type WidgetCardContrast,
  type WidgetHolidayTone,
  type WidgetStylePreset,
} from '@dal/core';
import type { DalAppState } from '../shared/dalTypes';
import { resolveWidgetTheme, selectControlStyle } from '../shared/widgetTheme';

type SettingsTab = 'general' | 'calendars' | 'weather' | 'widgets' | 'data' | 'about';

export const SettingsView: React.FC<{
  state: DalAppState;
  initialTab?: string;
}> = ({ state, initialTab }) => {
  const { options, systemDark, snapshot, appVersion, hasWeatherApiKeys } = state;
  const fa = snapshot.fa;
  const [tab, setTab] = useState<SettingsTab>(
    initialTab === 'widgets' ? 'widgets' : 'general',
  );
  const [cityQuery, setCityQuery] = useState('');
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [autoLaunch, setAutoLaunch] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [dataMsg, setDataMsg] = useState<string | null>(null);

  useEffect(() => {
    void window.dal.getAutoLaunch().then(setAutoLaunch);
  }, []);

  const theme = resolveWidgetTheme(
    { ...options.widgetStyle, preset: 'system' },
    systemDark,
    options.countdownColor,
  );

  const patchOptions = (patch: Record<string, unknown>) => {
    void window.dal.updateOptions(patch);
  };

  const patchWidgetStyle = (patch: Record<string, unknown>) => {
    void window.dal.updateOptions({
      widgetStyle: {
        ...options.widgetStyle,
        ...patch,
      },
    });
  };

  const filteredCities = filterWeatherCities(WEATHER_CITIES, cityQuery).slice(0, 40);

  const tabs: Array<{ id: SettingsTab; fa: string; en: string }> = [
    { id: 'general', fa: 'عمومی', en: 'General' },
    { id: 'calendars', fa: 'تقویم‌ها', en: 'Calendars' },
    { id: 'weather', fa: 'آب‌وهوا', en: 'Weather' },
    { id: 'widgets', fa: 'ویجت‌ها', en: 'Widgets' },
    { id: 'data', fa: 'پشتیبان و خروجی', en: 'Data' },
    { id: 'about', fa: 'به‌روزرسانی', en: 'Updates' },
  ];

  return (
    <div
      dir={fa ? 'rtl' : 'ltr'}
      style={{
        width: '100%',
        height: '100%',
        borderRadius: 16,
        background: theme.background,
        border: `1px solid ${theme.border}`,
        color: theme.textPrimary,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        className="drag-region"
        style={{
          padding: '10px 14px',
          borderBottom: `1px solid ${theme.divider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span style={{ fontSize: 13.5, fontWeight: 700 }}>{fa ? 'تنظیمات دال' : 'DalCalendar Settings'}</span>
        <button
          onClick={() => void window.dal.closeSelf()}
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            border: 'none',
            background: theme.pillFill,
            color: theme.textPrimary,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <X size={13} />
        </button>
      </div>

      <div style={{ display: 'flex', gap: 6, padding: '8px 14px', borderBottom: `1px solid ${theme.divider}`, overflowX: 'auto' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: '6px 12px',
              borderRadius: 9,
              border: 'none',
              background: tab === t.id ? theme.accentBar : theme.pillFill,
              color: tab === t.id ? '#fff' : theme.textPrimary,
              fontSize: 11.5,
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {fa ? t.fa : t.en}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tab === 'general' && (
          <>
            <Row label={fa ? 'زبان برنامه' : 'Language'} theme={theme}>
              <select
                value={options.language}
                onChange={(e) => patchOptions({ language: e.target.value })}
                style={selectStyle(theme)}
              >
                <option value="system">{fa ? 'مطابق سیستم' : 'Follow Windows'}</option>
                <option value="fa">فارسی (RTL)</option>
                <option value="en">English (LTR)</option>
              </select>
            </Row>
            <Row label={fa ? 'فرمت تاریخ سینی سیستم' : 'Tray Tooltip Format'} theme={theme}>
              <select
                value={options.menuBarDateFormat}
                onChange={(e) => patchOptions({ menuBarDateFormat: e.target.value as MenuBarDateFormat })}
                style={selectStyle(theme)}
              >
                {(() => {
                  const primary = options.persianPrimary ? 'persian' : 'gregorian';
                  const today = CivilDay.fromDate(new Date(), resolveTimeZone(options.timeZoneID));
                  const formats = availableMenuBarDateFormats(primary);
                  const list = formats.includes(options.menuBarDateFormat)
                    ? formats
                    : [options.menuBarDateFormat, ...formats];
                  return list.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {formatMenuBarDate(today, primary, fmt, fa)}
                    </option>
                  ));
                })()}
              </select>
            </Row>
            <Row label={fa ? 'نمایش ساعت در کنار تاریخ سینی سیستم' : 'Show time in tray tooltip'} theme={theme}>
              <input
                type="checkbox"
                checked={options.menuBarShowTime}
                onChange={(e) => patchOptions({ menuBarShowTime: e.target.checked })}
              />
            </Row>
            {options.menuBarShowTime && (
              <>
                <Row label={fa ? 'ساعت ۲۴ ساعته' : 'Use 24-hour time'} theme={theme}>
                  <input
                    type="checkbox"
                    checked={options.menuBarUse24HourTime}
                    onChange={(e) => patchOptions({ menuBarUse24HourTime: e.target.checked })}
                  />
                </Row>
                {!options.menuBarUse24HourTime && (
                  <Row label={fa ? 'نمایش ق.ظ / ب.ظ' : 'Show AM / PM'} theme={theme}>
                    <input
                      type="checkbox"
                      checked={options.menuBarShowAMPM}
                      onChange={(e) => patchOptions({ menuBarShowAMPM: e.target.checked })}
                    />
                  </Row>
                )}
              </>
            )}
            <Row label={fa ? 'باز ماندن پنجره هنگام کلیک بیرون' : 'Keep popup open when clicking outside'} theme={theme}>
              <input
                type="checkbox"
                checked={options.keepPopupOpen}
                onChange={(e) => patchOptions({ keepPopupOpen: e.target.checked })}
              />
            </Row>
            <Row label={fa ? 'اجرا هنگام ورود به ویندوز' : 'Launch DalCalendar at Windows startup'} theme={theme}>
              <input
                type="checkbox"
                checked={autoLaunch}
                onChange={(e) => void window.dal.setAutoLaunch(e.target.checked).then(setAutoLaunch)}
              />
            </Row>
          </>
        )}

        {tab === 'calendars' && (
          <>
            <Row label={fa ? 'تقویم اصلی' : 'Primary calendar'} theme={theme}>
              <select
                value={options.persianPrimary ? 'persian' : 'gregorian'}
                onChange={(e) => patchOptions({ persianPrimary: e.target.value === 'persian' })}
                style={selectStyle(theme)}
              >
                <option value="persian">{fa ? 'شمسی (خورشیدی)' : 'Persian (Solar Hijri)'}</option>
                <option value="gregorian">{fa ? 'میلادی' : 'Gregorian'}</option>
              </select>
            </Row>
            <Row label={fa ? 'نمایش تاریخ دوم' : 'Show secondary calendar date'} theme={theme}>
              <input type="checkbox" checked={options.secondary} onChange={(e) => patchOptions({ secondary: e.target.checked })} />
            </Row>
            <Row label={fa ? 'منطقه زمانی' : 'Time zone'} theme={theme}>
              <select
                value={options.timeZoneID}
                onChange={(e) => patchOptions({ timeZoneID: e.target.value })}
                style={selectStyle(theme)}
              >
                <option value="system">{fa ? 'مطابق ویندوز' : 'Follow Windows'}</option>
                {STANDARD_TIMEZONES.map((z) => (
                  <option key={z.id} value={z.id}>
                    {fa ? z.fa : z.en}
                  </option>
                ))}
              </select>
            </Row>
            <Row label={fa ? 'رنگ شمارش معکوس' : 'Countdown color'} theme={theme}>
              <select
                value={options.countdownColor}
                onChange={(e) => patchOptions({ countdownColor: e.target.value as CountdownColorId })}
                style={selectStyle(theme)}
              >
                {COUNTDOWN_COLORS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {fa ? c.fa : c.en}
                  </option>
                ))}
              </select>
            </Row>
            <Row label={fa ? 'جدول ماه تیره در پنجره' : 'Dark month grid in popup'} theme={theme}>
              <input type="checkbox" checked={options.darkMonthGrid} onChange={(e) => patchOptions({ darkMonthGrid: e.target.checked })} />
            </Row>
            <Row label={fa ? 'خط زدن روزهای گذشته' : 'Cross out past days'} theme={theme}>
              <input type="checkbox" checked={options.crossOutPastDays} onChange={(e) => patchOptions({ crossOutPastDays: e.target.checked })} />
            </Row>
            <Row label={fa ? 'نمایش نام مناسبت‌ها' : 'Show occasion names'} theme={theme}>
              <input type="checkbox" checked={options.names} onChange={(e) => patchOptions({ names: e.target.checked })} />
            </Row>
            <Row label={fa ? 'مناسبت‌های ملی و فرهنگی' : 'National & cultural'} theme={theme}>
              <input type="checkbox" checked={options.cultural} onChange={(e) => patchOptions({ cultural: e.target.checked })} />
            </Row>
            <Row label={fa ? 'مناسبت‌های مذهبی' : 'Religious'} theme={theme}>
              <input type="checkbox" checked={options.religious} onChange={(e) => patchOptions({ religious: e.target.checked })} />
            </Row>
            <Row label={fa ? 'تعطیلات آمریکا (US)' : 'United States holidays'} theme={theme}>
              <input type="checkbox" checked={options.us} onChange={(e) => patchOptions({ us: e.target.checked })} />
            </Row>
            <Row label={fa ? 'تعطیلات کانادا (CA)' : 'Canada holidays'} theme={theme}>
              <input type="checkbox" checked={options.ca} onChange={(e) => patchOptions({ ca: e.target.checked })} />
            </Row>
          </>
        )}

        {tab === 'weather' && (
          <>
            <Row label={fa ? 'فعال‌سازی آب‌وهوا' : 'Enable weather'} theme={theme}>
              <input
                type="checkbox"
                checked={options.weatherEnabled}
                onChange={(e) => patchOptions({ weatherEnabled: e.target.checked })}
              />
            </Row>
            <Row label={fa ? 'واحد دما' : 'Temperature unit'} theme={theme}>
              <select
                value={options.weatherUnit}
                onChange={(e) => patchOptions({ weatherUnit: e.target.value })}
                style={selectStyle(theme)}
              >
                <option value="celsius">°C</option>
                <option value="fahrenheit">°F</option>
              </select>
            </Row>
            <Row label={fa ? 'سرویس آب‌وهوا' : 'Weather provider'} theme={theme}>
              <select
                value={options.weatherProvider}
                onChange={(e) => patchOptions({ weatherProvider: e.target.value })}
                style={selectStyle(theme)}
              >
                <option value="openMeteo">Open-Meteo (Free)</option>
                <option value="metNorway">MET Norway (Yr.no)</option>
                <option value="wttrIn">wttr.in</option>
                <option value="openWeatherMap">OpenWeatherMap (API key)</option>
                <option value="weatherAPI">WeatherAPI.com (API key)</option>
              </select>
            </Row>
            {(options.weatherProvider === 'openWeatherMap' || options.weatherProvider === 'weatherAPI') && (
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder={
                    (options.weatherProvider === 'openWeatherMap' ? hasWeatherApiKeys.openWeatherMap : hasWeatherApiKeys.weatherAPI)
                      ? fa
                        ? 'کلید API ذخیره شده (برای تغییر وارد کنید)'
                        : 'API key saved (enter to replace)'
                      : fa
                        ? 'کلید API را وارد کنید'
                        : 'Enter API key'
                  }
                  style={{ ...selectStyle(theme), flex: 1 }}
                />
                <button
                  onClick={() => {
                    void window.dal.saveWeatherApiKey(options.weatherProvider, apiKeyDraft);
                    setApiKeyDraft('');
                  }}
                  style={btnPrimary(theme)}
                >
                  {fa ? 'ذخیره کلید' : 'Save Key'}
                </button>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder={fa ? 'جستجوی ۲۳۳ شهر (مثلا تهران یا London)...' : 'Search 233 cities (e.g. Tehran, London)...'}
                style={{ ...selectStyle(theme), flex: 1 }}
              />
              <button onClick={() => void window.dal.refreshWeather()} style={btnPrimary(theme)}>
                <RefreshCw size={12} />
              </button>
            </div>
            <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {filteredCities.map((c) => {
                const active = c.id === options.weatherCityId;
                return (
                  <button
                    key={c.id}
                    onClick={() => patchOptions({ weatherCityId: c.id })}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: `1px solid ${active ? theme.accentBar : theme.cardStroke}`,
                      background: active ? theme.accentBar : theme.cardFill,
                      color: active ? '#fff' : theme.textPrimary,
                      fontSize: 11.5,
                      cursor: 'pointer',
                    }}
                  >
                    <span>{fa ? `${c.fa}، ${c.countryFa}` : `${c.en}, ${c.countryEn}`}</span>
                    <span style={{ opacity: 0.75 }}>{c.tz ?? ''}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {tab === 'widgets' && (
          <>
            <Row label={fa ? 'طرح زمینه ویجت‌ها' : 'Surface preset'} theme={theme}>
              <select
                value={options.widgetStyle.preset}
                onChange={(e) => patchWidgetStyle({ preset: e.target.value as WidgetStylePreset })}
                style={selectStyle(theme)}
              >
                <option value="system">{fa ? 'شیشه‌ای سیستم' : 'System Glass'}</option>
                <option value="midnight">{fa ? 'سرمه‌ای شب' : 'Midnight Ink'}</option>
                <option value="obsidian">{fa ? 'مشکی خالص' : 'Obsidian'}</option>
                <option value="tinted">{fa ? 'هم‌رنگ اصلی' : 'Accent Tint'}</option>
                <option value="warmPaper">{fa ? 'کاغذی گرم' : 'Warm Sand'}</option>
                <option value="aurora">{fa ? 'شفق رنگی' : 'Aurora'}</option>
              </select>
            </Row>
            <Row label={fa ? 'حالت روشن / تیره' : 'Appearance'} theme={theme}>
              <select
                value={options.widgetStyle.appearance}
                onChange={(e) => patchWidgetStyle({ appearance: e.target.value as WidgetAppearanceMode })}
                style={selectStyle(theme)}
              >
                <option value="system">{fa ? 'مطابق سیستم' : 'Follow Windows'}</option>
                <option value="light">{fa ? 'روشن' : 'Light'}</option>
                <option value="dark">{fa ? 'تیره' : 'Dark'}</option>
              </select>
            </Row>
            <Row label={fa ? 'کنتراست کارت‌های داخلی' : 'Inner card contrast'} theme={theme}>
              <select
                value={options.widgetStyle.cardContrast}
                onChange={(e) => patchWidgetStyle({ cardContrast: e.target.value as WidgetCardContrast })}
                style={selectStyle(theme)}
              >
                <option value="subtle">{fa ? 'ملایم' : 'Subtle'}</option>
                <option value="balanced">{fa ? 'متعادل' : 'Balanced'}</option>
                <option value="elevated">{fa ? 'کنتراست بالا' : 'High Contrast'}</option>
              </select>
            </Row>
            <Row label={fa ? 'رنگ تعطیلات' : 'Holiday & weekend color'} theme={theme}>
              <select
                value={options.widgetStyle.holidayTone}
                onChange={(e) => patchWidgetStyle({ holidayTone: e.target.value as WidgetHolidayTone })}
                style={selectStyle(theme)}
              >
                <option value="red">{fa ? 'قرمز کلاسیک' : 'Classic Red'}</option>
                <option value="coral">{fa ? 'مرجانی ملایم' : 'Soft Coral'}</option>
                <option value="amber">{fa ? 'طلایی گرم' : 'Warm Gold'}</option>
                <option value="accent">{fa ? 'هم‌رنگ اصلی' : 'Match Accent'}</option>
              </select>
            </Row>
            <Row label={fa ? 'رنگ تاکیدی سفارشی ویجت' : 'Use custom widget accent'} theme={theme}>
              <input
                type="checkbox"
                checked={options.widgetStyle.useCustomAccent}
                onChange={(e) => patchWidgetStyle({ useCustomAccent: e.target.checked })}
              />
            </Row>
            {options.widgetStyle.useCustomAccent && (
              <Row label={fa ? 'انتخاب رنگ ویجت' : 'Custom widget accent'} theme={theme}>
                <select
                  value={options.widgetStyle.customAccentColor}
                  onChange={(e) => patchWidgetStyle({ customAccentColor: e.target.value as CountdownColorId })}
                  style={selectStyle(theme)}
                >
                  {COUNTDOWN_COLORS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {fa ? c.fa : c.en}
                    </option>
                  ))}
                </select>
              </Row>
            )}
            <Row label={fa ? 'نشانگرهای رویداد و کار' : 'Show event & task dots'} theme={theme}>
              <input
                type="checkbox"
                checked={options.widgetStyle.showDots}
                onChange={(e) => patchWidgetStyle({ showDots: e.target.checked })}
              />
            </Row>
            <Row label={fa ? 'تاریخ تقویم دوم روی ویجت' : 'Show secondary dates'} theme={theme}>
              <input
                type="checkbox"
                checked={options.widgetStyle.showSecondaryDates}
                onChange={(e) => patchWidgetStyle({ showSecondaryDates: e.target.checked })}
              />
            </Row>
            <Row label={fa ? 'نمایش آب‌وهوا روی ویجت' : 'Show weather on widgets'} theme={theme}>
              <input
                type="checkbox"
                checked={options.widgetStyle.showWeather}
                onChange={(e) => patchWidgetStyle({ showWeather: e.target.checked })}
              />
            </Row>
            <Row label={fa ? 'نمایش کارهای انجام‌شده' : 'Show completed tasks'} theme={theme}>
              <input
                type="checkbox"
                checked={options.widgetStyle.showCompletedTasks}
                onChange={(e) => patchWidgetStyle({ showCompletedTasks: e.target.checked })}
              />
            </Row>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button onClick={() => void window.dal.openWindow('gallery')} style={btnPrimary(theme)}>
                {fa ? 'باز کردن گالری ۳۱ ویجت' : 'Open 31-Widget Gallery'}
              </button>
              <button
                onClick={() => void window.dal.resetWidgetStyle()}
                style={{
                  padding: '7px 14px',
                  borderRadius: 9,
                  border: `1px solid ${theme.cardStroke}`,
                  background: theme.cardFill,
                  color: theme.textPrimary,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {fa ? 'بازنشانی ظاهر' : 'Reset Widget Style'}
              </button>
            </div>
          </>
        )}

        {tab === 'data' && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                onClick={() => void window.dal.exportBackup().then((ok) => ok && setDataMsg(fa ? 'پشتیبان ذخیره شد.' : 'Backup saved.'))}
                style={btnPrimary(theme)}
              >
                {fa ? 'پشتیبان‌گیری (JSON)' : 'Back Up (JSON)'}
              </button>
              <button
                onClick={() =>
                  void window.dal.importBackup().then((r) => setDataMsg(r.ok ? (fa ? 'بازیابی انجام شد.' : 'Restored.') : r.error ?? null))
                }
                style={btnPrimary(theme)}
              >
                {fa ? 'بازیابی از فایل...' : 'Restore Backup...'}
              </button>
              <button
                onClick={() => void window.dal.exportTasksCsv().then((ok) => ok && setDataMsg(fa ? 'فایل Tasks.csv ذخیره شد.' : 'Tasks.csv exported.'))}
                style={btnPrimary(theme)}
              >
                {fa ? 'خروجی کارها (CSV)' : 'Export Tasks (CSV)'}
              </button>
              <button
                onClick={() => void window.dal.exportEventsIcs().then((ok) => ok && setDataMsg(fa ? 'فایل Events.ics ذخیره شد.' : 'Events.ics exported.'))}
                style={btnPrimary(theme)}
              >
                {fa ? 'خروجی رویدادها (ICS)' : 'Export Events (ICS)'}
              </button>
            </div>
            {dataMsg && <div style={{ fontSize: 12, color: theme.accent }}>{dataMsg}</div>}
          </>
        )}

        {tab === 'about' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>DalCalendar for Windows · v{appVersion}</div>
            <div style={{ fontSize: 12, color: theme.textSecondary }}>
              {fa
                ? 'پورت ویندوز تقویم دال با پشتیبانی کامل از تقویم شمسی، میلادی، هجری قمری، ۳۱ ویجت دسکتاپ و سینی سیستم.'
                : 'Windows Desktop Widget & System Tray port of DalCalendar with 31 interactive desktop widgets, Solar Hijri/Gregorian/Islamic calendars, and weather.'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button
                onClick={() =>
                  void window.dal.checkForUpdates().then((r) =>
                    setUpdateMsg(
                      r.status === 'available'
                        ? fa
                          ? `نسخه جدید ${r.latestVersion} در دسترس است.`
                          : `Update ${r.latestVersion} available!`
                        : r.status === 'current'
                          ? fa
                            ? 'شما از آخرین نسخه استفاده می‌کنید.'
                            : 'You are up to date.'
                          : fa
                            ? 'خطا در بررسی نسخه.'
                            : 'Update check failed.',
                    ),
                  )
                }
                style={btnPrimary(theme)}
              >
                {fa ? 'بررسی به‌روزرسانی' : 'Check for Updates'}
              </button>
              {updateMsg && <span style={{ fontSize: 12, color: theme.accent }}>{updateMsg}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Row: React.FC<{
  label: string;
  theme: { cardFill: string; cardStroke: string };
  children: React.ReactNode;
}> = ({ label, theme, children }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      padding: '8px 12px',
      borderRadius: 10,
      background: theme.cardFill,
      border: `1px solid ${theme.cardStroke}`,
    }}
  >
    <span style={{ fontSize: 12 }}>{label}</span>
    {children}
  </div>
);

function selectStyle(theme: Parameters<typeof selectControlStyle>[0]): React.CSSProperties {
  return selectControlStyle(theme);
}

function btnPrimary(theme: { accentBar: string }): React.CSSProperties {
  return {
    padding: '7px 14px',
    borderRadius: 9,
    border: 'none',
    background: theme.accentBar,
    color: '#fff',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
  };
}
