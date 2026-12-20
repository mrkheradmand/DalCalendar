# DalCalendar release notes

---

## 1.16.4 (build 96) — 2026-12-20

### Added

- No additions.

### Modified

- Disabled keyboard focus rings across the calendar popup and cleared initial button focus on open, preventing a system-colored border from appearing around the top date when macOS Keyboard Navigation or Full Keyboard Access is enabled.
- Kept the weather badge visible in the calendar popup header when an app update is available, placing the update icon directly to the right of the weather badge.

### Removed

- No removals.

---

## 1.16.3 (build 95) — 2026-12-14

### Added

- No additions.

### Modified

- In **Settings → Calendars → Menu Bar → Date Format**, the Persian-primary list now places numeric month/day (`۰۸/۲۹`) third and hyphenated year-month-day (`۱۴۰۵-۰۸-۲۹`) fifth.

### Removed

- No removals.

---

## 1.16.2 (build 94) — 2026-12-13

### Added

- No additions.

### Modified

- Corrected the right-to-left layout of Persian removal and repeat-scope confirmations. Mixed-script event titles and calendar or reminder list names keep their reading order.

### Removed

- No removals.

---

## 1.16.1 (build 93) — 2026-12-13

### Added

- No additions.

### Modified

- Refined the Search window with the same frosted background as the calendar popup, four equal-width circular checkbox filters, and a close button to the right of the search field. Results keep their compact row style and show a right-pointing chevron on the right edge.

### Removed

- No removals.

---

## 1.16.0 (build 92) — 2026-12-13

### Added

- Added live calendar search with Event, Task, Observances, and All filters. Results include local items, completed tasks, enabled Apple Calendar and Reminders sources, and visible observances in Persian and English.

### Modified

- A search result selects its date in the popup and loads that day's agenda. Search and the popup stay open together until Search is closed or Escape is pressed.

### Removed

- Removed the calendar header menu. Its commands are available by right-clicking or Control-clicking the menu-bar date.

---

## 1.15.3 (build 91) — 2026-12-12

### Added

- No additions.

### Modified

- Fixed the full-date menu bar format (`MenuBarDateFormat.fullDate`) to display in English (e.g. `Friday 29 Aban 1405`) when the app language is English, while keeping `جمعه ۲۹ آبان ۱۴۰۵` in Persian.
- Fixed bidirectional (BiDi) text reordering in the menu bar when displaying both calendars with the clock enabled (e.g. `۲۱ آذر · ۱۲ Dec   ۷:۳۱`).

### Removed

- No removals.

---

## 1.15.2 (build 90) — 2026-12-12

### Added

- Expanded the standard time zone list from 27 to **37** time zones (adding Phoenix, Mexico City, Bogotá/Lima, Cairo, Johannesburg, Riyadh, Nairobi, Dhaka, Adelaide, and Brisbane).

### Modified

- No modifications.

### Removed

- No removals.

---

## 1.15.1 (build 89) — 2026-12-12

### Added

- Added **Use 24-hour time** toggle under **Show AM/PM in menu bar** so turning both off displays 12-hour time without AM/PM (e.g. `5:30`).

### Modified

- Menu bar date and time text now follows the app language (English when set to EN, Persian digits and names otherwise), with extra spacing between the date and time.
- Hidden the 4 US/UK/Canada-specific date formats (`MM/dd/yyyy`, `EEE, MMM d`, `dd/MM/yyyy`, `MMM d, yyyy`) when the primary calendar is Persian.
- Menu bar **Date format** picker now uses `2026/11/20` as the sample date so `MM/dd/yyyy` (`11/20/2026`) and `dd/MM/yyyy` (`20/11/2026`) are clearly distinguishable.
- Gregorian month grids in both the menu bar popup and desktop widgets now start on **Monday** on the left (`M T W T F S S`, left-to-right).
- Widget month grids now color primary and secondary day numbers independently by calendar: in Gregorian mode, primary numbers are red only for regional/Gregorian holidays, while secondary Persian numbers are red for Persian Fridays and Iranian holidays (and vice versa in Persian mode).

### Removed

- No removals.

---

## 1.15.0 (build 88) — 2026-12-12

### Added

- Menu bar settings now include **Show time in menu bar** (displayed to the right of the date) and **Show AM/PM in menu bar** (switches between 12-hour with AM/PM and 24-hour time).
- Added UK, Canada/ISO, and USA menu bar date formats (`MM/dd/yyyy`, `MM/dd`, `EEE, MMM d`, `dd/MM/yyyy`, `yyyy-MM-dd`, and `MMM d, yyyy`).

### Modified

- Gregorian widget weekday headers no longer highlight Sunday or Saturday in holiday red.

### Removed

- No removals.

---

## 1.14.1 (build 87) — 2026-12-12

### Added

- No additions.

### Modified

- macOS releases now build and publish independently of Windows and continue to provide Sparkle updates.

### Removed

- No removals.

---

## 1.14.0 (build 86) — 2026-12-11

### Added

- DalCalendar for Windows is available as a standalone x64 executable with a system-tray calendar, desktop widgets, and local tasks and events.

### Modified

- GitHub Releases include the Windows EXE and its SHA-256 checksum alongside the macOS downloads. Both builds must pass verification before publication.

### Removed

- No removals.

---

## 1.13.0 (build 85) — 2026-12-11

### Added

- **Cross out past days** in **Settings → General → Calendar popup**. The menu bar month grid uses the Full Month (Crossed Days) widget’s curved stroke on past dates in the displayed month and hides today’s yellow circle while the setting is on.

### Modified

- Included the popup setting in local settings backups.

### Removed

- No removals.

---

## 1.12.2 (build 84) — 2026-12-10

### Added

- Added Iranian Ethnic Clothing Day (6 Farvardin) and International Civil Aviation Day (December 7) to the observance calendar.

### Modified

- No modifications.

### Removed

- No removals.

---

## 1.12.1 (build 83) — 2026-12-10

### Added

- No additions.

### Modified

- Grouped the macOS widget gallery by size in this order: Small, Medium, Large, and Extra Large.
- Removed the numeric prefix from the **Full Month (Crossed Days)** gallery title.

### Removed

- No removals.

---

## 1.12.0 (build 82) — 2026-12-10

### Added

- **Widget #31: `31. Full Month (Crossed Days)` (`LargeWidgets.swift`, `WidgetComponents.swift`, `DalCalendarWidgetBundle.swift`)**:
  - Added a new `.systemLarge` widget matching `8. Full Dual-Calendar Month` with curved, hand-drawn style diagonal strikethroughs (`PassedDayStrikeShape`) in the progress-bar slate-blue color (`theme.accentBar`) over passed days of the current month.
  - Added a background-free `+` button on the top-left side of the header in the same `theme.accentBar` color (with `4pt` horizontal hit-area padding on each side) deep-linking to `dalcalendar://new?kind=event` to add a new event.

### Modified

- No modifications.

### Removed

- No removals.

---

## 1.11.2 (build 81) — 2026-12-10

### Added

- No additions.

### Modified

- **Persian Update Download Size BiDi Ordering (`SparkleUserDriver.swift`, `AgendaChecks.swift`)**:
  - Wrapped Persian-localized byte counts (`UpdateReleaseNotesParser.formatBytes`) in Unicode Left-to-Right Isolate (`U+2066`…`U+2069`) characters so `"۹۷ KB از ۲۱۲ KB"` renders in proper right-to-left reading order (`۹۷ KB` on the right, `۲۱۲ KB` on the left) instead of reversing visually.

### Removed

- No removals.

---

## 1.11.1 (build 80) — 2026-12-10

### Added

- **Readable Custom Repeat Summary Note (`AppleCalendarSync.swift`, `Controls.swift`)**:
  - Added bilingual (`customRecurrenceEn` / `customRecurrenceFa`) descriptions of complex EventKit recurrence rules (intervals, weekdays/ordinals, month days, months, and occurrence counts) inside the event/task editor note below the Repeat bar.

### Modified

- **False-Positive Custom Repeat Detection for Standard Google/Apple Events (`AppleCalendarSync.swift`, `AppleSyncChecks.swift`)**:
  - Updated `LiveEventKitBackend.hasCustomRecurrence(_:startDate:)` so redundant single-date `BYMONTHDAY`, `BYDAY`, and `BYMONTH` fields written by Google Calendar / CalDAV for standard `Monthly`, `Weekly`, and `Yearly` repeats are recognized as standard repeats instead of flagging a custom pattern.

