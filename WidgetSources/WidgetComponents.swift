import AppIntents
import Foundation
import SwiftUI
import WidgetKit

enum WidgetFont {
    static func regular(_ size: CGFloat) -> Font {
        .custom("Vazirmatn-Regular", size: size)
    }

    static func bold(_ size: CGFloat) -> Font {
        .custom("Vazirmatn-Bold", size: size)
    }
}

struct WidgetTheme {
    let scheme: ColorScheme
    let renderingMode: WidgetRenderingMode
    let countdownColor: CountdownColor
    let style: WidgetStyleConfig

    var isMonochrome: Bool {
        renderingMode != .fullColor
    }

    var accent: Color {
        style.accentColor(scheme: scheme, fallback: countdownColor, isMonochrome: isMonochrome)
    }

    var accentBar: Color {
        style.accentBarColor(scheme: scheme, fallback: countdownColor, isMonochrome: isMonochrome)
    }

    var cardFill: Color {
        style.cardFill(scheme: scheme, fallback: countdownColor, isMonochrome: isMonochrome)
    }

    var cardStroke: Color {
        style.cardStroke(scheme: scheme, fallback: countdownColor, isMonochrome: isMonochrome)
    }

    var pillFill: Color {
        style.pillFill(scheme: scheme, isMonochrome: isMonochrome)
    }

    var divider: Color {
        style.dividerColor(scheme: scheme, isMonochrome: isMonochrome)
    }

    var holiday: Color {
        style.holidayColor(scheme: scheme, fallback: countdownColor, isMonochrome: isMonochrome)
    }

    var eventDot: Color {
        isMonochrome ? .primary : Color(.sRGB, red: 0.0, green: 0.53, blue: 1.0)
    }

    var taskDot: Color {
        isMonochrome ? .secondary : Color(.sRGB, red: 1.0, green: 0.68, blue: 0.14)
    }

    var overdueTint: Color {
        isMonochrome ? .primary : Color(.sRGB, red: 0.85, green: 0.47, blue: 0.02)
    }

    var todayRingFill: Color {
        if isMonochrome { return .primary.opacity(0.18) }
        return scheme == .dark
            ? Color(.sRGB, red: 0.98, green: 0.83, blue: 0.40, opacity: 0.28)
            : Color(.sRGB, red: 0.98, green: 0.83, blue: 0.40, opacity: 0.65)
    }

    var todayRingStroke: Color {
        if isMonochrome { return .primary.opacity(0.85) }
        return Color(.sRGB, red: 0.88, green: 0.65, blue: 0.10)
    }
}

struct WidgetCard<Content: View>: View {
    let theme: WidgetTheme
    var cornerRadius: CGFloat = 12
    var paddingH: CGFloat = 9
    var paddingV: CGFloat = 7
    var accentBorder: Color? = nil
    @ViewBuilder let content: () -> Content

    var body: some View {
        content()
            .padding(.horizontal, paddingH)
            .padding(.vertical, paddingV)
            .background(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .fill(theme.cardFill)
            )
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(accentBorder ?? theme.cardStroke, lineWidth: accentBorder == nil ? 0.75 : 1.25)
            )
    }
}

