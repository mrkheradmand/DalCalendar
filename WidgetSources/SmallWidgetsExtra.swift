import AppIntents
import SwiftUI
import WidgetKit

private enum SmallExtraPalette {
    static func emerald(_ theme: WidgetTheme) -> Color {
        theme.isMonochrome ? .primary : Color(.sRGB, red: 0.12, green: 0.62, blue: 0.45)
    }

    static func summerGold(_ theme: WidgetTheme) -> Color {
        theme.isMonochrome ? .primary : Color(.sRGB, red: 0.94, green: 0.64, blue: 0.12)
    }

    static func autumnAmber(_ theme: WidgetTheme) -> Color {
        theme.isMonochrome ? .primary : Color(.sRGB, red: 0.80, green: 0.40, blue: 0.14)
    }
}

// MARK: - #21 Mini Month Grid (.systemSmall)
struct MiniMonthGridSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 12) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let activeMonth = today.parts(primary).month ?? 1
            let headers = primary == .persian
                ? ["ج", "پ", "چ", "س", "د", "ی", "ش"]
                : ["S", "M", "T", "W", "T", "F", "S"]
            let raw = today.grid(primary)
            let weekRows: [[CivilDay]] = stride(from: 0, to: raw.count, by: 7).map { idx in
                let slice = Array(raw[idx..<min(idx + 7, raw.count)])
                return primary == .persian ? slice.reversed() : slice
            }
            let isSixRow = weekRows.count >= 6
            let rowSpacing: CGFloat = isSixRow ? 1 : 2.5
            let cellHeight: CGFloat = isSixRow ? 13.5 : 16
            let fontSize: CGFloat = isSixRow ? 8.5 : 9
            let circleSize: CGFloat = isSixRow ? 14 : 16

            VStack(spacing: 4) {
                HStack(spacing: 4) {
                    Text(WidgetDateHelper.monthYearTitle(today, kind: primary))
                        .font(WidgetFont.bold(11.5))
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 4)
                    Text(WidgetDateHelper.dayString(today, kind: primary, fa: fa))
                        .font(WidgetFont.bold(9))
                        .monospacedDigit()
                        .foregroundStyle(.white)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 1)
                        .background(Capsule().fill(theme.accentBar))
                        .widgetAccentable()
                        .fixedSize()
                }

                VStack(spacing: rowSpacing) {
                    HStack(spacing: 0) {
                        ForEach(Array(headers.enumerated()), id: \.offset) { idx, label in
                            let isWknd = primary == .persian && idx == 0
                            Text(label)
                                .font(WidgetFont.bold(8))
                                .foregroundStyle(isWknd ? theme.holiday.opacity(0.85) : .secondary)
                                .frame(maxWidth: .infinity)
                        }
                    }

                    ForEach(Array(weekRows.enumerated()), id: \.offset) { _, row in
                        HStack(spacing: 0) {
                            ForEach(row, id: \.self) { day in
                                let inMonth = day.parts(primary).month == activeMonth
                                let isToday = day == today
                                let isHol = WidgetDateHelper.isDayHoliday(day, snapshot: entry.snapshot)
                                let dNum = day.parts(primary).day ?? 1
                                let dText = primary == .persian ? digits(dNum) : String(dNum)

                                ZStack {
                                    if isToday {
                                        Circle()
                                            .fill(theme.accentBar)
                                            .frame(width: circleSize, height: circleSize)
                                            .widgetAccentable()
                                    }
                                    Text(dText)
                                        .font(isToday ? WidgetFont.bold(fontSize) : WidgetFont.regular(fontSize))
                                        .monospacedDigit()
                                        .foregroundStyle(
                                            isToday ? AnyShapeStyle(Color.white)
                                                : !inMonth ? AnyShapeStyle(.quaternary)
                                                : isHol ? AnyShapeStyle(theme.holiday)
                                                : AnyShapeStyle(.primary)
                                        )
                                        .lineLimit(1)
                                }
                                .frame(maxWidth: .infinity, minHeight: cellHeight)
                            }
                        }
                    }
                }
                .environment(\.layoutDirection, .leftToRight)
            }
        }
    }
}

