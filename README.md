# DalCalendar

**Persian and Gregorian dates, tasks, and events in your Mac’s menu bar.**

See what’s on today, plan a recurring task, or convert a date without opening a full calendar window. DalCalendar works offline with a local agenda and optionally syncs live with macOS Calendar (including Google, iCloud, Exchange, and other Internet Accounts) and macOS Reminders.

![DalCalendar’s translucent calendar popup with Persian and Gregorian dates and a daily agenda against a midnight-blue desktop](images/calendar-mockup.png)

*Product mockup based on the DalCalendar interface.*

**Version 1.16.3 · build 95**

The macOS app requires **macOS 27 or later** on an **Apple silicon Mac**.

[GitHub Releases](https://github.com/mrkheradmand/DalCalendar/releases) · [Release notes](CHANGELOG.md)

## Install DalCalendar

1. Download the `.dmg` from [GitHub Releases](https://github.com/mrkheradmand/DalCalendar/releases). If you’re updating, quit DalCalendar first.
2. Open the `.dmg` and drag **DalCalendar.app** into **Applications**. If you downloaded a `.zip`, unzip it first and move the app into **Applications**.
3. Open **DalCalendar** from **Applications**, then click the date in your menu bar.

**If macOS blocks the first launch:** After trying to open DalCalendar, go to **System Settings → Privacy & Security** and click **Open Anyway**. Only do this for a copy you downloaded from the project’s GitHub Releases page. [Apple’s instructions](https://support.apple.com/en-us/102445)

The disk image also includes [the installation note](Install.txt), which has a Terminal alternative (`xattr -cr /Applications/DalCalendar.app`).

### Windows

Download and run `DalCalendar-<version>-windows-x64.exe` from a Windows release on GitHub. Windows releases use `windows-vX.Y.Z` tags and have their own version schedule. The standalone EXE uses the Microsoft Edge WebView2 Runtime.

See the [Windows changelog](windows/CHANGELOG.md) for Windows version and build history.

## Get started

- **Cross out past days.** In **Settings → General → Calendar popup**, turn on **Cross out past days** to mark past dates in the displayed month and hide today’s yellow circle in the menu bar popup. This setting is off by default.
- **Open and close the popup.** Left-click the menu-bar date to open the translucent calendar popup. By default, clicking elsewhere on the desktop leaves the popup open; click the menu-bar date again or press **Esc** to close it. Prefer auto-dismiss? Turn off **Keep popup open when clicking outside** in **Settings → General**.
- **Quick menu.** Right-click (or Control-click) the menu-bar date for **New Task or Event**, **Convert Date**, **Settings** (`⌘,`), **Check for Updates** / **Update Available**, **About**, and **Quit** (`⌘Q`).
- **Add on a specific day.** Select any day in the calendar grid and click **+** to create a task or event for that date.

## Browse dates and see what’s planned

- **Search the calendar.** Click the magnifying glass in the popup to open the Search panel, which shares the popup’s frosted background. Results refresh as you type. Use the circular **Event**, **Task**, **Observances**, and **All** checkboxes to filter titles. Click **×** inside the field to clear the text, or click any result to show that day’s agenda. Both panels stay open when you click elsewhere. Press **Esc**, click the close button to the right of the search field, or click the magnifying glass again to close Search.
- **Search coverage.** Search includes all dated one-off local items, completed tasks, enabled Apple Reminders lists, and observances and regional holidays visible in the popup. Search looks one year back and one year ahead for Apple Calendar events, local repeats, and observances. Repeating results show the next occurrence when available or the most recent one in that range. Search matches observance titles in either Persian or English.
- **Two calendars in one grid.** Make **Persian (Solar Hijri)** or **Gregorian** primary, and show or hide the matching date in the other calendar. Browse months with the chevron buttons or use **keyboard navigation** while the popup is active: **Left / Right** arrows step day by day across months, **Up / Down** arrows move week by week in the same weekday column across months, and **Return / Enter** (or clicking the header date) jumps back to today.
- **Agenda at a glance.** Select any day to see its items, automatically sorted as **all-day events → timed events (by start time) → unchecked tasks → checked tasks**. Under each grid cell, a **blue dot** means there is an event and an **amber dot** means there is an unchecked task (days with both show both dots). Completing the last unchecked task hides the amber dot. Event rows and macOS Reminders display their real calendar/list colors.
- **Today, overdue, tomorrow, and overflow scrolling.** When viewing today, glance at **Tomorrow**’s agenda and expand **Overdue** to review older unchecked local tasks and macOS Reminders. Click any item to edit it, or click a task’s circle to check or uncheck it. When more than 9 items are visible, the agenda scrolls cleanly with a centered bottom indicator triangle that flips upward once you reach the end.
- **Year progress & countdown.** The header date, frosted countdown card, and progress bar follow your primary calendar—counting down to **Nowruz** in Persian mode or **January 1** in Gregorian mode. Pick from **20 countdown colors** and optionally enable **Dark countdown background** and **Dark month grid** independently under **Settings → Calendars → Date display**.
- **Holidays and observances.** Fixed Iranian solar holidays and observances are included for every Persian year. Confirmed official Iranian lunar holidays for **1404–1406** come from the University of Tehran Calendar Center, and earlier/future lunar dates fall back to labeled estimates (`Estimated` / `پیش‌بینی‌شده`) while preserving red holiday styling. Toggle occasion names, **National and cultural**, and **Religious** filters independently (hiding names keeps red day-off coloring). For Gregorian dates, enable **Follow Mac region**, **United States**, and/or **Canada** (covering 2026 U.S. federal and Canadian countrywide dates plus January 1, 2027).

## Plan tasks and events

![DalCalendar’s Persian task editor, with a date picker to its left and hour and minute choices below the time control](images/editor-mockup.png)

*Product mockup showing the date and time pickers together for comparison.*

| Feature | How to use it |
| --- | --- |
| **Tasks and events** | Switch between **Event** and **Task** in the charcoal rail, enter a subject (standard macOS shortcuts `⌘C`, `⌘V`, `⌘X`, `⌘A`, `⌘Z`, `⇧⌘Z`, and `⌘W` work in all fields), and choose **All day** or a specific start time for events. Click any existing item to edit or delete it. The removal confirmation follows the app’s language direction and shows the item name and its storage location. |
| **Date picker** | Click the full-date pill (showing day, month, and year) to choose a day in a glass popover anchored beside the button. |
| **Fast 24-hour time picker** | Click the **hour** or **minute** segment directly in the `HH:MM` pill to type a 24-hour time (`00:00`–`23:59`) with ASCII, Persian, or Arabic digits, press `:` to jump to minutes, let two hour digits auto-advance, or use **Up / Down** arrows to step. Click the blue chevron to pick from the **AM (`0–11`) / PM (`12–23`)** and 5-minute grid. |
| **Local reminders** | Turn on **Alert** for local (“On this Mac”) items. Tasks and all-day events alert at a chosen time of day; timed events alert at event time or 5, 15, 30, 60 minutes, or 1 day beforehand. Clicking a macOS notification opens the calendar directly on that day. If notifications are blocked in macOS, the editor shows a direct button to **Open Notification Settings**. |
| **Repeating items** | Choose **Daily**, **Weekly**, **Monthly**, or **Yearly**, with an optional inclusive **End date**. For local Monthly/Yearly series on shorter months, choose **Follow Settings**, **Last day**, or **Skip**. New repeating items can also be saved directly to macOS Calendar or Reminders as native recurring schedules. |
| **Series edits & completion** | Check off repeating local tasks one occurrence at a time. Editing or deleting a local series applies to **This occurrence**, **This and future occurrences**, or **Entire series**; recurring macOS Calendar events prompt for **This occurrence** or **This and future occurrences**. |

## Customize your menu bar, language, and time zone

Go to **Settings → General** and **Settings → Calendars**. The menu-bar preview updates live as you make changes.

- **Menu-bar date format (13 options) & optional time.** Choose day only, month and day, numeric `YYYY/MM/DD`, weekday and day, weekday with month and day, full date with weekday (e.g., **سه‌شنبه ۱۰ آذر ۱۴۰۵** / **Tue, Dec 1, 2026**), both calendars (`۱۰ آذر · Dec 1`), or USA (`MM/dd/yyyy`, `MM/dd`, `EEE, MMM d`), UK (`dd/MM/yyyy`), and Canada/ISO (`yyyy-MM-dd`, `MMM d, yyyy`) formats. With Persian primary, numeric month/day (`۰۸/۲۹`) is third and hyphenated year-month-day (`۱۴۰۵-۰۸-۲۹`) is fifth. Toggle **Show time in menu bar** to display the current time to the right of the date, and **Show AM/PM in menu bar** to switch between 12-hour (`5:06 AM`) and 24-hour (`17:30`) time.
- **Today’s agenda indicator (11 styles + Off).** The default **Blue and amber dots** shows blue for today’s events and amber for today’s unfinished tasks (stacked vertically when both exist; the amber dot hides once all tasks are completed and returns if you uncheck one). Other styles include **Blue dot**, **Amber dot**, **Hollow ring**, **Bell outline**, **Calendar dot**, **Check circle**, **Count badge**, **Flag**, **Calendar check**, and **Off**.
- **37 standard time zones.** Choose **Follow Mac** or pick from 37 IANA time zones (including **Tehran**, **UTC**, North/South America, Europe, Africa, Middle East/Asia, and Oceania) with live DST-aware UTC offsets. The active time zone drives Today, the menu-bar date, countdown, event times, and reminders.
- **Language, appearance, popup behavior, and startup.** Choose **Follow Mac**, **Persian (RTL)**, or **English (LTR)**; **Follow Mac**, **Light**, or **Dark** appearance; toggle **Keep popup open when clicking outside**; and enable **Open DalCalendar at login** under **Settings → General**.
- **Optional weather badge.** Under **Settings → Weather**, enable the compact left-header weather badge (off by default), pick a city using the live bilingual search bar (233 built-in cities plus online search), choose **°C / °F**, select from 5 free weather sources (**Open-Meteo**, **MET Norway**, **wttr.in**, **OpenWeatherMap**, and **WeatherAPI.com**), and set the refresh interval (**30 minutes** default). Whenever an app update is available, the update icon automatically replaces the weather badge.

## Desktop & Notification Center widgets

DalCalendar includes **31 native macOS widgets** across **Small**, **Medium**, **Large**, and **Extra Large** sizes for your desktop and Notification Center. Right-click your Mac’s desktop (or open Notification Center), choose **Edit Widgets…**, and search for **DalCalendar**.

### Included widgets

| Size | Widgets |
| --- | --- |
| **Small (16)** | **1. Today Glass Tile** (dual date, event/task counts, borderless header weather) · **2. Nowruz Countdown Ring** (circular year-progress gauge) · **3. Dual-Date Flip + Weather** (stacked Persian/Gregorian cards with weather & timezone) · **11. Tear-Off Calendar Poster** (classic Iranian desk calendar with centered day typography and optional weather strip) · **12. Focused Task Checklist** (interactive task checklist + quick add) · **13. Weather & Dual-Time Tile** (live weather + local time + configurable city clock) · **21. Mini Month Grid** (compact 7-column month grid) · **22. Next Event** (upcoming event spotlight + countdown) · **23. Holiday Countdown** (days until next holiday) · **24. Analog Clock** (configurable 233-city analog + digital dial) · **25. Quick Launchpad** (2×2 instant deep-link buttons) · **26. Seasons Wheel** (4-season Solar Hijri progress ring) · **27. Tri-Calendar** (Solar Hijri, Gregorian, and Islamic Hijri) · **28. Overdue Radar** (compact checkable overdue task list) · **29. Year Matrix** (12-month progress matrix) · **30. Weather & Day** (live weather + dual date) |
| **Medium (8)** | **4. Today + Live Agenda Split** (dual date + sorted events & checkable tasks) · **5. Compact Month Mini-Grid** (interactive month navigation, click today to return, Nowruz bar) · **6. Up Next & Nowruz Strip** (countdown bar, next timed event, top task) · **7. Holidays & Observances** (upcoming Iranian solar/lunar & regional dates) · **14. 7-Day Week Strip + Agenda** (week overview with dots + today’s agenda) · **15. World Clocks & Dual Date** (3 configurable world city clocks with live time difference) · **16. Seasons & Milestones** (4-season Solar/Gregorian progress + upcoming milestone countdowns) · **17. Quick Actions & Overdue** (2×2 launcher + overdue task triage) |
| **Large (5)** | **8. Full Dual-Calendar Month** (full-height Persian + Gregorian month grid with weather & Nowruz bar) · **9. Agenda Command Center** (paginated Today, Overdue, and Tomorrow agenda + quick actions) · **18. Dual-Month 60-Day Planner** (current and next months stacked) · **19. Daily Time-Blocking** (hourly timeline with live current-time indicator + tasks) · **Full Month (Crossed Days)** (dual-calendar month grid that crosses out past days and offers a quick add event button) |
| **Extra Large (2)** | **10. Panoramic Studio Board** (widescreen interactive month grid with circled today, agenda, weather, tomorrow, and next holiday) · **20. Year-at-a-Glance Board** (12-month Solar Hijri map + paginated daily agenda + upcoming occasions) |


![Widgets](images/widgets.png)

### Interactive controls & customization

- **Direct desktop interaction.** Check off tasks right on the desktop, browse months independently on each calendar widget (**#5** and **#10**), click today’s date on **#5** to jump back to the current month, page through busy agendas independently (**#9** and **#20**), or click quick actions to open DalCalendar directly to **New Event**, **New Task**, **Convert Date**, or a specific day.
- **Configurable world-clock cities (#13, #15, and #24).** Right-click **13. Weather & Dual-Time Tile**, **15. World Clocks & Dual Date**, or **24. Analog Clock** → **Edit Widget** to search and pick from all **233 built-in bilingual (English & Persian) cities**. Each placed widget saves its own cities independently across macOS restarts.
- **Customize widget style (`Settings → Widgets`).** Preview changes live across **Month**, **Agenda**, and **Poster** sample widgets and apply them across all 31 widgets:
  - **6 surface presets:** **System Glass**, **Midnight Ink**, **Obsidian**, **Accent Tint**, **Warm Sand**, and **Aurora**.
  - **Appearance & colors:** **Follow Mac / Light / Dark**, custom 20-color widget accent (or automatically match your Countdown color), **Holiday & weekend color** (**Classic Red**, **Soft Coral**, **Warm Gold**, **Match Accent**), and **Inner card contrast** (**Subtle**, **Balanced**, **High Contrast**).
  - **Content & sync:** Independently show or hide **event & task dots**, **secondary calendar dates**, **weather**, and **completed tasks**, plus one-click **Refresh Widgets** and **Reset Widget Style**. Account email addresses from synced calendars are automatically hidden on widgets for privacy.

## Convert a date

Open **Convert Date** from the menu-bar right-click menu. Type a date as **year/month/day** (using `/`, `-`, or `.` and ASCII, Persian, or Arabic digits) or click **Pick date**. Use **Swap** to reverse calendars while keeping the exact same day, then click **Copy** to copy the formatted result to your clipboard.

## Sync, back up, export, and updates

- **macOS Calendar & Reminders.** In **Settings → Data**, enable **macOS Calendar** and/or **macOS Reminders** to display items from any account configured in macOS *System Settings → Internet Accounts* (Google, iCloud, Exchange, subscribed calendars, etc.) live alongside your local agenda. Calendars and reminder lists are grouped by account with color dots and per-calendar visibility switches. Set default destinations for new events and tasks or choose a specific writable calendar/list per item in the editor. Read-only calendars remain protected. If an app update resets macOS privacy permissions, DalCalendar automatically re-requests access on launch and offers a one-click **Re-authorize** button (or a link to macOS Privacy settings if denied).
- **Back up and restore.** Use **Back Up…** to save your local (“On this Mac”) agenda and DalCalendar preferences to a formatted JSON file. **Choose File…** validates the backup and replaces only local items and settings—never modifying macOS Calendar or Reminders.
- **Export.** Export local (“On this Mac”) tasks as UTF-8 **CSV** (`Tasks.csv`) and local events as **ICS** (`Events.ics`, with Persian recurrence rules and exception dates) from **Settings → Data**.
- **Updates and About.** **Settings → Updates** checks GitHub Releases at launch and daily. When a newer release is found, DalCalendar shows a floating update prompt (with a built-in **View Release Notes** window and a **Don’t show again until the next update** checkbox), an update badge in the calendar header, and an amber dot next to **Update Available** in menus. Click **Check** anytime for a manual check with status and timestamp, or turn off **Check for updates**. **Settings → About** shows the installed version, build number, and credits.


## License

This project is licensed under the [MIT License](LICENSE).