enum WidgetDateHelper {
    private static let enShortWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    private static let enFullWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    private static let enFullMonths = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ]

    static func num(_ value: Int, fa: Bool) -> String {
        fa ? digits(value) : String(value)
    }

    static func dayString(_ day: CivilDay, kind: Calendar.Identifier, fa: Bool) -> String {
        let d = day.parts(kind).day ?? 1
        return kind == .persian ? digits(d) : num(d, fa: fa && kind == .persian)
    }

    static func weekdayName(_ day: CivilDay, fa: Bool, short: Bool = false) -> String {
        let wd = day.parts(.gregorian).weekday ?? 1
        let idx = max(0, min(6, wd - 1))
        if fa { return persianWeek[idx] }
        return short ? enShortWeek[idx] : enFullWeek[idx]
    }

    static func monthYearTitle(_ day: CivilDay, kind: Calendar.Identifier) -> String {
        let p = day.parts(kind)
        let m = max(1, min(12, p.month ?? 1))
        let y = p.year ?? 2026
        if kind == .persian {
            return "\(persianMonths[m - 1]) \(digits(y))"
        }
        return "\(enFullMonths[m - 1]) \(y)"
    }

    static func dayMonthYearTitle(_ day: CivilDay, kind: Calendar.Identifier) -> String {
        let p = day.parts(kind)
        let m = max(1, min(12, p.month ?? 1))
        let d = p.day ?? 1
        let y = p.year ?? 2026
        if kind == .persian {
            return "\(digits(d)) \(persianMonths[m - 1]) \(digits(y))"
        }
        return "\(westernMonths[m - 1]) \(d), \(y)"
    }

    static func dayMonthShort(_ day: CivilDay, kind: Calendar.Identifier) -> String {
        let p = day.parts(kind)
        let m = max(1, min(12, p.month ?? 1))
        let d = p.day ?? 1
        if kind == .persian {
            return "\(digits(d)) \(persianMonths[m - 1])"
        }
        return "\(westernMonths[m - 1]) \(d)"
    }

    static func fullHeaderDate(_ day: CivilDay, kind: Calendar.Identifier, fa: Bool) -> String {
        if kind == .persian {
            return "\(weekdayName(day, fa: true)) \(dayMonthYearTitle(day, kind: .persian))"
        }
        return "\(weekdayName(day, fa: false, short: true)), \(dayMonthYearTitle(day, kind: .gregorian))"
    }

    static func secondaryDate(_ day: CivilDay, primary: Calendar.Identifier) -> String {
        let sec: Calendar.Identifier = primary == .persian ? .gregorian : .persian
        return dayMonthYearTitle(day, kind: sec)
    }

    static func hijriDateTitle(_ day: CivilDay, fa: Bool) -> String {
        let h = IranianHijri.date(for: day)
        let idx = max(0, min(11, h.month - 1))
        let faMonths = [
            "محرم", "صفر", "ربیع‌الاول", "ربیع‌الثانی",
            "جمادی‌الاول", "جمادی‌الثانی", "رجب", "شعبان",
            "رمضان", "شوال", "ذیقعده", "ذیحجه"
        ]
        let enMonths = [
            "Muharram", "Safar", "Rabi I", "Rabi II",
            "Jumada I", "Jumada II", "Rajab", "Sha'ban",
            "Ramadan", "Shawwal", "Dhu al-Qi'dah", "Dhu al-Hijjah"
        ]
        if fa {
            return "\(digits(h.day)) \(faMonths[idx]) \(digits(h.year))"
        }
        return "\(h.day) \(enMonths[idx]) \(h.year)"
    }

    static func clockString(_ date: Date, zone: TimeZone, fa: Bool) -> String {
        let cal = CivilDay.calendar(.gregorian, zone)
        let c = cal.dateComponents([.hour, .minute], from: date)
        let ascii = String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
        guard fa else { return ascii }
        return ascii.map { $0.wholeNumberValue.map(digits) ?? String($0) }.joined()
    }

    static func utcOffset(_ zone: TimeZone, at date: Date) -> String {
        let seconds = zone.secondsFromGMT(for: date)
        if seconds == 0 { return "UTC+0" }
        let sign = seconds >= 0 ? "+" : "−"
        let absSec = abs(seconds)
        let h = absSec / 3600
        let m = (absSec % 3600) / 60
        return m == 0 ? "UTC\(sign)\(h)" : String(format: "UTC%@%d:%02d", sign, h, m)
    }

    static func isDayHoliday(_ day: CivilDay, snapshot: WidgetSnapshot) -> Bool {
        let p = day.parts(.persian)
        if p.weekday == 6 { return true } // Friday
        if occasions(day).contains(where: \.holiday) { return true }
        if !regionalHolidays(day, regions: snapshot.regionSet).isEmpty { return true }
        return false
    }

    static func firstOccasionText(_ day: CivilDay, snapshot: WidgetSnapshot) -> String? {
        let fa = snapshot.fa
        let visible = occasions(day).filter { snapshot.shows($0) }
        if let first = visible.first {
            return fa ? first.fa : first.en
        }
        let reg = regionalHolidays(day, regions: snapshot.regionSet)
        if let first = reg.first {
            return fa ? first.fa : first.en
        }
        return nil
    }

    struct UpcomingHolidayItem: Identifiable {
        let id: String
        let day: CivilDay
        let daysAway: Int
        let title: String
        let badge: String
        let isHoliday: Bool
    }

    static func upcomingHolidays(from today: CivilDay, snapshot: WidgetSnapshot, limit: Int = 3) -> [UpcomingHolidayItem] {
        let fa = snapshot.fa
        let regions = snapshot.regionSet
        var results: [UpcomingHolidayItem] = []

        for offset in 1...150 {
            let day = today.adding(offset)
            for occ in occasions(day) {
                guard occ.holiday || snapshot.shows(occ) else { continue }
                let title = fa ? occ.fa : occ.en
                let badge: String
                if occ.holiday {
                    badge = fa ? "تعطیل رسمی" : "Official Holiday"
                } else {
                    switch occ.category {
                    case .cultural: badge = fa ? "ملی / فرهنگی" : "Cultural"
                    case .religious: badge = fa ? "مذهبی" : "Religious"
                    case .professions: badge = fa ? "مناسبت" : "Observance"
                    case .international: badge = fa ? "جهانی" : "International"
                    }
                }
                results.append(UpcomingHolidayItem(
                    id: "\(day.iso)-\(title)",
                    day: day,
                    daysAway: offset,
                    title: title,
                    badge: badge,
                    isHoliday: occ.holiday
                ))
                if results.count >= limit { return results }
            }
            for reg in regionalHolidays(day, regions: regions) {
                let title = fa ? reg.fa : reg.en
                let badge = reg.region == "CA" ? (fa ? "کانادا" : "Canada") : (fa ? "آمریکا" : "US Holiday")
                results.append(UpcomingHolidayItem(
                    id: "\(day.iso)-\(reg.region)-\(title)",
                    day: day,
                    daysAway: offset,
                    title: title,
                    badge: badge,
                    isHoliday: true
                ))
                if results.count >= limit { return results }
            }
        }
        return results
    }

    struct SeasonState {
        let currentName: String
        let symbol: String
        let dayInSeason: Int
        let seasonLength: Int
        let yearNumber: Int
        let yearPercent: Int
        let segments: [(name: String, fraction: Double, active: Bool)]
    }

    static func solarSeason(for day: CivilDay, fa: Bool) -> SeasonState {
        season(for: day, primary: .persian, fa: fa)
    }

    static func season(for day: CivilDay, primary: Calendar.Identifier, fa: Bool) -> SeasonState {
        let cal = CivilDay.calendar(primary)
        let p = day.parts(primary)
        let year = p.year ?? (primary == .persian ? 1405 : 2026)
        let month = p.month ?? 1
        let progress = day.yearProgress(primary)
        let pct = Int((progress.fraction * 100).rounded())

        let seasonIdx: Int
        let dayInSeason: Int
        let seasonLen: Int
        let priorFilled: Bool

        if primary == .persian {
            let ordinal = cal.ordinality(of: .day, in: .year, for: day.noon) ?? 1
            let yearLength = cal.range(of: .day, in: .year, for: day.noon)?.count ?? 365
            let s1Len = 93 // Farvardin-Khordad (31*3)
            let s2Len = 93 // Tir-Shahrivar (31*3)
            let s3Len = 90 // Mehr-Azar (30*3)
            let s4Len = max(89, yearLength - s1Len - s2Len - s3Len) // Dey-Esfand
            priorFilled = true
            if month <= 3 {
                seasonIdx = 0; dayInSeason = ordinal; seasonLen = s1Len
            } else if month <= 6 {
                seasonIdx = 1; dayInSeason = ordinal - s1Len; seasonLen = s2Len
            } else if month <= 9 {
                seasonIdx = 2; dayInSeason = ordinal - s1Len - s2Len; seasonLen = s3Len
            } else {
                seasonIdx = 3; dayInSeason = ordinal - s1Len - s2Len - s3Len; seasonLen = s4Len
            }
        } else {
            func daysBetween(_ start: CivilDay, _ end: CivilDay) -> Int {
                Int(round(end.noon.timeIntervalSince(start.noon) / 86400))
            }
            let spring = CivilDay(year, 3, 20)
            let summer = CivilDay(year, 6, 21)
            let autumn = CivilDay(year, 9, 22)
            let winter = CivilDay(year, 12, 21)
            let prevWinter = CivilDay(year - 1, 12, 21)
            let nextSpring = CivilDay(year + 1, 3, 20)
            if day < spring {
                seasonIdx = 3
                dayInSeason = daysBetween(prevWinter, day) + 1
                seasonLen = daysBetween(prevWinter, spring)
                priorFilled = false
            } else if day < summer {
                seasonIdx = 0
                dayInSeason = daysBetween(spring, day) + 1
                seasonLen = daysBetween(spring, summer)
                priorFilled = true
            } else if day < autumn {
                seasonIdx = 1
                dayInSeason = daysBetween(summer, day) + 1
                seasonLen = daysBetween(summer, autumn)
                priorFilled = true
            } else if day < winter {
                seasonIdx = 2
                dayInSeason = daysBetween(autumn, day) + 1
                seasonLen = daysBetween(autumn, winter)
                priorFilled = true
            } else {
                seasonIdx = 3
                dayInSeason = daysBetween(winter, day) + 1
                seasonLen = daysBetween(winter, nextSpring)
                priorFilled = true
            }
        }

        let namesFa = ["بهار", "تابستان", "پاییز", "زمستان"]
        let namesEn = ["Spring", "Summer", "Autumn", "Winter"]
        let symbols = ["leaf.fill", "sun.max.fill", "wind", "snowflake"]
        let names = fa ? namesFa : namesEn

        let segs: [(name: String, fraction: Double, active: Bool)] = (0..<4).map { i in
            let frac: Double
            if i == seasonIdx {
                frac = min(1.0, max(0.05, Double(max(1, dayInSeason)) / Double(max(1, seasonLen))))
            } else if priorFilled && i < seasonIdx {
                frac = 1.0
            } else {
                frac = 0.0
            }
            return (names[i], frac, i == seasonIdx)
        }

        return SeasonState(
            currentName: names[seasonIdx],
            symbol: symbols[seasonIdx],
            dayInSeason: max(1, dayInSeason),
            seasonLength: max(1, seasonLen),
            yearNumber: year,
            yearPercent: pct,
            segments: segs
        )
    }

    struct SolarMilestone: Identifiable {
        let id: String
        let title: String
        let dateLabel: String
        let daysAway: Int
    }

    static func nextSolarMilestones(from today: CivilDay, fa: Bool) -> [SolarMilestone] {
        nextMilestones(from: today, primary: .persian, regions: [], showSecondary: true, fa: fa)
    }

    static func nextMilestones(
        from today: CivilDay,
        primary: Calendar.Identifier,
        regions: Set<String>,
        showSecondary: Bool,
        fa: Bool
    ) -> [SolarMilestone] {
        let cal = CivilDay.calendar(primary)
        let year = today.parts(primary).year ?? (primary == .persian ? 1405 : 2026)
        let secondaryKind: Calendar.Identifier = primary == .persian ? .gregorian : .persian

        func dateLabel(for target: CivilDay) -> String {
            let primaryDate = dayMonthShort(target, kind: primary)
            guard showSecondary else { return primaryDate }
            return "\(primaryDate) · \(dayMonthShort(target, kind: secondaryKind))"
        }

        let defs: [(month: Int, day: Int, fa: String, en: String, appendYear: Bool)] = primary == .persian
            ? [
                (1, 1, "نوروز", "Nowruz", true),
                (4, 13, "جشن تیرگان", "Tirgan", false),
                (7, 16, "جشن مهرگان", "Mehregan", false),
                (9, 30, "شب یلدا", "Yalda Night", false)
            ]
            : [
                (1, 1, "سال نو", "New Year", true),
                (3, 20, "اعتدال بهاری", "Spring Equinox", false),
                (6, 21, "انقلاب تابستانی", "Summer Solstice", false),
                (9, 22, "اعتدال پاییزی", "Autumn Equinox", false),
                (12, 21, "انقلاب زمستانی", "Winter Solstice", false),
                (12, 25, "کریسمس", "Christmas Day", false)
            ]

        var upcomingByDate: [String: SolarMilestone] = [:]
        for y in [year, year + 1] {
            for def in defs {
                guard let date = cal.date(from: DateComponents(year: y, month: def.month, day: def.day, hour: 12)) else { continue }
                let target = CivilDay(date)
                let delta = Int(round(target.noon.timeIntervalSince(today.noon) / 86400))
                guard delta >= 1 else { continue }
                let title = def.appendYear
                    ? (fa ? "\(def.fa) \(digits(y))" : "\(def.en) \(y)")
                    : (fa ? def.fa : def.en)
                upcomingByDate[target.iso] = SolarMilestone(
                    id: "\(y)-\(def.month)-\(def.day)",
                    title: title,
                    dateLabel: dateLabel(for: target),
                    daysAway: delta
                )
            }
        }

        if primary == .gregorian && !regions.isEmpty {
            for offset in 1...180 {
                let target = today.adding(offset)
                guard upcomingByDate[target.iso] == nil else { continue }
                if let reg = regionalHolidays(target, regions: regions).first {
                    upcomingByDate[target.iso] = SolarMilestone(
                        id: "reg-\(target.iso)-\(reg.region)",
                        title: fa ? reg.fa : reg.en,
                        dateLabel: dateLabel(for: target),
                        daysAway: offset
                    )
                }
            }
        }

        return Array(upcomingByDate.values.sorted { $0.daysAway < $1.daysAway }.prefix(2))
    }

    static func yearProgress(for day: CivilDay, primary: Calendar.Identifier, fa: Bool) -> (fraction: Double, percentText: String, remainingText: String, elapsed: Int, total: Int) {
        let cal = CivilDay.calendar(primary)
        let elapsed = cal.ordinality(of: .day, in: .year, for: day.noon) ?? 1
        let total = cal.range(of: .day, in: .year, for: day.noon)?.count ?? 365
        let progress = day.yearProgress(primary)
        let pct = Int((progress.fraction * 100).rounded())
        let pctText = fa ? "\(digits(pct))٪" : "\(pct)%"
        let remText: String
        if primary == .persian {
            remText = fa ? "\(digits(progress.remaining)) روز تا نوروز" : "\(progress.remaining) days to Nowruz"
        } else {
            remText = fa ? "\(digits(progress.remaining)) روز تا سال نو" : "\(progress.remaining) days to Jan 1"
        }
        return (progress.fraction, pctText, remText, elapsed, total)
    }

    static func persianMonthProgress(for today: CivilDay) -> [(name: String, index: Int, fraction: Double, isCurrent: Bool)] {
        let p = today.parts(.persian)
        let currentMonth = p.month ?? 1
        let currentDay = p.day ?? 1
        let cal = CivilDay.calendar(.persian)
        let monthLen = cal.range(of: .day, in: .month, for: today.noon)?.count ?? 30
        let enNames = ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"]
        return (1...12).map { m in
            let frac: Double
            if m < currentMonth { frac = 1.0 }
            else if m > currentMonth { frac = 0.0 }
            else { frac = min(1.0, max(0.06, Double(currentDay) / Double(monthLen))) }
            return (persianMonths[m - 1] + "|" + enNames[m - 1], m, frac, m == currentMonth)
        }
    }
}