// MARK: - #22 Next Event Spotlight (.systemSmall)
struct NextEventSpotlightSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 13) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let now = entry.date
            let todayEvents = entry.snapshot.events(on: today)
            let tomorrowEvents = entry.snapshot.events(on: today.adding(1))

            let upcomingTimed = todayEvents.first { ev in
                guard let start = ev.start else { return false }
                return start > now
            }
            let ongoingTimed = todayEvents.first { ev in
                guard let start = ev.start else { return false }
                let end = start.addingTimeInterval(max(1800, ev.duration ?? 3600))
                return start <= now && end > now
            }
            let allDayToday = todayEvents.first { $0.start == nil }
            let tomorrowFirst = tomorrowEvents.first
            let spotlight = upcomingTimed ?? ongoingTimed ?? allDayToday ?? tomorrowFirst
            let isTomorrowSpotlight = upcomingTimed == nil && ongoingTimed == nil && allDayToday == nil && tomorrowFirst != nil

            let badgeText: String? = {
                guard let ev = spotlight else { return nil }
                if isTomorrowSpotlight { return fa ? "فردا" : "Tomorrow" }
                guard let start = ev.start else { return fa ? "تمام‌روز" : "All day" }
                if start <= now { return fa ? "هم‌اکنون" : "Now" }
                let mins = max(1, Int((start.timeIntervalSince(now) / 60.0).rounded()))
                if mins < 60 {
                    return fa ? "در \(digits(mins)) دقیقه" : "in \(mins)m"
                }
                let hrs = max(1, mins / 60)
                return fa ? "در \(digits(hrs)) ساعت" : "in \(hrs)h"
            }()

            let remainingToday = max(0, todayEvents.count - (spotlight != nil && !isTomorrowSpotlight ? 1 : 0))
            let footerCountText: String = {
                if todayEvents.isEmpty {
                    return fa ? "۰ رویداد امروز" : "No events today"
                }
                if remainingToday > 0 {
                    return fa ? "\(digits(remainingToday)) رویداد دیگر امروز" : "\(remainingToday) more today"
                }
                return fa ? "تنها رویداد امروز" : "Only event today"
            }()

            VStack(alignment: .leading, spacing: 7) {
                HStack(spacing: 5) {
                    Circle().fill(theme.eventDot).frame(width: 7, height: 7)
                    Text(fa ? "رویداد بعدی" : "Next Event")
                        .font(WidgetFont.bold(10))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    if let badgeText {
                        Text(badgeText)
                            .font(WidgetFont.bold(8.5))
                            .lineLimit(1)
                            .fixedSize()
                            .foregroundStyle(theme.eventDot)
                            .padding(.horizontal, 7)
                            .padding(.vertical, 2)
                            .background(Capsule().fill(theme.eventDot.opacity(0.12)))
                    }
                }

                WidgetCard(theme: theme, cornerRadius: 12, paddingH: 9, paddingV: 8) {
                    if let ev = spotlight {
                        let barColor = theme.isMonochrome ? Color.primary : ev.accentColor
                        let timeText: String = {
                            guard let start = ev.start else { return fa ? "تمام‌روز" : "All day" }
                            let s = WidgetDateHelper.clockString(start, zone: entry.snapshot.timeZone, fa: fa)
                            let e = WidgetDateHelper.clockString(
                                start.addingTimeInterval(max(1800, ev.duration ?? 3600)),
                                zone: entry.snapshot.timeZone,
                                fa: fa
                            )
                            return "\(s) – \(e)"
                        }()
                        HStack(spacing: 7) {
                            RoundedRectangle(cornerRadius: 2, style: .continuous)
                                .fill(barColor)
                                .frame(width: 3.5)
                            VStack(alignment: .leading, spacing: 3) {
                                Text(ev.title)
                                    .font(WidgetFont.bold(11.5))
                                    .lineLimit(2)
                                    .truncationMode(.tail)
                                    .fixedSize(horizontal: false, vertical: true)
                                Text(timeText)
                                    .font(WidgetFont.regular(10))
                                    .monospacedDigit()
                                    .foregroundStyle(.secondary)
                                    .lineLimit(1)
                                    .environment(\.layoutDirection, .leftToRight)
                            }
                            Spacer(minLength: 0)
                        }
                    } else {
                        VStack(spacing: 3) {
                            Image(systemName: "calendar.badge.checkmark")
                                .font(.system(size: 16, weight: .semibold))
                                .foregroundStyle(theme.accent)
                            Text(fa ? "رویدادی در پیش نیست" : "No upcoming events")
                                .font(WidgetFont.regular(10))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                    }
                }
                .frame(maxHeight: .infinity)

                HStack(spacing: 4) {
                    Text(footerCountText)
                        .font(WidgetFont.regular(9.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 4)
                    Text(WidgetDateHelper.dayMonthShort(today, kind: primary))
                        .font(WidgetFont.bold(9.5))
                        .foregroundStyle(theme.accent)
                        .lineLimit(1)
                        .fixedSize()
                }
            }
        }
    }
}

