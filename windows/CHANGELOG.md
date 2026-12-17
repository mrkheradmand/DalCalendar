# DalCalendar for Windows release notes

Keep the newest entry first. For each Windows release, update `VERSION` and
`BUILD` alongside this file. Use SemVer, increment the build number by one, and
preserve entries already committed or tagged.

---

## 1.16.1 (build 93) — 2026-12-17

### Added

- Proportional mouse-drag resizing from any edge or corner across all 31 desktop widgets (`0.65x`–`2.5x`) with saved per-widget scale and a **Reset Size** option in the widget context menu.
- Up/down week navigation buttons (`▲` / `▼`) beside the `Today` controls in the main tray popup.
- In-popup live Search panel for events, tasks, and observances with category filters (`All`, `Events`, `Tasks`, `Observances`) and jump-to-date selection.
- Optional time and AM/PM / 24-hour toggles for the tray tooltip display.
- Optional "Cross out past days" toggle in Calendar settings (strikes past days and hides the today circle when enabled).
- Six new tray/menu-bar date formats (`usYearMonthDay`, `usMonthDay`, `usWeekdayMonthDay`, `ukDayMonthYear`, `isoYearMonthDay`, `caMonthDayYear`) plus BiDi formatting parity.
- Expanded `STANDARD_TIMEZONES` to 37 curated global timezones and observances dataset to 135 entries.

### Modified

- Main popup `<` / `>` navigation buttons step backward and forward by day (`-1` / `+1`) instead of jumping a full month, and keyboard Left/Right arrows follow the active calendar grid direction.
- Gregorian calendar month grids now start on Monday (`M T W T F S S`) with neutral weekend column headers.
- Independent primary and secondary calendar holiday coloring in month grids.
- Version and build number aligned with macOS `1.16.1 (build 93)`.

### Removed

- No removals.

## 1.14.1 (build 1) — 2026-12-12

### Added

- No additions.

### Modified

- Windows releases have their own version, build number, and release schedule.
- Check for updates finds newer Windows downloads even when a macOS release is marked Latest.

### Removed

- No removals.