struct WidgetWeatherPill: View {
    let weather: WidgetWeatherData?
    let fa: Bool
    let theme: WidgetTheme
    var compact: Bool = true

    var body: some View {
        if let weather {
            HStack(spacing: 4) {
                Image(systemName: weather.symbolName)
                    .font(.system(size: compact ? 10 : 11, weight: .semibold))
                    .foregroundStyle(theme.isMonochrome ? Color.primary : Color.orange)
                Text(weather.shortTemperature(persian: fa))
                    .font(WidgetFont.bold(compact ? 10 : 11))
                    .monospacedDigit()
                if !compact {
                    Text(weather.cityName(persian: fa))
                        .font(WidgetFont.regular(10))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .truncationMode(.tail)
                }
            }
            .padding(.horizontal, compact ? 7 : 8)
            .padding(.vertical, 3)
            .background(Capsule().fill(theme.pillFill))
            .fixedSize(horizontal: true, vertical: false)
        }
    }
}

struct WidgetCountdownBar: View {
    let day: CivilDay
    let primary: Calendar.Identifier
    let fa: Bool
    let theme: WidgetTheme

    var body: some View {
        let info = WidgetDateHelper.yearProgress(for: day, primary: primary, fa: fa)
        WidgetCard(theme: theme, cornerRadius: 10, paddingH: 9, paddingV: 6) {
            HStack(spacing: 7) {
                Text(info.percentText)
                    .font(WidgetFont.bold(10))
                    .monospacedDigit()
                    .foregroundStyle(theme.accent)
                    .widgetAccentable()
                    .fixedSize(horizontal: true, vertical: false)
                    .layoutPriority(1)

                GeometryReader { geo in
                    ZStack(alignment: .leading) {
                        Capsule()
                            .fill(theme.divider)
                        Capsule()
                            .fill(theme.accentBar)
                            .frame(width: max(4, geo.size.width * CGFloat(info.fraction)))
                            .widgetAccentable()
                    }
                }
                .frame(height: 5)

                Text(info.remainingText)
                    .font(WidgetFont.regular(9.5))
                    .foregroundStyle(theme.accent)
                    .widgetAccentable()
                    .lineLimit(1)
                    .fixedSize(horizontal: true, vertical: false)
                    .layoutPriority(1)
            }
        }
    }
}