// MARK: - #23 Next Holiday Countdown (.systemSmall)
struct HolidayCountdownSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 13) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let nextHol = WidgetDateHelper.upcomingHolidays(from: today, snapshot: entry.snapshot, limit: 1).first

            VStack(spacing: 5) {
                HStack(spacing: 4) {
                    Text(fa ? "مناسبت بعدی" : "Next Holiday")
                        .font(WidgetFont.bold(10))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    if let nextHol {
                        Text(nextHol.badge)
                            .font(WidgetFont.bold(8.5))
                            .foregroundStyle(theme.holiday)
                            .lineLimit(1)
                            .fixedSize()
                            .padding(.horizontal, 6)
                            .padding(.vertical, 1.5)
                            .background(Capsule().fill(theme.holiday.opacity(0.13)))
                    }
                }

                Spacer(minLength: 0)

                if let nextHol {
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Text(WidgetDateHelper.num(nextHol.daysAway, fa: fa))
                            .font(WidgetFont.bold(42))
                            .monospacedDigit()
                            .foregroundStyle(theme.holiday)
                            .padding(.top, -10)
                            .padding(.bottom, -16)
                            .lineLimit(1)
                        Text(fa ? "روز" : (nextHol.daysAway == 1 ? "day" : "days"))
                            .font(WidgetFont.bold(14))
                            .foregroundStyle(theme.holiday.opacity(0.85))
                    }

                    Text(nextHol.title)
                        .font(WidgetFont.bold(13))
                        .multilineTextAlignment(.center)
                        .lineLimit(2)
                        .minimumScaleFactor(0.78)
                        .truncationMode(.tail)
                } else {
                    Text("—")
                        .font(WidgetFont.bold(32))
                        .foregroundStyle(theme.holiday)
                    Text(fa ? "مناسبتی یافت نشد" : "No upcoming dates")
                        .font(WidgetFont.regular(10))
                        .foregroundStyle(.secondary)
                }

                Spacer(minLength: 0)

                Divider().overlay(theme.divider)

                if let nextHol {
                    let sec: Calendar.Identifier = primary == .persian ? .gregorian : .persian
                    HStack(spacing: 4) {
                        Text(WidgetDateHelper.dayMonthYearTitle(nextHol.day, kind: primary))
                            .font(WidgetFont.regular(9.5))
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                            .truncationMode(.tail)
                        Spacer(minLength: 4)
                        if entry.snapshot.secondary && entry.snapshot.style.showSecondaryDates {
                            Text(WidgetDateHelper.dayMonthShort(nextHol.day, kind: sec))
                                .font(WidgetFont.regular(9.5))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                                .fixedSize()
                                .environment(\.layoutDirection, sec == .gregorian ? .leftToRight : .rightToLeft)
                        }
                    }
                }
            }
        }
    }
}