### Removed

- No removals.

---

## 1.11.0 (build 79) — 2026-12-10

### Added

- **Editable Repeat Rules for Synced Apple & Google Calendar Events and Reminders (`Controls.swift`, `AppleCalendarSync.swift`, `Agenda.swift`, `Recurrence.swift`, `AppleSyncChecks.swift`)**:
  - Unlocked **Repeat** (`Daily`, `Weekly`, `Monthly`, `Yearly`, `Never`), **End repeat**, and **End date** controls when editing existing writable macOS Calendar (iCloud, Google, Exchange, etc.) events and macOS Reminders.
  - Preserves custom EventKit recurrence patterns (such as multi-week intervals or specific weekdays) whenever only title or date/time is edited, and displays a subtle notice when a synced item has a custom pattern.
  - Applies repeat-rule changes on recurring Calendar events automatically with `.futureEvents` scope and keeps the Solar Hijri **Missing date** option hidden for synced EventKit items.

### Modified

- No modifications.

### Removed

- No removals.

---

## 1.10.5 (build 78) — 2026-12-10

### Added

- No additions.

### Modified

- **Live Clock Widgets (`#13`, `#15`, `#19`) Minute-Accurate Updates (`WidgetTimeline.swift`, `DalCalendarWidgetBundle.swift`, `WidgetRenderChecks.swift`)**:
  - Updated **Widget #13 (`13. Weather & Dual-Time Tile`)**, **Widget #15 (`15. World Clocks & Dual Date`)**, and **Widget #19 (`19. Daily Time-Blocking`)** from 15-minute timeline steps to 1-minute timeline ticks (`maxPeriodicEntries: 60`), preventing city and local digital clocks (e.g., Toronto `08:55` stuck on `08:45`) from lagging up to 15 minutes behind real time.

### Removed

- No removals.

---

## 1.10.4 (build 77) — 2026-12-10

### Added

- No additions.

### Modified

- **Menu Bar Agenda Indicator Picker Spacing (`MenuBarAgendaIndicator.swift`, `Controls.swift`)**:
  - Added uniform icon slot and horizontal title spacing (`pickerImage`) in **Settings → Calendars → Today’s agenda indicator** so indicator icons (including `Blue and amber dots`) have breathing room next to their labels in both English (LTR) and Persian (RTL).
- **Widget #1 (`TodayGlassTileView`) English Event & Task Labels (`SmallWidgets.swift`)**:
  - Replaced the abbreviated `"ev"` label and unpluralized `"task"` label with full, properly pluralized English words (`event`/`events` and `task`/`tasks`).
- **Widgets #16 (`16. Seasons & Milestones`) & #26 (`26. Seasons Wheel`) Gregorian Primary Calendar Support (`WidgetComponents.swift`, `MediumWidgets.swift`, `SmallWidgetsExtra.swift`, `DalCalendarWidgetBundle.swift`, `WidgetRenderChecks.swift`)**:
  - Updated season progress, season day/length counts, year number, and year-elapsed percentage (`% Year` / `٪ سال`) to follow the active primary calendar (**Gregorian** or **Solar Hijri**) and removed unintended numeric grouping commas (e.g., `1,405` → `1405` / `2026`).
  - Added Gregorian seasonal and calendar milestones (`New Year`, `Spring Equinox`, `Summer Solstice`, `Autumn Equinox`, `Winter Solstice`, `Christmas Day`, plus enabled US/CA regional holidays) with primary-date-first ordering (`Dec 21 · ۳۰ آذر`, or `Dec 21` when secondary dates are hidden) when **Primary calendar** is set to **Gregorian**.

### Removed

- No removals.

---

## 1.10.3 (build 76) — 2026-12-10

### Added

- **Settings → About Project Repository & Feedback Email (`Controls.swift`, `SystemServices.swift`)**:
  - Added a clickable GitHub repository link directly below the app version in **Settings → About**.
  - Added a localized **Suggestions & Feedback** (`پیشنهادات و بازخورد`) section below **Credits** with a clickable email link.

### Modified

- No modifications.

### Removed

- No removals.

---

## 1.10.2 (build 75) — 2026-12-09

### Added

- No additions.

### Modified

- **Release Pipeline Test (`Info.plist`, `WidgetSources/Info.plist`, `CHANGELOG.md`)**:
  - Test release bump to `1.10.2 (build 75)` to verify GitHub Releases, Sparkle appcast delta generation, and macOS widget descriptor updates.

### Removed

- No removals.

---

## 1.10.1 (build 74) — 2026-12-09

### Added

- No additions.

### Modified

- **Widget #23 (`HolidayCountdownSmallView`) Multi-Line Occasion Title (`SmallWidgetsExtra.swift`)**:
  - Allowed longer holiday and occasion titles to wrap cleanly across up to 2 centered lines (`13 pt`, `minimumScaleFactor(0.78)`) instead of truncating after a single line.

### Removed

- No removals.

---

## 1.10.0 (build 73) — 2026-12-09

### Added