/// Strictly single-line, collision-proof row for tasks and events across all widget sizes.
struct WidgetAgendaRow: View {
    let item: WidgetAgendaItem
    let snapshot: WidgetSnapshot
    let theme: WidgetTheme
    var fontSize: CGFloat = 11
    var metaSize: CGFloat = 9.5
    var showMeta: Bool = true
    var customMeta: String? = nil
    var interactive: Bool = true

    private var trailingMeta: (text: String, isLTR: Bool)? {
        guard showMeta else { return nil }
        if let customMeta { return (customMeta, false) }
        if item.kind == .event {
            if let start = item.start {
                return (WidgetDateHelper.clockString(start, zone: snapshot.timeZone, fa: snapshot.fa), true)
            }
            return (snapshot.fa ? "تمام‌روز" : "All day", false)
        }
        return (item.safeSourceLabel, false)
    }

    var body: some View {
        HStack(spacing: 6) {
            if item.kind == .event {
                RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                    .fill(theme.isMonochrome ? Color.primary : item.accentColor)
                    .frame(width: 3, height: fontSize + 2)
                    .fixedSize()
                    .layoutPriority(2)
            } else if interactive {
                Button(intent: ToggleWidgetTaskIntent(item: item)) {
                    taskIcon
                }
                .buttonStyle(.plain)
                .fixedSize()
                .layoutPriority(2)
            } else {
                taskIcon
                    .fixedSize()
                    .layoutPriority(2)
            }

            Text(item.title)
                .font(WidgetFont.regular(fontSize))
                .foregroundStyle(item.done ? .secondary : .primary)
                .strikethrough(item.done)
                .lineLimit(1)
                .truncationMode(.tail)
                .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                .layoutPriority(0)

            if let meta = trailingMeta, !meta.text.isEmpty {
                Text(meta.text)
                    .font(WidgetFont.regular(metaSize))
                    .monospacedDigit()
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
                    .truncationMode(.tail)
                    .frame(maxWidth: 64, alignment: .trailing)
                    .fixedSize(horizontal: true, vertical: false)
                    .environment(\.layoutDirection, meta.isLTR ? .leftToRight : (snapshot.fa ? .rightToLeft : .leftToRight))
                    .layoutPriority(1)
            }
        }
        .frame(maxWidth: .infinity)
    }