// MARK: - #24 Analog + Digital City Clock (.systemSmall)
struct AnalogClockSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 12) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let city = entry.analogClockCity
            let zone = city.timeZone
            let comps = CivilDay.calendar(.gregorian, zone).dateComponents([.hour, .minute, .second], from: entry.date)
            let hour = Double(comps.hour ?? 0)
            let minute = Double(comps.minute ?? 0)
            let second = Double(comps.second ?? 0)
            let hourAngle = (hour.truncatingRemainder(dividingBy: 12) + minute / 60.0) * 30.0
            let minuteAngle = minute * 6.0
            let secondAngle = second * 6.0

            VStack(spacing: 5) {
                HStack(spacing: 4) {
                    Text(city.name(fa: fa))
                        .font(WidgetFont.bold(10.5))
                        .foregroundStyle(theme.accent)
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 4)
                    Text(WidgetDateHelper.dayMonthShort(today, kind: primary))
                        .font(WidgetFont.regular(9.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .fixedSize()
                }

                ZStack {
                    Circle()
                        .fill(theme.cardFill)
                        .overlay(Circle().strokeBorder(theme.cardStroke, lineWidth: 1))
                        .frame(width: 84, height: 84)

                    ForEach(0..<12, id: \.self) { i in
                        let isMajor = i % 3 == 0
                        Rectangle()
                            .fill(isMajor ? Color.primary.opacity(0.65) : Color.secondary.opacity(0.40))
                            .frame(width: isMajor ? 1.8 : 1, height: isMajor ? 6 : 3.5)
                            .offset(y: -35)
                            .rotationEffect(.degrees(Double(i) * 30))
                    }

                    RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                        .fill(Color.primary)
                        .frame(width: 2.8, height: 22)
                        .offset(y: -9)
                        .rotationEffect(.degrees(hourAngle))

                    RoundedRectangle(cornerRadius: 1.2, style: .continuous)
                        .fill(Color.primary)
                        .frame(width: 2, height: 31)
                        .offset(y: -13)
                        .rotationEffect(.degrees(minuteAngle))

                    RoundedRectangle(cornerRadius: 0.75, style: .continuous)
                        .fill(theme.holiday)
                        .frame(width: 1.2, height: 33)
                        .offset(y: -12)
                        .rotationEffect(.degrees(secondAngle))

                    Circle()
                        .fill(theme.holiday)
                        .frame(width: 5.5, height: 5.5)
                }

                HStack(spacing: 4) {
                    Text(WidgetDateHelper.clockString(entry.date, zone: zone, fa: fa))
                        .font(WidgetFont.bold(12))
                        .monospacedDigit()
                        .lineLimit(1)
                        .fixedSize()
                        .environment(\.layoutDirection, .leftToRight)
                    Spacer(minLength: 4)
                    Text(WidgetDateHelper.utcOffset(zone, at: entry.date))
                        .font(.system(size: 8.5, weight: .medium, design: .monospaced))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .fixedSize()
                        .environment(\.layoutDirection, .leftToRight)
                }
            }
        }
    }
}