- **10 New Small Desktop & Notification Center Widgets (#21–#30) (`SmallWidgetsExtra.swift`, `DalCalendarWidgetBundle.swift`, `WidgetIntents.swift`, `WidgetTimeline.swift`, `WidgetComponents.swift`, `CalendarModel.swift`, `WidgetRenderChecks.swift`)**:
  - **21. Mini Month Grid (`MiniMonthGridSmallView`)**: Compact 7-column month grid highlighting today with a circular accent badge and Friday/holiday colors, adapting automatically between 5-row and 6-row months.
  - **22. Next Event (`NextEventSpotlightSmallView`)**: Spotlight card on your next upcoming (or active) event with a live relative countdown badge and remaining event count.
  - **23. Holiday Countdown (`HolidayCountdownSmallView`)**: Hero countdown to the next upcoming Iranian or regional holiday with category pill and dual dates.
  - **24. Analog Clock (`AnalogClockSmallView`)**: Minimalist minute-ticking analog dial paired with digital time and UTC offset, configurable across all 233 bilingual cities via **Right-click → Edit Widget** (`AnalogClockWidgetConfigurationIntent`).
  - **25. Quick Launchpad (`QuickLaunchpadSmallView`)**: 2×2 deep-link action tiles for **New Event**, **New Task**, **Today**, and **Convert Date**.
  - **26. Seasons Wheel (`SeasonsWheelSmallView`)**: 4-quarter Solar Hijri seasonal progress ring showing elapsed days in the current season and days remaining until the next season.
  - **27. Tri-Calendar (`TriCalendarSmallView`)**: Today’s date stacked across **Solar Hijri**, **Gregorian**, and **Islamic Hijri** (using the official University of Tehran `IranianHijri` table).
  - **28. Overdue Radar (`OverdueRadarSmallView`)**: Compact interactive overdue task list with delay age (`روز تأخیر`) and direct checkbox completion.
  - **29. Year Matrix (`YearMatrixSmallView`)**: 12-month Solar Hijri/Gregorian progress grid with year percentage, ordinal day, and Nowruz/New Year countdown.
  - **30. Weather & Day (`WeatherDaySmallView`)**: Bold weather temperature and condition icon paired with city name and a dual-date footer card.
  - Grouped widgets `#21–#30` into a third nested `WidgetBundle` (`DalCalendarSmallCollectionWidgetBundle`) and added full FA/EN render coverage in `WidgetRenderChecks`.

### Modified

- **Widget #15 (`WorldClocksDualBarView`) Horizontal Margins (`MediumWidgets.swift`)**:
  - Added `3 pt` horizontal margin to the left and right sides (`11 → 14 pt`) so the header, three world-clock cards, and footer sit comfortably inside the rounded Medium widget border.

### Removed

- No removals.

---

## 1.9.3 (build 72) — 2026-12-09

### Added

- **README Widgets Documentation (`README.md`, `developer_docs/technical_readme.md`)**:
  - Added dedicated **Desktop & Notification Center widgets** sections covering all 20 widgets, interactive controls, native Edit Widget city pickers, Settings → Widgets customization, and WidgetKit/AppIntents extension architecture.

### Modified

- **Widgets #13 & #15 Native City Picker Fix on Self-Signed Builds (`WidgetIntents.swift`, `WidgetTimeline.swift`, `WidgetSnapshot.swift`)**:
  - Replaced `AppEntity` (`WidgetCityEntity` / `WidgetCityQuery`) parameters with primitive `String` parameters backed by `WidgetCityOptionsProvider` (`DynamicOptionsProvider` returning `ItemCollection<String>` over all 233 bilingual cities with unique `"En · Fa"` labels).
  - Eliminated macOS `linkd` `Unable to get teamId` / `Failed to build EntityIdentifier` failures on self-signed and ad-hoc builds that caused chosen cities in **Edit Widget** to deserialize as `nil` and fall back to defaults.
- **Widget #10 Today Circle Size (`WidgetComponents.swift`)**:
  - Increased the current-day highlight circle diameter by 15% (`34 → 39 pt` on 5-row months, `30 → 34.5 pt` on 6-row months) so the Persian date, Gregorian date, and event/task dots sit comfortably inside the ring without touching the rim.
- **Widget #18 (`DualMonthPlannerView`) Desktop Margins & 6-Row Fit (`LargeWidgets.swift`, `WidgetComponents.swift`)**:
  - Added a dedicated `dense` grid density for dual-month stacked layouts and increased outer padding to `14 pt` so the top header, weather pill, and both monthly grids (including 6-row months) fit cleanly inside macOS’s `344×344` Large widget frame without clipping.

### Removed

- No removals.

---

## 1.9.2 (build 71) — 2026-12-09

### Added

- No additions.

### Modified

- **Widget #11 (`TearOffCalendarPosterView`) Optical Centering & Weather Strip (`SmallWidgets.swift`, `WidgetPreferences.swift`)**:
  - Optically centered the large day numeral vertically by compensating for `Vazirmatn-Bold`’s deep descender metrics (`-13 pt` top / `-20.5 pt` bottom without weather; `-12 pt` / `-19 pt` with weather).
  - Added a slim weather strip (icon, temperature, and city) right below the center section above the secondary date footer whenever weather is enabled, automatically collapsing and expanding the day numeral back to dead-center (`48 pt`) when weather is disabled.
  - Updated the **Poster** live preview in **Settings → Widgets** to match the new layout.
- **Widget #1 (`TodayGlassTileView`) Header Weather (`SmallWidgets.swift`)**:
  - Added a clean borderless weather readout (icon + temperature) to the trailing top corner (top-left in Persian RTL, top-right in English LTR) whenever weather is enabled, keeping the holiday/occasion indicator neatly paired with the weekday label.
- **Independent Per-Widget Month & Page Navigation (`WidgetSnapshot.swift`, `WidgetIntents.swift`, `MediumWidgets.swift`, `LargeWidgets.swift`, `ExtraLargeWidgets.swift`, `DalCalendarWidgetBundle.swift`)**:
  - Keyed `WidgetUIState` month offsets and agenda pages per widget kind (`monthOffsets`, `agendaPages`) and targeted `WidgetCenter.shared.reloadTimelines(ofKind:)` so changing the month on Widget #5 no longer changes Widget #10 (and agenda paging on Widget #9 stays independent of Widget #20).
- **Widget #5 (`CompactMonthMiniGridView`) Tap-Today-to-Reset (`MediumWidgets.swift`)**:
  - Made today’s date (`امروز ۱۸ آذر` card and secondary today date subtitle) interactive so clicking it jumps Widget #5 straight back to the current month.
- **Widget #10 (`PanoramicDesktopBoardView`) Today Circle & Cleaner Header (`ExtraLargeWidgets.swift`, `WidgetComponents.swift`)**:
  - Added a subtle accent-tinted circle around the current day in Widget #10’s monthly grid (`showTodayCircle: true`).
  - Removed the `UTC` timezone offset label below the weather pill in Widget #10’s top-left header.
- **Widget #20 (`YearGlancePaginatedBoardView`) Top-Aligned Agenda & Cleaner Subtitle (`ExtraLargeWidgets.swift`)**:
  - Removed the inter-row `Spacer`s so events and tasks stay neatly stacked at the top of the agenda card instead of stretching apart when fewer than 6 items exist.
  - Replaced the confusing `"6 per page"` subtitle with today’s secondary date (`Dec 9, 2026`) and moved the clean event/task counts beside the agenda section header (`‹ 1/N ›` paging still appears automatically only when more than 6 items exist).
- **Hide Account Email Addresses on All Widgets (`WidgetSnapshot.swift`, `MediumWidgets.swift`, `LargeWidgets.swift`, `WidgetComponents.swift`)**:
  - Stripped email addresses (such as Google/Apple account calendar titles) from widget event and task source subtitles across all widgets (including Widget #6, Widget #19, and agenda rows) without leaving stray separators.
- **Widgets #13 & #15 Native macOS “Edit Widget” 233-City Searchable Picker (`SmallWidgets.swift`, `MediumWidgets.swift`, `WidgetIntents.swift`, `WidgetTimeline.swift`, `DalCalendarWidgetBundle.swift`, `WidgetSnapshot.swift`, `Weather.swift`, `cities.json`, `build.sh`)**:
  - Added verified IANA timezone IDs (`tz`) to all **233** bundled Weather cities in `Resources/cities.json` (bundled into the widget extension, ~47 KB lazy-loaded once with zero impact on widget performance) and parsed `timezone` from Open-Meteo geocoding responses.
  - Upgraded **Widget #13 (`WeatherDualTimeTileView`)** and **Widget #15 (`WorldClocksDualBarView`)** to native `AppIntentConfiguration` (`DualTimeWidgetConfigurationIntent` / `WorldClocksWidgetConfigurationIntent` + `WidgetCityEntity` + Persian/English `EntityStringQuery`): right-click either widget → **Edit Widget** to search and pick from all 233 cities natively, persisted by macOS across reboots and independently per widget instance.
  - Swapped **Widget #13**’s clock rows so the first row shows local time (`محلی` / `Local`) and the second row shows the configured city (defaulting to Tehran), and made **Widget #15**’s bottom time-difference label (`اختلاف شهر ۱–شهر ۳`) update dynamically for any chosen cities.
- **Widget #17 (`QuickActionsOverdueRadarView`) Margins, Top-Aligned List & Header Cleanup (`MediumWidgets.swift`)**:
  - Increased outer margins by `+4 pt` on all four sides (`11 → 15 pt`).
  - Top-aligned the overdue tasks list inside its card (up to 3 items).
  - Moved today’s short date (`۱۸ آذر`) into the top header beside **کارهای معوقه** and removed the bottom `"2 events today"` footer row.

### Removed

- No removals.

## 1.9.1 (build 70) — 2026-12-08

### Added

- No additions.

### Modified

- **Automatic Widget Extension Reload After App Updates (`WidgetSnapshot.swift`, `App.swift`, `WidgetPreferences.swift`)**:
  - Detected build-number upgrades on launch (`lastWidgetExtensionBuild`) and automatically terminated any stale suspended `DalCalendarWidget` `.appex` process, re-registered the app bundle with LaunchServices (`LSRegisterURL`) and `pluginkit`, and refreshed `NotificationCenter` before reloading timelines—preventing macOS `Bundle version did not match` reload failures and 1-hour `chronod` throttling after Sparkle or drag-and-drop updates.
  - Upgraded the **Refresh Widgets** (`به‌روزرسانی ویجت‌ها`) button in **Settings → Widgets** to perform the same clean extension respawn and timeline reload on demand.

### Removed

- No removals.

## 1.9.0 (build 69) — 2026-12-08

### Added

- **Widgets Settings Tab & Live Style Customizer (`WidgetPreferences.swift`, `Controls.swift`, `WidgetSnapshot.swift`)**:
  - Added a dedicated **Widgets** (`ویجت‌ها`) tab to Settings with an interactive live preview canvas supporting three switchable sample widget layouts (**Month**, **Agenda**, and **Poster**) that update instantaneously as settings change.
  - Added 6 widget color style presets (**System Glass**, **Midnight Ink**, **Obsidian**, **Accent Tint**, **Warm Sand**, **Aurora**), independent widget appearance override (**Follow Mac**, **Light**, **Dark**), optional custom 20-color widget accent picker, weekend & holiday color tone selector (**Classic Red**, **Soft Coral**, **Warm Gold**, **Match Accent**), and inner card contrast control (**Subtle**, **Balanced**, **High Contrast**).
  - Added dedicated widget content toggles (**Show event & task dots**, **Show secondary calendar dates**, **Show weather on widgets**, **Show completed tasks in widget agenda**), plus **Refresh Widgets** and **Reset Widget Style** actions, persisted in `UserDefaults` and local backups and synced live across all 20 macOS desktop widgets.

### Modified

- **Widget #9 (`AgendaCommandCenterView`) Spacing & Paging**:
  - Tuned vertical budget and outer padding (`14pt`) to real macOS `.systemLarge` (`344×344pt`) dimensions so top date header and bottom action pills never touch widget borders on busy days.
  - Moved the events/tasks count next to the **Today** (`امروز`) label and placed interactive `‹ 1/N ›` paging (`StepWidgetAgendaPageIntent`) in the trailing header slot.
- **Widget #8 (`FullDualCalendarMonthlyView`) Margins**:
  - Increased top widget margin by `+3 pt` (`15 pt` total) and expanded bottom outer/inner month grid margins so the bottom week row’s activity dots sit cleanly inside the rounded card border.
- **Widget #10 (`PanoramicDesktopBoardView`) Bottom Margin**:
  - Increased bottom widget margin by `+5 pt` (`19 pt` total) and tuned vertical month-grid card spacing so the countdown bar and bottom summary cards sit cleanly above the widget border in both 5-week and 6-week months.
- **Widget #5 (`CompactMonthMiniGridView`) 6-Row Margin Stability & Full Today Date**:
  - Scaled compact 6-row month grid metrics in `WidgetMonthGridView` (`cellHeight: 13`, `rowSpacing: 1`, `dotRowHeight: 3.5`) so 6-week months keep the exact same outer top and bottom margins as 5-week months without pushing content toward the widget border.
  - Replaced the secondary month range subtitle (`Apr - May 2026`) with today’s full secondary date (e.g. `Tue, Dec 8, 2026` in Persian mode).
- **Widget #11 (`TearOffCalendarPosterView`) Corner Margins**:
  - Increased inner left, right, top (`8 → 12 pt`), and bottom (`7 → 11 pt`) margins by `+4 pt` so header labels, bottom secondary date, and activity dots sit comfortably clear of the `.systemSmall` rounded corners.
- **Widget #3 (`DualDateFlipWeatherView`) Margins & Card Layout**:
  - Increased outer widget padding to `12 pt` and paired each card’s calendar label with its weekday on a single header row so the weather pill and Gregorian card sit cleanly inside the `.systemSmall` (`164×164 pt`) border without overflow.
- **Widget #7 (`HolidaysHorizonView`) Margins**:
  - Re-budgeted header typography, card vertical padding (`3.5 pt`), and inter-card spacing (`4 pt`) with `12 pt` outer padding so all 3 upcoming holiday cards and the header stay well clear of the `.systemMedium` (`344×164 pt`) top and bottom borders.
- **Widget #1 (`TodayGlassTileView`) Glass Day Medallion & Margins**:
  - Replaced the flat yellow circle with a translucent accent-tinted frosted glass medallion (soft radial halo + specular top-lit rim) and increased margins on all four sides (`15 pt`) so weekday and bottom counters sit cleanly away from the `.systemSmall` rounded corners.

### Removed

- No removals.

## 1.8.1 (build 68) — 2026-12-08

### Added

- No additions.

### Modified

- **macOS WidgetKit Extension Startup Fix (`build.sh`, `WidgetSources/Info.plist`)**:
  - Set the `DalCalendarWidget.appex` binary entry point to `_NSExtensionMain` (`-Xlinker -e -Xlinker _NSExtensionMain`), enabled `-application-extension` / `-Xlinker -application_extension`, and linked `AppKit` (`-Xlinker -needed_framework -Xlinker AppKit`) so `ExtensionFoundation.ExtensionMain.shared` initializes cleanly before `WidgetBundle.main()` when `chronod` queries widget descriptors.
  - Added `CFBundleSupportedPlatforms` (`MacOSX`), `DTPlatformName`, `DTPlatformVersion`, and `DTSDKName` to `WidgetSources/Info.plist` so all 20 widgets appear reliably in the macOS Widget Gallery (`Edit Widgets…`) and Notification Center.
  - Switched shared widget storage (`Sources/WidgetSnapshot.swift`, `WidgetSources/Widget.entitlements`) from `~/Library/Group Containers/` to `~/Library/Application Support/local.jey.DalCalendar/` using `com.apple.security.temporary-exception.files.home-relative-path.read-write`, avoiding macOS System Policy denials on self-signed builds without a provisioning profile so live agenda, weather, and interactive task toggles sync immediately.

### Removed

- No removals.

## 1.8.0 (build 67) — 2026-12-08

### Added

- **20 Native macOS Desktop & Notification Center Widgets (`WidgetSources/`, `Sources/WidgetSnapshot.swift`)**:
  - Added an embedded WidgetKit extension (`DalCalendarWidget.appex`, `local.jey.PersianCalendar.Widget`) with all 20 macOS widgets across `.systemSmall` (6), `.systemMedium` (8), `.systemLarge` (4), and `.systemExtraLarge` (2): Today Glass Tile, Nowruz Countdown Ring, Dual-Date Flip + Weather, Today + Live Agenda Split, Compact Month Mini-Grid, Up Next & Nowruz Strip, Holidays & Observances Horizon, Full Dual-Calendar Monthly Glass, Agenda Command Center, Panoramic Desktop Studio Board, Tear-Off Calendar Poster, Focused Task Checklist, Weather & Dual-Time Tile, 7-Day Week Strip + Agenda, World Clocks & Dual Calendar Bar, Persian Seasons & Solar Milestones, Quick Actions & Overdue Radar, Dual-Month 60-Day Planner, Daily Time-Blocking Schedule, and Year-at-a-Glance & 6-Item Paginated Agenda Board.
  - Added interactive `AppIntents` (`ToggleWidgetTaskIntent`, `StepWidgetMonthIntent`, `StepWidgetAgendaPageIntent`) with `appintentsmetadataprocessor` metadata extraction in `build.sh`, optimistic shared App Group container updates (`group.local.jey.PersianCalendar`), and distributed-notification host sync so tasks checked off on the desktop immediately update local `agenda.json` and Apple Reminders.
  - Registered the `dalcalendar://` URL scheme (`today`, `day/YYYY-MM-DD`, `new`, `convert`) so clicking widgets or quick-action pills opens the exact DalCalendar view.
  - Enforced strict single-line tail truncation and fixed-size metadata priority on all event, task, observance, and holiday rows so long titles never collide with timestamps, badges, or neighboring controls.
  - Added `Tests/WidgetChecks.swift` and `Tests/WidgetRenderChecks.swift` (rendering all 20 widgets in Persian and English with long titles at exact WidgetKit point dimensions).

### Modified

- Updated `Sources/App.swift` and `Info.plist` to publish atomic `widget-snapshot.json` snapshots on agenda, EventKit, weather, and preference updates, drain pending widget task toggles, and handle `dalcalendar://` deep links.
- Updated `build.sh` to compile `DalCalendarWidget.appex`, bundle `Vazirmatn` fonts, extract `Metadata.appintents`, and code-sign inside-out with `WidgetSources/Widget.entitlements`.
- Updated `Tests/check.sh` to run `WidgetChecks` and `WidgetRenderChecks` alongside the existing 7 verification targets.

### Removed

- No removals.

## 1.7.1 (build 66) — 2026-12-08

### Added

- No additions.

### Modified

- **Multi-Line Observances & Agenda Item Titles (`Popover.swift`)**:
  - Rendered each observance on its own wrapped line instead of joining onto a single truncated line.
  - Removed single-line truncation and fixed row height on agenda event and task titles so long names wrap cleanly across lines with top-aligned indicators and timestamps.

### Removed

- No removals.

## 1.7.0 (build 65) — 2026-12-07

### Added

- **Expanded 4-Category Observances & Spreadsheet Importer (`Sources/ObservancesData.swift`, `scripts/import_observances.py`)**:
  - Imported 133 curated observances from `developer_docs/iranian_observances_1406.xlsx` (cross-checked against the official 1406 UT calendar and `Roozegar.app`'s `Observations.json`), covering Persian cultural/national & ancient festivals (e.g., Yalda, Mehregan, Tirgan, Sadeh, Esfandegan, Chaharshanbe Suri, Student Day, Teachers' Day, Doctors' Day, Engineers' Day, Persian poets), religious/lunar observances, professions/provincial days, and international/Gregorian dates.
  - Added two new Settings toggles under **Settings → Calendars → Observances** (`Controls.swift`, `Agenda.swift`) for **Professions and provincial** (`اصناف، مشاغل و استان‌ها`) and **International** (`جهانی و میلادی`) alongside National/Cultural and Religious/Lunar, with backwards-compatible `LocalBackup` fields.
  - Added `scripts/import_observances.py` (with `--check` verification) and hooked it into `build.sh` so local builds automatically re-import modified spreadsheet records when `developer_docs/iranian_observances_1406.xlsx` is present.
  - Extended `Tests/CalendarChecks.swift` to verify imported observances across all four categories and dynamic Chaharshanbe Suri calculation.

### Modified

- Refactored `occasions(_:)` in `Sources/CalendarModel.swift` and `holidayText` filtering in `Sources/Popover.swift` to evaluate `importedObservances` across solar, lunar, weekday-ordinal, Chaharshanbe Suri, and Gregorian schedules using `OccasionCategory`.
- Updated `Tests/check.sh` to compile `Sources/ObservancesData.swift` alongside `Sources/CalendarModel.swift`.

### Removed

- Replaced the minimal hardcoded solar/lunar observance lookup tables in `Sources/CalendarModel.swift` with the spreadsheet-driven `importedObservances` table.

## 1.6.5 (build 64) — 2026-12-07

### Added

- No additions.

### Modified

- Maintenance test release to verify Sparkle Binary Delta (`.delta`) in-app updates from v1.6.4.

### Removed

- No removals.

## 1.6.4 (build 63) — 2026-12-07

### Added

- No additions.

### Modified

- Maintenance test release to verify Sparkle Binary Delta (`.delta`) in-app updates from v1.6.3.

### Removed

- No removals.

## 1.6.3 (build 62) — 2026-12-07

### Added

- Added bilingual (`UpdateErrorKind`) classification for Sparkle and network update errors in `SparkleUserDriver.swift` with unit tests in `Tests/AgendaChecks.swift`.

### Modified

- **Localized Update Error Details (`SparkleUserDriver.swift`, `SystemServices.swift`, `Controls.swift`)**:
  - Replaced raw system-language `error.localizedDescription` strings from Sparkle with localized Persian/English error messages that follow DalCalendar's in-app language setting and update live when switching languages.

### Removed

- No removals.

## 1.6.2 (build 61) — 2026-12-07

### Added

- Added unit checks in `Tests/AgendaChecks.swift` for manual update-check allowance and automatic-download gating when automatic update checks are turned off.

### Modified

- **Reactive Window Titles on Language Change (`App.swift`)**:
  - Updated open app windows (Settings, Update, Release Notes, Date Converter, and Task/Event Editor) to refresh their window titles immediately when switching between Persian and English.
- **Manual Update Checks & Automatic Download Gating (`Controls.swift`, `SystemServices.swift`, `App.swift`)**:
  - Kept the Settings **Check** button, menu-bar right-click **Check for Updates** action, GitHub fallback checker, and live update status indicators active for manual checks even when automatic update checks are turned off.
  - Turned off and disabled Sparkle's **Download updates automatically** toggle (`SUAutomaticallyUpdate = false`) whenever **Check for updates** is disabled (including on launch if checks are already off) and dimmed the disabled row.

### Removed

- No removals.

## 1.6.1 (build 60) — 2026-12-07

### Added

- No additions.

### Modified

- Maintenance release to verify Sparkle Binary Delta (`.delta`) in-app updates from v1.6.0.

### Removed

- No removals.

## 1.6.0 (build 59) — 2026-12-07

### Added

- **Sparkle 2 Binary Delta In-App Updates (`SparkleUserDriver.swift`, `SystemServices.swift`, `Info.plist`)**:
  - Embedded `Sparkle.framework` (2.10.1) so DalCalendar downloads, verifies (Ed25519 + code signature), patches, and installs updates in place without re-downloading unchanged app resources (`Sparkle.framework`, Vazirmatn fonts, app icon).
  - Implemented a custom bilingual (Persian / English, RTL-aware) `SPUUserDriver` driving multi-stage floating update UI (Update Available, Downloading with localized byte progress and Cancel, Patching/Extracting, Ready to Install & Relaunch, and Installing) with safe reply-once callback handling on window close.
  - Added an optional **Download updates automatically** toggle and inline **Install Update** button in **Settings → Updates** (`Controls.swift`).
  - Added unit tests in `Tests/AgendaChecks.swift` covering `UpdateInteractionSession` reply/cancel semantics and `UpdateReleaseNotesParser` HTML-to-Markdown normalization and Persian byte formatting.
- **Persistent Code Signing & Automated Delta Release Pipeline (`build.sh`, `.github/workflows/release.yml`)**:
  - Updated `build.sh` to download and SHA-256 verify Sparkle 2.10.1, sign nested Sparkle XPC/helper binaries inside-out with a persistent signing certificate (`DalCalendar Code Signing`), and output both `.zip` (for Sparkle / deltas) and `.dmg` artifacts with `.sha256` checksums.
  - Extended `.github/workflows/release.yml` to import the persistent `.p12` code-signing certificate, validate monotonic `CFBundleVersion`, fetch up to 5 prior `.zip` releases, generate signed Binary Delta (`.delta`) patches and `appcast.xml` via `generate_appcast`, and publish all verified release assets.

### Modified

- Updated `SystemServices.swift`, `App.swift`, and `Controls.swift` to route menu-bar, header badge, and Settings update actions through Sparkle when `SUPublicEDKey` is configured while retaining GitHub Releases API checks as a fallback.
- Synchronized the version banner in `README.md`.

### Removed

- No removals.

## 1.5.1 (build 58) — 2026-12-05

### Added

- No additions.

### Modified

- Removed the rounded background fill behind the compact weather badge in the calendar popup header (`Popover.swift`) and the matching status preview in **Settings → Weather** (`Controls.swift`) so the weather icon and temperature sit directly on the glass surface.

### Removed

- No removals.

## 1.5.0 (build 57) — 2026-12-05

### Added

- **Compact Weather Display (`Weather.swift`, `Popover.swift`, `Controls.swift`, `Resources/cities.json`)**:
  - Added an optional `28×28` stacked weather badge (off by default) on the left side of the calendar popup header showing the selected city's current temperature and a 6-state condition icon (`sun`, `cloud`, `night`, `rain`, `snow`, `wind`), sized to balance the right-side Settings icon.
  - Automatically hides the weather badge whenever a newer app version is available so the update icon retains exclusive priority in the left header slot.
  - Added a dedicated **Weather** (`آب‌وهوا`) tab in Settings with °C/°F unit selection, a bundled bilingual (Persian/English) catalog of 233 cities with instant normalized keyword search plus optional online city geocoding, 5 free weather API sources (**Open-Meteo**, **MET Norway / Yr.no**, **wttr.in**, **OpenWeatherMap**, and **WeatherAPI.com**), private local API-key storage excluded from backups, and smart 30-minute stale-while-revalidate refresh (configurable to 15 min / 30 min / 1 hour, plus wake-from-sleep and popup-open refresh).
  - Added offline unit tests in `Tests/WeatherChecks.swift` covering the city catalog, Persian/English search normalization, all 5 API parsers, 6-state condition priority, update-vs-weather hiding, and `LocalBackup` backwards compatibility.

### Modified

- Extended `Options` and `LocalBackup` (`Agenda.swift`) with optional weather preferences while maintaining full backwards compatibility with legacy backups and keeping personal API keys out of backup exports.
- Adjusted the Settings tab bar width (`Controls.swift`) to fit 6 tabs cleanly within the `580pt` Settings window.

### Removed

- No removals.

## 1.4.1 (build 56) — 2026-12-05

### Added

- No additions.

### Modified

- Adjusted the popover header "Today" text (`Popover.swift`) downward by 2 pt (+2 pt top, -2 pt bottom) for improved vertical optical alignment.
- Replaced deprecated `hdiutil create` with `diskutil image create from` in `build.sh` for DMG packaging.

### Removed

- No removals.

## 1.4.0 (build 55) — 2026-12-04

### Added

- **Inline Time Typing & Blue Picker Chevron (`FastTimePicker.swift`)**:
  - Made the compact time pill's hour and minute segments individually clickable on both the **Task** and **Event** tabs so users can type exact 24-hour times (`00:00`–`23:59`) with ASCII or Persian/Arabic digits, `:` jump-to-minute, auto-advance after 2 hour digits, and Up/Down arrow stepping.
  - Added a blue chevron button (`chevron.down` / `chevron.up`) inside the time pill to open and close the time picker popover.
- Added unit tests in `Tests/AgendaChecks.swift` for `FastTimeInput` hour grids (`0–11` AM / `12–23` PM) and digit parsing/clamping.

### Modified

- Updated the `FastTimePicker` hour grid to show `0–11` under **AM** (`ق.ظ`) and `12–23` under **PM** (`ب.ظ`) so all 24 hours are in chronological order and match the 24-hour time pill.
- Moved the Event tab **All day** toggle into the Date & Time card header row (`Controls.swift`) and expanded `DatePickerButton` (`DayPicker.swift`) to fill the available width so the full date including year is always visible without truncation.
- Aligned the calendar popup header menu (`Popover.swift`) with the menu bar right-click menu (`App.swift`) using the same items, labels, separators, shortcuts, and order: **New Task or Event**, **Convert Date**, **Settings** (`⌘,`), **Check for Updates** / **Update Available** (with amber indicator dot), **About**, and **Quit** (`⌘Q`).

### Removed

- No removals.

## 1.3.0 (build 54) — 2026-12-04

### Added

- **Standard Time Zones Picker (`Agenda.swift`, `Controls.swift`)**:
  - Replaced the binary `Follow Mac` / `Tehran` time zone toggle with a curated list of 27 standard IANA time zones (`StandardTimeZone`) covering Iran, UTC, North America (US & Canada), Europe, Middle East/Asia, Oceania, and South America, with localized Persian/English names and live DST-aware UTC offsets.
  - Persisted `timeZoneID` in `Options` and `LocalBackup` with automatic migration from legacy `tehran` preferences/backups and fallback support for custom IANA time zone identifiers.
- Added unit tests in `Tests/AgendaChecks.swift` verifying preset time zone validity, `Options.zone` resolution, backup round-tripping, legacy `tehran` migration, and invalid time zone rejection.

### Modified

- Updated `Popover.swift` and `App.swift` observers to react to `timeZoneID` changes so the menu bar date, Today highlight, countdown, agenda grouping, event times, and reminders refresh immediately when switching time zones.
- Updated `Options.applyAppearance()` (`Agenda.swift`) to use optional chaining (`NSApp?.appearance`) so backup restoration works safely in headless tests.

### Removed

- No removals.

## 1.2.1 (build 53) — 2026-12-03

### Added

- No additions.

### Modified

- Displayed the full date including year on the selected date pill in `ItemEditor` (`Controls.swift`).
- Formatted the compact time pill in `FastTimePicker.swift` in 24-hour format without AM/PM while keeping the 12-hour (`AM`/`PM`) grid inside the time picker popover.

### Removed

- No removals.

## 1.2.0 (build 52) — 2026-12-03

### Added

- Added **Dark countdown background** (`پس‌زمینهٔ تیره برای شمارش معکوس`) and **Dark month grid** (`پس‌زمینهٔ تیره برای تقویم ماهانه`) toggles under **Settings → Calendars → Date display** to independently switch the New Year countdown card and month grid between the default frosted light background and a dark translucent card.
- Displayed each calendar and reminder list’s assigned color dot (with 4pt spacing) in all Destination pickers (Item Editor and **Settings → Data** default destinations), on existing Apple items in the editor, and on macOS Reminder rows in the popup agenda.
- Added a centered scroll-indicator triangle at the bottom of the popup agenda list (with scrollbars hidden) whenever more than 9 tasks/events are shown, smoothly rotating upward (`180°`) once scrolled to the bottom of the list.
- Enabled the **Destination** (`محل ذخیره`) picker for repeating events and tasks, creating native `EKRecurrenceRule` schedules (daily, weekly, monthly, yearly + optional end date) directly in macOS Calendar and Reminders.
- Persisted `darkCountdownCard` and `darkMonthGrid` in `Options` and `LocalBackup` (backward-compatible with older backups) and added round-trip checks in `Tests/AgendaChecks.swift`.

### Modified

- Redesigned the Task/Event editor (`ItemEditor` in `Controls.swift`) with a vertical charcoal tab rail (`رویداد` / `کار` + bottom Trash button), pinned pixel-aligned Subject field, and a 2-column Bento row pairing Date/Time/All-Day beside the Alert switch and timing picker (`500pt` width, with `FastTimePicker` compact `showTitle: false` mode).
- Updated daily agenda sorting (`Agenda.on(_:_:)`) to order items cleanly as: all-day events → timed events by ascending time → unchecked tasks → checked tasks.

### Removed

- No removals.

## 1.1.1 (build 51) — 2026-12-03

### Added

- No additions.

### Modified

- Updated **Up** and **Down** arrow keyboard navigation on the popup month grid (`Popover.swift`) so pressing Up on the first row or Down on the last row continues seamlessly into the previous or next month in the same weekday column (`-7` / `+7` days).
- Updated `CalendarGridNavigation` unit tests in `Tests/PopupPlacementChecks.swift` for cross-month Up/Down navigation.

### Removed

- No removals.

## 1.1.0 (build 50) — 2026-12-03

### Added

- **Keyboard Navigation on the Popup Month Grid (`MenuPopup.swift`, `Popover.swift`)**:
  - When the calendar popup is the active window, **Up** and **Down** arrows move selection to the same column in the row above/below (stopping at the first/last row of the grid, and switching months when moving into a dimmed day).
  - **Left** and **Right** arrows move selection visually left/right across dates, automatically advancing to the first day of the next month from the last day of the month or stepping back to the last day of the previous month from the first day of the month.
  - Pressing **Return / Enter** jumps selection back to today.
- Added unit tests for `CalendarGridNavigation` in `Tests/PopupPlacementChecks.swift`.

### Modified

- No modifications.

### Removed

- No removals.

## 1.0.2 (build 49) — 2026-12-03

### Added

- Installed a standard `NSApp.mainMenu` Edit menu in `App.swift` so keyboard shortcuts (`⌘V` Paste, `⌘C` Copy, `⌘X` Cut, `⌘A` Select All, `⌘Z` Undo, `⇧⌘Z` Redo, and `⌘W` Close Window) work reliably in all text fields across the item editor, Date Converter, and Settings.

### Modified

- No modifications.

### Removed

- No removals.

## 1.0.1 (build 48) — 2026-12-03

### Added

- Automatically re-requests macOS Calendar and Reminders permissions on launch (`reauthorizeIfNeeded()`) when previously enabled services were reset to `.notDetermined` after an app upgrade, automatically hiding the one-click **Re-authorize** button once permission is granted.

### Modified

- Extended `Tests/AppleSyncChecks.swift` to verify automatic launch re-authorization clears `needsReauthorization` once permission is granted.

### Removed

- No removals.

## 1.0.0 (build 47) — 2026-12-03

### Added

- **Native macOS Calendar & Reminders Sync (`AppleCalendarSync.swift`)**:
  - Replaced Google OAuth with Apple EventKit (`EKEventStore`) so calendars from Google, iCloud, Exchange, and any other account configured in macOS *System Settings → Internet Accounts* appear automatically alongside local items.
  - Added two-way macOS Reminders support for scheduled tasks, including completion toggling and overdue tracking.
  - Added independent **macOS Calendar** and **macOS Reminders** toggles in **Settings → Data**, grouped per-calendar and per-list visibility toggles (all shown by default), and default destination pickers for new events and tasks.
  - Added a per-item **Destination** picker in the item editor (`On this Mac` or any writable account calendar/list) and rendered real macOS calendar colors on event rows in the popup.
  - Added `NSCalendarsFullAccessUsageDescription`, `NSCalendarsUsageDescription`, `NSRemindersFullAccessUsageDescription`, and `NSRemindersUsageDescription` privacy keys to `Info.plist`.
  - Added `Tests/AppleSyncChecks.swift` covering EventKit permissions, calendar visibility filtering, multi-account grouping, creation, editing, deletion, and reminder completion.
- Added a medium amber dot indicator to the **Update Available** item in the menu bar right-click menu when a new release is available.
- Placed the New Year countdown progress bar in its own borderless frosted rounded-rectangle card above the month grid with matching light material background.

### Modified

- Kept EventKit events and reminders live in memory (`Agenda.externalItems`) via `.EKEventStoreChanged` while keeping `agenda.json` and local backups strictly local-only.
- Updated `LocalBackup`, `Controls.swift`, `Popover.swift`, `App.swift`, `Recurrence.swift`, `Reminders.swift`, `Tests/check.sh`, and `README.md` for EventKit sync.

### Removed

- Removed the legacy Bring-Your-Own Google Desktop OAuth client flow and REST API sync (`Sources/GoogleAuth.swift`, `Sources/GoogleSync.swift`, `Tests/GoogleSyncChecks.swift`) along with `GoogleLink`, `uploadAccount`, and `deletionPending` sync state from `AgendaItem`.

## 0.15.7 (build 46) — 2026-12-03

### Added

- No additions.

### Modified

- Stacked the menu-bar two-dot agenda indicator vertically (6pt amber dot on top, 6pt blue dot below with a 2pt gap, shifted 1pt upward) while keeping single-dot indicators at their existing centered position.
- Updated `build.sh` to automatically archive older `DalCalendar-*` build packages into `build/old/`.

### Removed

- No removals.

## 0.15.6 (build 45) — 2026-12-03

### Added

- Added a **Don’t show again until the next update** checkbox to the update popup, persisting the skipped version until a newer release is published.
- Added a **View Release Notes** link in the update popup that opens a dedicated Release Notes window displaying the GitHub release notes with an **Open on GitHub** link.

### Modified

- Extended GitHub release parsing in `SystemServices` to capture release notes (`body`) and direct release URL (`html_url`).

### Removed

- No removals.

## 0.15.5 (build 44) — 2026-12-03

### Added

- Added a centered update-available popup window (`UpdateAvailablePrompt`) on the active monitor whenever an update check finds a newer version, with direct **Download Update** and **Later** actions.

### Modified

- Automatic launch/daily checks prompt once per available version, while manual checks in Settings or the menu bar right-click menu always display the update popup when a new version is found.

### Removed

- No removals.

## 0.15.4 (build 43) — 2026-12-03

### Added

- Added an update-available icon button (accent download badge with a red notification dot) on the left side of the calendar popup header whenever a newer release is available, opening **Settings → Updates** on click.

### Modified

- No modifications.

### Removed

- No removals.

## 0.15.3 (build 42) — 2026-12-03

### Added

- Added a `UNUserNotificationCenterDelegate` so event and task reminders display banners and sound even while DalCalendar is active, and clicking a notification opens the calendar to that day.
- Added an inline warning and **Open Notification Settings** button in the item editor when a reminder is enabled while macOS notifications for DalCalendar are disabled.

### Modified

- Explicitly set the Gregorian calendar on `UNCalendarNotificationTrigger` date components so reminders fire on time even when macOS is configured to the Persian calendar.
- Updated notification banners to show the event or task title with its localized time/reminder subtitle, and fixed reminder defaults when switching between timed events and tasks.

### Removed

- Stopped silently scheduling pending reminders into Notification Center when macOS notification permission is denied.

## 0.15.2 (build 41) — 2026-12-03

### Added

- Added a red/green status dot before the update status text in **Settings → Updates** to indicate when a new version is available (red) or the app is up to date (green).

### Modified

- Updated `scripts/release_notes.py` to combine unpublished intermediate builds into a single unified list headed by `Changes since vX.Y.Z:`.

### Removed

- No removals.

## 0.15.1 (build 40) — 2026-12-03

### Added

- No additions.

### Modified

- Aligned the About tab’s app icon, name/version, and copyright text to the left in Persian (RTL) as well as English.

### Removed

- No removals.

## 0.15.0 (build 39) — 2026-12-03

### Added

- Added official University of Tehran Calendar Center (`calendar.ut.ac.ir`) Iranian Hijri holiday tables for ۱۴۰۴–۱۴۰۶ (including all confirmed ۱۴۰۶ dates from `Calendar-1406-Edited.pdf`).
- Added missing official Iranian holidays across all years: Martyrdom of Imam Reza (last day of Safar, 29 or 30), Quds Day (last Friday of Ramadan), and all fixed Persian solar holidays and observances outside ۱۴۰۵.
- Added a General settings toggle (**Keep popup open when clicking outside**) to choose whether clicking outside the calendar popup keeps it open or dismisses it, saved in preferences and local backups.

### Modified

- Fixed the ۱۴۰۵/۰۱/۰۲ second-day Eid al-Fitr label (`تعطیل عید فطر` / `Eid al-Fitr holiday`) and merged overlapping solar and lunar occasions on the same day.
- Switched unconfirmed-year lunar holiday calculation from `.islamicUmmAlQura` to `.islamicCivil`, enabled holiday highlighting across all years, and removed the ۱۴۰۵–۱۴۵۵ year limit.
- Moved **About** (`درباره`) after **Check for Updates** (`بررسی به‌روزرسانی`) in the menu bar right-click menu.

### Removed

- Removed the hardcoded ۱۴۰۵-only holiday switch and the ۱۴۰۶–۱۴۵۵ range restriction that dropped holidays in earlier and later years.

## 0.14.0 (build 38) — 2026-12-02

### Added

- Added 20 selectable countdown colors with labeled swatches in Calendars settings.

### Modified

- The year-progress bar, percentage, and remaining-days label use the selected color. Backups include the color preference.

### Removed

- Removed the fixed blue accent from the countdown row.

## 0.13.3 (build 37) — 2026-12-02

### Added

- Added a live preview of today’s date to each menu-bar date format option.

### Modified

- The date format options and preview follow the selected primary calendar and time zone.

### Removed

- Replaced the generic date format labels with the dates they display.

## 0.13.2 (build 36) — 2026-12-02

### Added

- Added a visual preview to every agenda indicator option in the Settings menu.

### Modified

- The indicator menu follows the interface language for labels and layout direction.

### Removed

- Replaced the text-only indicator options.

## 0.13.1 (build 35) — 2026-12-01

### Added

- Added a progress indicator and a last-check timestamp to Updates settings.

### Modified

- Renamed the update button to Check in English and بررسی in Persian.
- Update checks request current release information from GitHub.

### Removed

- Removed the ellipsis from the Persian update button.

## 0.13.0 (build 34) — 2026-12-01

### Added

- Added update checks against GitHub Releases with a direct link to download updates.

### Modified

- The Updates settings switch controls both scheduled and manual checks.

### Removed

- Removed the dependency on a separately configured Sparkle update feed.

## 0.12.4 (build 33) — 2026-12-01

### Added

- No additions.

### Modified

- Updated the developer credit in About to J Kheradmand.

### Removed

- No removals.

## 0.12.3 (build 32) — 2026-12-01

### Added

- Added distinct calendar grid markers for events and unchecked tasks.

### Modified

- The calendar displays blue for events and amber for unchecked tasks, with both dots when both types are present.

### Removed

- Removed count-based coloring from calendar grid indicators.

## 0.12.2 (build 31) — 2026-12-01

### Added

- Added four points between the menu-bar date and its agenda indicator.

### Modified

- Matched the Settings preview’s added spacing to the menu bar.

### Removed

- No removals.

## 0.12.1 (build 30) — 2026-12-01

### Added

- The amber dot reappears when a completed task for today is unchecked.
- Explained the indicator in Settings and the README.

### Modified

- The default blue-and-amber indicator counts only unfinished tasks for its amber dot.

### Removed

- The amber dot disappears when all of today’s tasks are complete.

## 0.12.0 (build 29) — 2026-12-01

### Added

- Added ten menu-bar agenda indicator styles and an Off option under Calendars settings.
- The default shows a blue dot for events and an amber dot for tasks scheduled today.

### Modified

- The menu-bar preview reflects the indicator style, and backups include the preference.

### Removed

- No removals.

## 0.11.0 (build 28) — 2026-12-01

### Added

- Added New Task or Event as the first item in the menu-bar context menu.

### Modified

- The context menu can open the existing agenda editor directly on today’s date.

### Removed

- No removals.

## 0.10.0 (build 27) — 2026-12-01

### Added

- Added Full date with weekday as a menu-bar date format, including the calendar year.

### Modified

- Used the calendar header’s full-date formatter for the new menu-bar format.

### Removed

- No removals.

## 0.9.3 (build 26) — 2026-12-01

### Added

- Added migration of existing tasks and events to the DalCalendar agenda folder.
- Added a developer guide to date conversion and holiday maintenance.

### Modified

- New agenda writes go to `~/Library/Application Support/local.jey.DalCalendar/agenda.json`.

### Removed

- Removed the legacy folder from the normal agenda write path.

## 0.9.2 (build 25) — 2026-12-01

### Added

- Added Finder-compatible 16×16 and 32×32 icon representations.

### Modified

- Encoded the original small icon artwork as RGB with separate alpha masks.

### Removed

- Removed the small PNG entries that Finder displayed as colored noise.

## 0.9.1 (build 24) — 2026-12-01

### Added

- Added a consistent inset around the menu popup’s header divider.

### Modified

- The glass outline uses the popup’s actual size, preserving the rounded top corners and pointer together.

### Removed

- Removed the stretched mask that distorted the popup edges on some displays.

## 0.9.0 (build 23) — 2026-12-01

### Added

- Added six menu-bar date formats in Calendars settings, including weekday variants and a Persian and Gregorian display.

### Modified

- The menu-bar date refreshes when its format, primary calendar, or time zone changes. Backups save the selected format.

### Removed

- Removed the day-only restriction on the menu-bar date.

## 0.8.1 (build 22) — 2026-12-01

### Added

- Added a swap button between the source and result cards in Date Converter.

### Modified

- Gave the source calendar, result, and copy action dedicated space. Invalid input keeps the result card at the same height.

### Removed

- Removed the direction selector and the unlabeled icon-only copy action.

## 0.8.0 (build 21) — 2026-12-01

### Added

- Escape dismisses the menu-bar calendar while it is visible, including after focus moves to another app.

### Modified

- The Today date, year progress, and New Year countdown follow the primary calendar.

### Removed

- Clicking elsewhere on the desktop no longer dismisses the menu-bar calendar.

## 0.7.0 (build 20) — 2026-12-01

### Added

- Added Daily recurrence for tasks and events, with support for end dates, exceptions, reminders, and export.

### Modified

- The Repeat card matches the width of the other cards, and its five options share the full row.

### Removed

- Removed the separate Frequency label from the Repeat card.

## 0.6.2 (build 19) — 2026-12-01

### Added

- Added pixel alignment to the item editor’s title outline for standard-density and Retina displays.

### Modified

- The title field opens with a caret at the end of the title.

### Removed

- Removed visible scroll indicators from the resizing forms.

## 0.6.1 (build 18) — 2026-12-01

### Added

- Added checks for popup resize frames at 1× and 2× display scales.

### Modified

- The entire Overdue row opens and closes the list of older tasks.
- The menu-bar calendar keeps the header and day grid anchored while the bottom edge follows the selected day’s agenda.

### Removed

- Removed subpixel window motion and glass-mask rebuilding during menu popup resizing.

## 0.6.0 (build 17) — 2026-12-01

### Added

- Added frosted date popovers to the left of the item date, repeat end date, and Date Converter controls.
- Added a frosted time popover below the event and reminder time controls.

### Modified

- Windows ease their bottom edge down or up when their content changes height. The animation follows the macOS Reduce Motion setting.

### Removed

- Removed inline picker expansion and the automatic scrolling it required.

## 0.5.5 (build 16) — 2026-11-30

### Added

- Added a visibility check when opening time controls so scrolling occurs only if the picker is clipped.

### Modified

- The editor applies option changes without layout animations.

### Removed

- Removed the ongoing form-height updates and duplicate scroll commands after the editor opens.

## 0.5.4 (build 15) — 2026-11-30

### Added

- Added README screenshots and project guidance for editor sizing and state.

### Modified

- The editor fits its form before presentation and expands controls inside one scroll view.

### Removed

- Removed native window resizing while the editor is open to prevent content from jumping.

## 0.5.3 (build 14) — 2026-11-30

### Added

- The editor window follows the measured form height.

### Modified

- Kept the top edge steady while the editor grows or shrinks. Long forms continue to scroll.

### Removed

- Removed excess space above and below shorter task and event forms.

## 0.5.2 (build 13) — 2026-11-30

### Added

- The editor scrolls to the hour and minute rows when a time picker opens.

### Modified

- The editor keeps a single scrollable form as its height changes.

### Removed

- Opening the reminder time picker no longer loses its expanded state when the form reaches its height limit.

## 0.5.1 (build 12) — 2026-11-30

### Added

- Date Converter shows a brief confirmation beside the copy button.

### Modified

- Repeat frequency and end-date choices appear side by side.

### Removed

- Replaced the repeat frequency and end-date dropdowns.

## 0.5.0 (build 11) — 2026-11-30

### Added

- Added an expandable time picker with 12 hour buttons, five-minute increments and AM/PM controls for events and reminders.

### Modified

- Enlarged the gray selection circle so it contains the agenda dots.

### Removed

- Replaced the native time fields with the shared time picker.

## 0.4.2 (build 10) — 2026-11-30

### Added

- Applied the approved yellow highlight to today’s date.

### Modified

- Softened the yellow fill in Dark Mode to keep the date and its agenda dots legible.

### Removed

- Replaced today’s gray outline with a yellow outline when another date is selected.

## 0.4.1 (build 9) — 2026-11-30

### Added

- Added more space above the year-progress row.

### Modified

- Enlarged the current-date circle so the agenda dots fit inside it.
- Made the year-progress row blue and aligned the reminder controls.

### Removed

- Removed the one-day lead time from the list of new alert choices. Saved alerts retain their lead times.

## 0.4.0 (build 8) — 2026-11-30

### Added

- An optional inclusive end date for repeating tasks and events.
- A right-click menu on the menu-bar date with Convert Date, About, Settings, Check for Updates, and Quit.

### Modified

- Redesigned the Task and Event selector with icons and a selected state.
- Grouped repeat options and added a visible focus border to the subject field.

### Removed

- Disabled end dates before the selected start date.

## 0.3.1 (build 6) — 2026-11-30

### Added

- Mirrored alignment for Settings controls in Persian and English.

### Modified

- Aligned switches and option menus at the opposite edge from their labels.

### Removed

- Removed blue accent bars from task rows. Event rows retain their blue bars.

## 0.3.0 (build 5) — 2026-11-30

### Added

- DalCalendar icon with blue and dark-yellow agenda dots.
- A second, dark-yellow marker for dates with two or more agenda items.

### Modified

- Centered the Settings tabs and arranged options in rounded, divided groups. The Updates tab shows the app icon, installed version and feed status.

- Replaced the ellipsis icon with a sliders control and shortened the About and Settings labels.

### Removed

- Fixed the menu-bar date button reopening the popup on the click that should dismiss it.

## 0.2.0 (build 3) — 2026-11-30

### Added

- Convert Date, About, Settings and Quit in the calendar menu.
- Preferences for opening at login and controlling Sparkle checks and installations. This personal build has no update feed.
- Weekly, monthly and annual local series, configurable missing-day behavior, occurrence editing and optional macOS reminders.
- Optional Google Desktop OAuth connections for dated items in the default Tasks list and selected Google calendars. Includes per-type destinations and conflict choices.

### Modified

- Renamed the application DalCalendar and preserved its existing data and preferences identifiers.
- Organized bilingual settings into five tabs. Added developer attribution, version and copyright under About.
- Redesigned the editor and added blue leading bars to agenda rows. Expanded each month-navigation target to 48 × 44 points.
- Added explicitly labeled estimates for future lunar observances.

### Removed

- Replaced the system date picker that could display a different Persian month from its selected date.