    @ViewBuilder
    private var taskIcon: some View {
        if item.done {
            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: fontSize + 1.5, weight: .semibold))
                .foregroundStyle(theme.accent)
                .widgetAccentable()
        } else {
            Image(systemName: "circle")
                .font(.system(size: fontSize + 1.5, weight: .medium))
                .foregroundStyle(theme.isMonochrome ? Color.primary : (item.colorHex != nil ? item.accentColor : theme.taskDot))
        }
    }
}

struct WidgetMonthGridView: View {
    let monthAnchor: CivilDay
    let today: CivilDay
    let snapshot: WidgetSnapshot
    let theme: WidgetTheme
    var compact: Bool = false
    var dense: Bool = false
    var expanded: Bool = false
    var showTodayCircle: Bool = false
    var strikePassedDays: Bool = false

    private var primary: Calendar.Identifier { snapshot.primaryCalendar }
    private var secondary: Calendar.Identifier { primary == .persian ? .gregorian : .persian }

    private var headers: [String] {
        if primary == .persian {
            return ["ج", "پ", "چ", "س", "د", "ی", "ش"]
        }
        return ["S", "M", "T", "W", "T", "F", "S"]
    }

    private var weeks: [[CivilDay]] {
        let raw = monthAnchor.grid(primary)
        var rows: [[CivilDay]] = []
        var idx = 0
        while idx < raw.count {
            let end = min(idx + 7, raw.count)
            let slice = Array(raw[idx..<end])
            // Persian RTL visual week order: Sat on right -> Fri on left.
            rows.append(primary == .persian ? slice.reversed() : slice)
            idx += 7
        }
        return rows
    }