// MARK: - #25 Quick Launchpad 2x2 (.systemSmall)
struct QuickLaunchpadSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 12) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let emerald = SmallExtraPalette.emerald(theme)

            VStack(spacing: 7) {
                HStack(spacing: 7) {
                    tileButton(
                        icon: "plus.circle.fill",
                        color: theme.eventDot,
                        title: fa ? "رویداد" : "Event",
                        url: WidgetDeepLink.newItem(.event, today).url,
                        theme: theme
                    )
                    tileButton(
                        icon: "checkmark.circle.fill",
                        color: theme.taskDot,
                        title: fa ? "کار جدید" : "New Task",
                        url: WidgetDeepLink.newItem(.task, today).url,
                        theme: theme
                    )
                }
                HStack(spacing: 7) {
                    tileButton(
                        icon: "calendar",
                        color: theme.accent,
                        title: WidgetDateHelper.dayMonthShort(today, kind: primary),
                        url: WidgetDeepLink.today.url,
                        theme: theme
                    )
                    tileButton(
                        icon: "arrow.left.arrow.right",
                        color: emerald,
                        title: fa ? "تبدیل تاریخ" : "Convert",
                        url: WidgetDeepLink.convert(today).url,
                        theme: theme
                    )
                }
            }
        }
    }

    private func tileButton(icon: String, color: Color, title: String, url: URL, theme: WidgetTheme) -> some View {
        Link(destination: url) {
            WidgetCard(theme: theme, cornerRadius: 13, paddingH: 4, paddingV: 6) {
                VStack(spacing: 4) {
                    Image(systemName: icon)
                        .font(.system(size: 19, weight: .semibold))
                        .foregroundStyle(color)
                    Text(title)
                        .font(WidgetFont.bold(10))
                        .lineLimit(1)
                        .truncationMode(.tail)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .buttonStyle(.plain)
    }
}

// MARK: - #26 Persian Seasons Wheel (.systemSmall)
struct SeasonsWheelSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 13) { theme in
            let today = entry.today
            let fa = entry.fa
            let season = WidgetDateHelper.season(for: today, primary: entry.primary, fa: fa)
            let activeIdx = season.segments.firstIndex(where: \.active) ?? 0
            let seasonColors: [Color] = [
                SmallExtraPalette.emerald(theme),
                SmallExtraPalette.summerGold(theme),
                SmallExtraPalette.autumnAmber(theme),
                theme.accentBar
            ]
            let activeColor = seasonColors[activeIdx]
            let daysLeft = max(1, season.seasonLength - season.dayInSeason + 1)
            let nextSeasonName = season.segments[(activeIdx + 1) % 4].name

            VStack(spacing: 5) {
                HStack(spacing: 4) {
                    Label(season.currentName, systemImage: season.symbol)
                        .font(WidgetFont.bold(12))
                        .foregroundStyle(activeColor)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    Text(WidgetDateHelper.num(season.yearNumber, fa: fa))
                        .font(WidgetFont.regular(10))
                        .monospacedDigit()
                        .foregroundStyle(.secondary)
                        .fixedSize()
                }

                Spacer(minLength: 0)

                ZStack {
                    ForEach(0..<4, id: \.self) { idx in
                        let segStart = Double(idx) * 0.25 + 0.025
                        let segSpan = 0.20
                        let segEnd = segStart + segSpan * season.segments[idx].fraction

                        Circle()
                            .trim(from: segStart, to: segStart + segSpan)
                            .stroke(theme.pillFill, style: StrokeStyle(lineWidth: 7.5, lineCap: .round))
                            .rotationEffect(.degrees(-90))

                        if season.segments[idx].fraction > 0 {
                            Circle()
                                .trim(from: segStart, to: segEnd)
                                .stroke(seasonColors[idx], style: StrokeStyle(lineWidth: 7.5, lineCap: .round))
                                .rotationEffect(.degrees(-90))
                        }
                    }

                    VStack(spacing: -4) {
                        Text(WidgetDateHelper.num(season.dayInSeason, fa: fa))
                            .font(WidgetFont.bold(22))
                            .monospacedDigit()
                            .padding(.top, -4)
                            .padding(.bottom, -6)
                        Text(fa ? "از \(digits(season.seasonLength)) روز" : "of \(season.seasonLength)d")
                            .font(WidgetFont.regular(8.5))
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                }
                .frame(width: 78, height: 78)

                Spacer(minLength: 0)

                Text(fa
                     ? "\(digits(daysLeft)) روز تا \(nextSeasonName)"
                     : "\(daysLeft)d to \(nextSeasonName)")
                    .font(WidgetFont.bold(9.5))
                    .foregroundStyle(theme.accent)
                    .lineLimit(1)
                    .truncationMode(.tail)
            }
        }
    }
}

// MARK: - #27 Tri-Calendar Card (.systemSmall)
struct TriCalendarSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 12) { theme in
            let today = entry.today
            let fa = entry.fa
            let emerald = SmallExtraPalette.emerald(theme)

            VStack(spacing: 5) {
                HStack(spacing: 4) {
                    Text(fa ? "سه‌تقویمی" : "Tri-Calendar")
                        .font(WidgetFont.bold(10.5))
                        .foregroundStyle(theme.accent)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    Text(WidgetDateHelper.weekdayName(today, fa: fa))
                        .font(WidgetFont.regular(9.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .fixedSize()
                }

                calRow(
                    tag: fa ? "خورشیدی" : "Solar Hijri",
                    value: WidgetDateHelper.dayMonthYearTitle(today, kind: .persian),
                    dotColor: theme.accent,
                    ltr: false,
                    fa: fa,
                    theme: theme
                )
                calRow(
                    tag: fa ? "میلادی" : "Gregorian",
                    value: WidgetDateHelper.dayMonthYearTitle(today, kind: .gregorian),
                    dotColor: theme.eventDot,
                    ltr: true,
                    fa: fa,
                    theme: theme
                )
                calRow(
                    tag: fa ? "قمری" : "Islamic Hijri",
                    value: WidgetDateHelper.hijriDateTitle(today, fa: fa),
                    dotColor: emerald,
                    ltr: !fa,
                    fa: fa,
                    theme: theme
                )
            }
        }
    }

    private func calRow(
        tag: String,
        value: String,
        dotColor: Color,
        ltr: Bool,
        fa: Bool,
        theme: WidgetTheme
    ) -> some View {
        WidgetCard(theme: theme, cornerRadius: 9, paddingH: 8, paddingV: 4) {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 4) {
                    Circle().fill(dotColor).frame(width: 5, height: 5)
                    Text(tag)
                        .font(WidgetFont.regular(8))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                    Spacer(minLength: 0)
                }
                Text(value)
                    .font(WidgetFont.bold(10))
                    .lineLimit(1)
                    .truncationMode(.tail)
                    .frame(maxWidth: .infinity, alignment: ltr ? (fa ? .trailing : .leading) : .leading)
                    .environment(\.layoutDirection, ltr ? .leftToRight : .rightToLeft)
            }
        }
        .frame(maxHeight: .infinity)
    }
}

// MARK: - #28 Overdue Radar (.systemSmall)
struct OverdueRadarSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 12) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let overdueAll = entry.snapshot.overdue.filter { !$0.done }
            let visible = Array(overdueAll.prefix(2))
            let emerald = SmallExtraPalette.emerald(theme)

            VStack(alignment: .leading, spacing: 6) {
                HStack(spacing: 4) {
                    Text(fa ? "کارهای معوقه" : "Overdue")
                        .font(WidgetFont.bold(11))
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    if overdueAll.isEmpty {
                        Image(systemName: "checkmark")
                            .font(.system(size: 10, weight: .bold))
                            .foregroundStyle(.white)
                            .frame(width: 20, height: 20)
                            .background(Circle().fill(emerald))
                    } else {
                        Text(WidgetDateHelper.num(overdueAll.count, fa: fa))
                            .font(WidgetFont.bold(10.5))
                            .monospacedDigit()
                            .foregroundStyle(.white)
                            .frame(width: 20, height: 20)
                            .background(Circle().fill(theme.taskDot))
                    }
                }

                WidgetCard(theme: theme, cornerRadius: 11, paddingH: 8, paddingV: 7) {
                    if visible.isEmpty {
                        VStack(spacing: 4) {
                            Image(systemName: "checkmark.seal.fill")
                                .font(.system(size: 18, weight: .semibold))
                                .foregroundStyle(emerald)
                            Text(fa ? "همه کارها به‌روز است" : "All caught up")
                                .font(WidgetFont.regular(10))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                    } else {
                        VStack(alignment: .leading, spacing: 6) {
                            ForEach(Array(visible.enumerated()), id: \.element.id) { idx, item in
                                if idx > 0 {
                                    Divider().overlay(theme.divider)
                                }
                                overdueRow(item, today: today, fa: fa, theme: theme)
                            }
                            Spacer(minLength: 0)
                        }
                        .frame(maxHeight: .infinity)
                    }
                }
                .frame(maxHeight: .infinity)

                HStack(spacing: 4) {
                    let hint: String = {
                        if overdueAll.count > 2 {
                            return fa
                                ? "+\(digits(overdueAll.count - 2)) مورد دیگر"
                                : "+\(overdueAll.count - 2) more"
                        }
                        if visible.isEmpty {
                            return fa ? "عالی!" : "Nice!"
                        }
                        return fa ? "تیک بزنید تا انجام شود" : "Tap circle to finish"
                    }()
                    Text(hint)
                        .font(WidgetFont.regular(8.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 4)
                    Text(WidgetDateHelper.dayMonthShort(today, kind: primary))
                        .font(WidgetFont.bold(8.5))
                        .foregroundStyle(theme.accent)
                        .lineLimit(1)
                        .fixedSize()
                }
            }
        }
    }

    private func overdueRow(_ item: WidgetAgendaItem, today: CivilDay, fa: Bool, theme: WidgetTheme) -> some View {
        let refDay = item.occurrenceDay ?? item.day
        let daysLate = max(1, Int(round(today.noon.timeIntervalSince(refDay.noon) / 86400.0)))
        return HStack(spacing: 6) {
            Button(intent: ToggleWidgetTaskIntent(item: item)) {
                Image(systemName: "circle")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(theme.taskDot)
            }
            .buttonStyle(.plain)
            .fixedSize()

            VStack(alignment: .leading, spacing: 0) {
                Text(item.title)
                    .font(WidgetFont.regular(9.5))
                    .lineLimit(1)
                    .truncationMode(.tail)
                Text(fa ? "\(digits(daysLate)) روز تأخیر" : "\(daysLate)d overdue")
                    .font(WidgetFont.regular(8))
                    .foregroundStyle(theme.holiday.opacity(0.85))
                    .lineLimit(1)
            }
            Spacer(minLength: 0)
        }
    }
}