    private var activeMonth: Int {
        monthAnchor.parts(primary).month ?? 1
    }

    var body: some View {
        let weekRows = weeks
        let isSixRow = weekRows.count >= 6
        let isDense = dense
        let isCompactSixRow = compact && isSixRow
        let primarySize: CGFloat = isDense
            ? (isSixRow ? 8.5 : 9.5)
            : (isCompactSixRow ? 9 : (compact ? 9.5 : (expanded ? 13.5 : 11.5)))
        let secondarySize: CGFloat = expanded ? 8 : 7.5
        let showSecondary = !compact && !isDense && snapshot.secondary && snapshot.style.showSecondaryDates
        let cellHeight: CGFloat = isDense
            ? (isSixRow ? 11.5 : 13.5)
            : (isCompactSixRow ? 13 : (compact ? 15 : (expanded ? (isSixRow ? 24 : 29) : (isSixRow ? 21 : 25))))
        let rowSpacing: CGFloat = isDense ? (isSixRow ? 1 : 1.5) : (isCompactSixRow ? 1 : 2)
        let dotSpacing: CGFloat = isDense ? (isSixRow ? 0 : 0.5) : (isCompactSixRow ? 0.5 : 1)
        let dotRowHeight: CGFloat = isDense ? (isSixRow ? 2.5 : 3) : (isCompactSixRow ? 3.5 : 4)
        let dotSize: CGFloat = isDense ? 2.5 : (expanded ? 3.5 : 3)

        VStack(spacing: rowSpacing) {
            HStack(spacing: 0) {
                ForEach(Array(headers.enumerated()), id: \.offset) { idx, label in
                    let isWknd = primary == .persian ? idx == 0 : (idx == 0 || idx == 6)
                    Text(label)
                        .font(WidgetFont.bold(isDense ? 8 : (compact ? 8.5 : (expanded ? 10 : 9))))
                        .foregroundStyle(isWknd ? theme.holiday.opacity(0.85) : .secondary)
                        .frame(maxWidth: .infinity)
                }
            }
            .frame(height: isDense ? 11 : nil)
            .padding(.bottom, expanded ? 2 : 0)

            ForEach(Array(weekRows.enumerated()), id: \.offset) { _, row in
                HStack(spacing: 0) {
                    ForEach(row, id: \.self) { day in
                        let inMonth = day.parts(primary).month == activeMonth
                        let isToday = day == today
                        let isHol = WidgetDateHelper.isDayHoliday(day, snapshot: snapshot)
                        let hasEv = snapshot.style.showDots && inMonth && snapshot.hasEvent(on: day)
                        let hasTk = snapshot.style.showDots && inMonth && snapshot.hasUncheckedTask(on: day)
                        let pDay = day.parts(primary).day ?? 1
                        let sDay = day.parts(secondary).day ?? 1
                        let pText = primary == .persian ? digits(pDay) : String(pDay)
                        let sText = secondary == .persian ? digits(sDay) : String(sDay)

                        VStack(spacing: dotSpacing) {
                            ZStack {
                                if isToday && showTodayCircle {
                                    let ringSize: CGFloat = expanded ? (weekRows.count >= 6 ? 34.5 : 39) : (cellHeight + 2) * 1.15
                                    Circle()
                                        .fill(theme.accentBar.opacity(theme.scheme == .dark ? 0.24 : 0.14))
                                        .overlay(
                                            Circle()
                                                .strokeBorder(theme.accentBar.opacity(theme.scheme == .dark ? 0.78 : 0.68), lineWidth: 1.25)
                                        )
                                        .frame(width: ringSize, height: ringSize)
                                        .offset(y: showSecondary ? 1.5 : 0)
                                        .widgetAccentable()
                                }
                                VStack(spacing: showSecondary ? -3 : -1) {
                                    Text(pText)
                                        .font(isToday ? WidgetFont.bold(primarySize) : WidgetFont.regular(primarySize))
                                        .monospacedDigit()
                                        .foregroundStyle(
                                            !inMonth ? AnyShapeStyle(.quaternary)
                                                : isHol ? AnyShapeStyle(theme.holiday)
                                                : isToday ? AnyShapeStyle(theme.accent)
                                                : AnyShapeStyle(.primary)
                                        )
                                        .lineLimit(1)
                                        .overlay {
                                            if strikePassedDays && inMonth && day < today {
                                                PassedDayStrikeShape()
                                                    .stroke(theme.accentBar, style: StrokeStyle(lineWidth: 2.0, lineCap: .round, lineJoin: .round))
                                                    .padding(.horizontal, -3)
                                                    .padding(.vertical, 1)
                                            }
                                        }
                                    if showSecondary {
                                        Text(sText)
                                            .font(WidgetFont.regular(secondarySize))
                                            .monospacedDigit()
                                            .foregroundStyle(!inMonth ? AnyShapeStyle(.quaternary) : AnyShapeStyle(.secondary))
                                            .lineLimit(1)
                                    }
                                }
                            }
                            .frame(height: cellHeight)

                            HStack(spacing: 2) {
                                if hasEv {
                                    Circle()
                                        .fill(theme.eventDot)
                                        .frame(width: dotSize, height: dotSize)
                                }
                                if hasTk {
                                    Circle()
                                        .fill(theme.taskDot)
                                        .frame(width: dotSize, height: dotSize)
                                }
                            }
                            .frame(height: dotRowHeight)
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
                .frame(maxHeight: expanded ? .infinity : nil)
            }
        }
        .environment(\.layoutDirection, .leftToRight)
    }
}

struct WidgetContainerShell<Content: View>: View {
    let entry: DalWidgetEntry
    var deepLink: WidgetDeepLink = .today
    var padding: CGFloat = 12
    @Environment(\.colorScheme) private var scheme
    @Environment(\.widgetRenderingMode) private var renderingMode
    @ViewBuilder let content: (WidgetTheme) -> Content

    var body: some View {
        let style = entry.snapshot.style
        let effectiveScheme = style.resolvedScheme(system: scheme)
        let theme = WidgetTheme(
            scheme: effectiveScheme,
            renderingMode: renderingMode,
            countdownColor: entry.snapshot.countdownColor,
            style: style
        )
        content(theme)
            .padding(padding)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .environment(\.colorScheme, effectiveScheme)
            .environment(\.layoutDirection, entry.fa ? .rightToLeft : .leftToRight)
            .widgetURL(deepLink.url)
            .containerBackground(for: .widget) {
                style.backgroundView(scheme: effectiveScheme, fallback: entry.snapshot.countdownColor)
            }
    }
}