// MARK: - #29 Year Matrix & Progress (.systemSmall)
struct YearMatrixSmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 13) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let progress = today.yearProgress(primary)
            let pct = Int((progress.fraction * 100).rounded())
            let parts = today.parts(primary)
            let year = parts.year ?? 1405
            let currentMonth = max(1, min(12, parts.month ?? 1))
            let ordinal = CivilDay.calendar(primary).ordinality(of: .day, in: .year, for: today.noon) ?? 1
            let months: [String] = primary == .persian
                ? ["فرو", "ارد", "خرد", "تیر", "مرد", "شهر", "مهر", "آبا", "آذر", "دی", "بهم", "اسف"]
                : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            let fullMonthName = primary == .persian ? persianMonths[currentMonth - 1] : westernMonths[currentMonth - 1]
            let yearLabel = primary == .persian
                ? (fa ? "سال \(digits(year))" : "Year \(year)")
                : (fa ? "سال \(digits(year))" : "\(year)")
            let countdownText = primary == .persian
                ? (fa ? "\(digits(progress.remaining)) روز تا نوروز" : "\(progress.remaining)d to Nowruz")
                : (fa ? "\(digits(progress.remaining)) روز تا سال نو" : "\(progress.remaining)d to Jan 1")

            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text("\(WidgetDateHelper.num(pct, fa: fa))\(fa ? "٪" : "%")")
                        .font(WidgetFont.bold(28))
                        .monospacedDigit()
                        .foregroundStyle(theme.accent)
                        .padding(.top, -6)
                        .padding(.bottom, -10)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    VStack(alignment: .trailing, spacing: 0) {
                        Text(yearLabel)
                            .font(WidgetFont.bold(10))
                            .lineLimit(1)
                        Text(fa ? "روز \(digits(ordinal))" : "Day \(ordinal)")
                            .font(WidgetFont.regular(8.5))
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                }

                WidgetCard(theme: theme, cornerRadius: 10, paddingH: 7, paddingV: 6) {
                    VStack(spacing: 4) {
                        ForEach(0..<3, id: \.self) { r in
                            HStack(spacing: 4) {
                                ForEach(0..<4, id: \.self) { c in
                                    let m = r * 4 + c + 1
                                    let done = m < currentMonth
                                    let current = m == currentMonth
                                    Text(months[m - 1])
                                        .font(current ? WidgetFont.bold(8) : WidgetFont.regular(7.5))
                                        .foregroundStyle(done || current ? Color.white : Color.secondary)
                                        .lineLimit(1)
                                        .frame(maxWidth: .infinity, minHeight: 15)
                                        .background(
                                            RoundedRectangle(cornerRadius: 4, style: .continuous)
                                                .fill(
                                                    current ? theme.eventDot
                                                        : (done ? theme.accentBar : theme.pillFill)
                                                )
                                        )
                                }
                            }
                        }
                    }
                }

                HStack(spacing: 4) {
                    Text(countdownText)
                        .font(WidgetFont.bold(9))
                        .foregroundStyle(theme.accent)
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 4)
                    Text(fullMonthName)
                        .font(WidgetFont.regular(9))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .fixedSize()
                }
            }
        }
    }
}

// MARK: - #30 Weather & Day Spotlight (.systemSmall)
struct WeatherDaySmallView: View {
    let entry: DalWidgetEntry

    var body: some View {
        WidgetContainerShell(entry: entry, deepLink: .today, padding: 13) { theme in
            let today = entry.today
            let fa = entry.fa
            let primary = entry.primary
            let weather = entry.snapshot.style.showWeather ? entry.snapshot.weather : nil
            let sec: Calendar.Identifier = primary == .persian ? .gregorian : .persian
            let dayPillText = "\(WidgetDateHelper.weekdayName(today, fa: fa, short: !fa)) \(WidgetDateHelper.dayMonthShort(today, kind: primary))"

            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .top, spacing: 6) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(weather?.shortTemperature(persian: fa) ?? "—")
                            .font(WidgetFont.bold(36))
                            .monospacedDigit()
                            .padding(.top, -8)
                            .padding(.bottom, -12)
                            .lineLimit(1)
                        Text(weather?.conditionTitle(persian: fa) ?? (fa ? "هواشناسی غیرفعال" : "Weather off"))
                            .font(WidgetFont.bold(10.5))
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                            .truncationMode(.tail)
                    }
                    Spacer(minLength: 4)
                    ZStack {
                        Circle()
                            .fill(theme.isMonochrome ? Color.primary.opacity(0.10) : Color.orange.opacity(0.16))
                            .frame(width: 40, height: 40)
                        Image(systemName: weather?.symbolName ?? "cloud.sun.fill")
                            .font(.system(size: 20, weight: .semibold))
                            .foregroundStyle(theme.isMonochrome ? Color.primary : Color.orange)
                    }
                }

                HStack(spacing: 4) {
                    Image(systemName: "location.fill")
                        .font(.system(size: 8.5))
                        .foregroundStyle(theme.accent)
                    Text(weather?.cityName(persian: fa) ?? (fa ? "تنظیمات ← آب‌وهوا" : "Settings → Weather"))
                        .font(WidgetFont.bold(10.5))
                        .lineLimit(1)
                        .truncationMode(.tail)
                    Spacer(minLength: 4)
                    if let weather {
                        Text(weather.useFahrenheit ? "°F" : "°C")
                            .font(WidgetFont.regular(9.5))
                            .foregroundStyle(.secondary)
                            .fixedSize()
                    }
                }

                Spacer(minLength: 0)

                WidgetCard(theme: theme, cornerRadius: 10, paddingH: 8, paddingV: 5) {
                    HStack(spacing: 4) {
                        Text(dayPillText)
                            .font(WidgetFont.bold(9.5))
                            .lineLimit(1)
                            .truncationMode(.tail)
                        Spacer(minLength: 4)
                        if entry.snapshot.secondary && entry.snapshot.style.showSecondaryDates {
                            Text(WidgetDateHelper.dayMonthShort(today, kind: sec))
                                .font(WidgetFont.regular(9))
                                .foregroundStyle(.secondary)
                                .lineLimit(1)
                                .fixedSize()
                                .environment(\.layoutDirection, sec == .gregorian ? .leftToRight : .rightToLeft)
                        }
                    }
                }
            }
        }
    }
}
