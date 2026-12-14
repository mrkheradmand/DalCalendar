import Foundation

struct CivilDay: Codable, Hashable, Comparable, Identifiable {
    var year: Int
    var month: Int
    var day: Int
    var id: Self { self }
    static func < (lhs: Self, rhs: Self) -> Bool {
        (lhs.year, lhs.month, lhs.day) < (rhs.year, rhs.month, rhs.day)
    }
    static let utc = TimeZone(secondsFromGMT: 0)!
    static func calendar(_ kind: Calendar.Identifier, _ zone: TimeZone = utc) -> Calendar {
        var result = Calendar(identifier: kind)
        result.timeZone = zone
        return result
    }
    init(_ year: Int, _ month: Int, _ day: Int) {
        self.year = year
        self.month = month
        self.day = day
    }
    init(_ date: Date, zone: TimeZone = utc) {
        let c = Self.calendar(.gregorian, zone).dateComponents([.year,.month,.day], from: date)
        self.init(c.year!, c.month!, c.day!)
    }
    var noon: Date { Self.calendar(.gregorian).date(from: DateComponents(year: year, month: month, day: day, hour: 12))! }
    func parts(_ kind: Calendar.Identifier) -> DateComponents {
        Self.calendar(kind).dateComponents([.year, .month, .day, .weekday], from: noon)
    }
    func adding(_ n: Int) -> Self { Self(noon.addingTimeInterval(Double(n) * 86400)) }
    func monthStart(_ kind: Calendar.Identifier) -> Self { adding(1 - parts(kind).day!) }
    func moveMonth(_ offset: Int, _ kind: Calendar.Identifier) -> Self {
        Self(Self.calendar(kind).date(byAdding: .month, value: offset, to: monthStart(kind).noon)!)
    }
    func grid(_ kind: Calendar.Identifier) -> [Self] {
        let first = monthStart(kind)
        let lead = kind == .persian ? first.parts(kind).weekday! % 7 : (first.parts(kind).weekday! + 5) % 7
        let count = Self.calendar(kind).range(of: .day, in: .month, for: noon)!.count
        return (0..<((count + lead + 6) / 7 * 7)).map { first.adding($0 - lead) }
    }
    var iso: String { String(format:"%04d-%02d-%02d",year,month,day) }
    func todayLabel(_ kind: Calendar.Identifier, locale: Locale) -> String {
        if kind == .persian {
            let p = parts(kind)
            return "\(persianWeek[p.weekday!-1]) \(digits(p.day!)) \(heading(self,kind))"
        }
        let format = Date.FormatStyle(locale:locale,calendar:Self.calendar(kind),timeZone:Self.utc)
        return noon.formatted(format.weekday(.abbreviated).month(.abbreviated).day().year())
    }
    func yearProgress(_ kind: Calendar.Identifier) -> (fraction: Double, remaining: Int) {
        let cal = Self.calendar(kind)
        let elapsed = cal.ordinality(of: .day, in: .year, for: noon)! - 1
        let count = cal.range(of: .day, in: .year, for: noon)!.count
        return (Double(elapsed) / Double(count), count - elapsed)
    }
}
let persianMonths = ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"]
let westernMonths = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
let persianWeek = ["یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه","شنبه"]
func digits(_ value: Int) -> String {
    let numbers = Array("۰۱۲۳۴۵۶۷۸۹")
    return String(String(value).map { $0.wholeNumberValue.map { numbers[$0] } ?? $0 })
}
func heading(_ day: CivilDay, _ kind: Calendar.Identifier) -> String {
    let p = day.parts(kind)
    if kind == .persian { return "\(persianMonths[p.month!-1]) \(digits(p.year!))" }
    return "\(westernMonths[p.month!-1]) \(p.year!)"
}
func subtitle(_ day: CivilDay, primary: Calendar.Identifier) -> String {
    let first = day.monthStart(primary), last = day.moveMonth(1, primary).adding(-1)
    let kind: Calendar.Identifier = primary == .persian ? .gregorian : .persian
    let a = first.parts(kind), b = last.parts(kind)
    let names = kind == .gregorian ? westernMonths : persianMonths
    let year: (Int) -> String = kind == .gregorian ? { String($0) } : digits
    if a.year != b.year { return heading(first,kind) + " - " + heading(last,kind) }
    return "\(names[a.month!-1]) - \(names[b.month!-1]) \(year(b.year!))"
}

enum MenuBarDateFormat: String, CaseIterable, Codable {
    case day, monthDay, yearMonthDay, weekdayDay, weekdayMonthDay, fullDate, bothCalendars
    case usYearMonthDay, usMonthDay, usWeekdayMonthDay
    case ukDayMonthYear
    case isoYearMonthDay, caMonthDayYear

    static func available(for primary: Calendar.Identifier) -> [MenuBarDateFormat] {
        guard primary == .persian else { return allCases }
        return [.day, .monthDay, .usMonthDay, .yearMonthDay, .isoYearMonthDay,
                .weekdayDay, .weekdayMonthDay, .fullDate, .bothCalendars]
    }

    func display(_ date: CivilDay, primary: Calendar.Identifier, persian: Bool? = nil) -> String {
        let isPersianCal = primary == .persian
        let fa = persian ?? isPersianCal
        let parts = date.parts(primary)
        let day = fa ? digits(parts.day!) : String(parts.day!)
        switch self {
        case .day:
            return day
        case .monthDay:
            return monthAndDay(date,calendar:primary,fa:fa)
        case .yearMonthDay:
            let ascii = String(format:"%04d/%02d/%02d",parts.year!,parts.month!,parts.day!)
            return localizedDigits(ascii, persian: fa)
        case .weekdayDay, .weekdayMonthDay:
            let weekdays = fa ? persianWeek : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
            let weekday = weekdays[parts.weekday!-1]
            let detail = self == .weekdayDay ? day : monthAndDay(date,calendar:primary,fa:fa)
            return "\(weekday) \(detail)"
        case .fullDate:
            if primary == .persian && !fa {
                let weekdays = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]
                let weekday = weekdays[parts.weekday!-1]
                let month = monthName(parts.month!, calendar: .persian, fa: false)
                return "\(weekday) \(day) \(month) \(parts.year!)"
            }
            return date.todayLabel(primary,locale:Locale(identifier: fa ? "fa_IR" : "en_US"))
        case .bothCalendars:
            let secondary: Calendar.Identifier = isPersianCal ? .gregorian : .persian
            return monthAndDay(date,calendar:primary,fa:fa) + " · " + monthAndDay(date,calendar:secondary,fa:fa)
        case .usYearMonthDay:
            let ascii = String(format:"%02d/%02d/%04d",parts.month!,parts.day!,parts.year!)
            return localizedDigits(ascii, persian: fa)
        case .usMonthDay:
            let ascii = String(format:"%02d/%02d",parts.month!,parts.day!)
            return localizedDigits(ascii, persian: fa)
        case .usWeekdayMonthDay:
            let weekdays = fa ? persianWeek : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
            let weekday = weekdays[parts.weekday!-1]
            let month = monthName(parts.month!, calendar: primary, fa: fa)
            return "\(weekday), \(month) \(day)"
        case .ukDayMonthYear:
            let ascii = String(format:"%02d/%02d/%04d",parts.day!,parts.month!,parts.year!)
            return localizedDigits(ascii, persian: fa)
        case .isoYearMonthDay:
            let ascii = String(format:"%04d-%02d-%02d",parts.year!,parts.month!,parts.day!)
            return localizedDigits(ascii, persian: fa)
        case .caMonthDayYear:
            let month = monthName(parts.month!, calendar: primary, fa: fa)
            let year = fa ? digits(parts.year!) : String(parts.year!)
            return "\(month) \(day), \(year)"
        }
    }

    private func localizedDigits(_ ascii: String, persian: Bool) -> String {
        guard persian else { return ascii }
        return ascii.map { $0.wholeNumberValue.map(digits) ?? String($0) }.joined()
    }

    private func monthName(_ month: Int, calendar: Calendar.Identifier, fa: Bool) -> String {
        if calendar == .persian {
            let enPersianMonths = ["Farvardin","Ordibehesht","Khordad","Tir","Mordad","Shahrivar","Mehr","Aban","Azar","Dey","Bahman","Esfand"]
            return fa ? persianMonths[month-1] : enPersianMonths[month-1]
        }
        return westernMonths[month-1]
    }

    private func monthAndDay(_ date: CivilDay, calendar: Calendar.Identifier, fa: Bool) -> String {
        let parts = date.parts(calendar)
        let d = fa ? digits(parts.day!) : String(parts.day!)
        let m = monthName(parts.month!, calendar: calendar, fa: fa)
        return fa ? "\(d) \(m)" : "\(m) \(d)"
    }
}

enum OccasionCategory: String, Equatable, CaseIterable {
    case cultural
    case religious
    case professions
    case international
}

struct Occasion: Equatable {
    let fa: String
    let en: String
    var category: OccasionCategory = .cultural
    var holiday = true
    var estimated = false
    var religious: Bool { category == .religious }
}

struct IranianHijriDate: Equatable {
    let year: Int
    let month: Int
    let day: Int
    let monthLength: Int
    let estimated: Bool
}

// Official Iranian Hijri month lengths from the University of Tehran Calendar Center
// (https://calendar.ut.ac.ir) covering Persian years 1404–1406 (1406 verified against
// Calendar-1406-Edited.pdf). Years outside the published editions fall back to
// Foundation's civil tabular Islamic calendar (.islamicCivil) and are marked estimated.
enum IranianHijri {
    // Anchor: 1 Ramadan 1446 = 12 Esfand 1403 = 2025-03-02.
    static let anchor = CivilDay(2025, 3, 2)
    static let anchorYear = 1446
    static let anchorMonth = 9
    // Last day covered by the published 1406 annual edition: 29 Esfand 1406 = 22 Shawwal 1449.
    static let confirmedStart = CivilDay(2025, 3, 21) // 1 Farvardin 1404
    static let confirmedEnd = CivilDay(2028, 3, 19)   // 29 Esfand 1406

    // Consecutive month lengths starting at 1446/09 (Ramadan 1446) through 1449/10 (Shawwal 1449).
    static let officialMonthLengths: [Int] = [
        // 1446: Ramadan..Dhu al-Hijjah (1404/01–04)
        29, 29, 29, 30,
        // 1447: Muharram..Dhu al-Hijjah (1404/04–1405/03)
        29, 30, 30, 29, 30, 30, 30, 29, 30, 29, 29, 29,
        // 1448: Muharram..Dhu al-Hijjah (1405/03–1406/03)
        30, 29, 30, 29, 30, 30, 30, 29, 30, 29, 30, 29,
        // 1449: Muharram..Shawwal (1406/03–1406/12; Shawwal 1449 seamlessly joins .islamicCivil)
        30, 29, 29, 30, 29, 30, 30, 29, 30, 29
    ]

    static func date(for day: CivilDay) -> IranianHijriDate {
        if day >= confirmedStart && day <= confirmedEnd {
            let offset = Int(round(day.noon.timeIntervalSince(anchor.noon) / 86400))
            var remaining = offset
            var y = anchorYear
            var m = anchorMonth
            for length in officialMonthLengths {
                if remaining < length {
                    return IranianHijriDate(year: y, month: m, day: remaining + 1, monthLength: length, estimated: false)
                }
                remaining -= length
                m += 1
                if m > 12 { m = 1; y += 1 }
            }
        }
        let cal = CivilDay.calendar(.islamicCivil)
        let parts = cal.dateComponents([.year, .month, .day], from: day.noon)
        let length = cal.range(of: .day, in: .month, for: day.noon)?.count ?? 30
        return IranianHijriDate(
            year: parts.year ?? 0,
            month: parts.month ?? 0,
            day: parts.day ?? 0,
            monthLength: length,
            estimated: true
        )
    }
}

private func observanceMatch(
    _ schedule: ObservanceSchedule,
    day: CivilDay,
    persian: (month: Int, day: Int, weekday: Int),
    lunar: IranianHijriDate
) -> (matched: Bool, estimated: Bool) {
    switch schedule {
    case .solar(let month, let dayOfMonth):
        return (persian.month == month && persian.day == dayOfMonth, false)
    case .solarWeekday(let month, let weekday, let ordinal):
        guard persian.month == month, persian.weekday == weekday else { return (false, false) }
        if ordinal > 0 {
            return (((persian.day - 1) / 7) + 1 == ordinal, false)
        }
        return (day.adding(7).parts(.persian).month != month, false)
    case .chaharshanbeSuri:
        guard persian.month == 12 else { return (false, false) }
        let next = day.adding(1).parts(.persian)
        let weekAfterNext = day.adding(8).parts(.persian)
        return (next.month == 12 && next.weekday == 4 && weekAfterNext.month != 12, false)
    case .lunar(let month, let dayOfMonth):
        return (lunar.month == month && lunar.day == dayOfMonth, lunar.estimated)
    case .lunarMonthEnd(let month):
        return (lunar.month == month && lunar.day == lunar.monthLength, lunar.estimated)
    case .lunarLastWeekday(let month, let weekday):
        return (lunar.month == month && persian.weekday == weekday && lunar.day + 7 > lunar.monthLength, lunar.estimated)
    case .gregorian(let month, let dayOfMonth):
        return (day.month == month && day.day == dayOfMonth, false)
    }
}

func occasions(_ day: CivilDay) -> [Occasion] {
    let p = day.parts(.persian)
    guard let month = p.month, let dayOfMonth = p.day, let weekday = p.weekday else { return [] }
    let persian = (month: month, day: dayOfMonth, weekday: weekday)
    let lunar = IranianHijri.date(for: day)

    var holidays: [Occasion] = []
    var observances: [Occasion] = []
    for record in importedObservances {
        let result = observanceMatch(record.schedule, day: day, persian: persian, lunar: lunar)
        guard result.matched else { continue }
        let occasion = Occasion(
            fa: record.fa,
            en: record.en,
            category: record.category,
            holiday: record.holiday,
            estimated: result.estimated
        )
        if record.holiday {
            holidays.append(occasion)
        } else {
            observances.append(occasion)
        }
    }
    return holidays + observances
}

struct RegionalHoliday {
    let region: String
    let fa: String
    let en: String
}
// The first release snapshot covers US federal observed dates and Canadian
// countrywide dates in the 2026 CRA list. Provinces have separate calendars.
func regionalHolidays(_ d: CivilDay, regions: Set<String>) -> [RegionalHoliday] {
    let us: [String:(String,String)] = [
        "01-01":("سال نو","New Year's Day"),"01-19":("روز مارتین لوتر کینگ","Martin Luther King Jr. Day"),
        "02-16":("زادروز واشینگتن","Washington's Birthday"),"05-25":("روز یادبود","Memorial Day"),
        "06-19":("جونتینث","Juneteenth"),"07-03":("تعطیلی روز استقلال","Independence Day (observed)"),
        "07-04":("روز استقلال","Independence Day"),"09-07":("روز کارگر","Labor Day"),
        "10-12":("روز کلمب","Columbus Day"),"11-11":("روز کهنه‌سربازان","Veterans Day"),
        "11-26":("روز شکرگزاری","Thanksgiving"),"12-25":("کریسمس","Christmas Day")]
    let ca: [String:(String,String)] = [
        "01-01":("سال نو","New Year's Day"),"04-03":("جمعهٔ نیک","Good Friday"),
        "04-06":("دوشنبهٔ عید پاک","Easter Monday"),"05-18":("روز ویکتوریا","Victoria Day"),
        "07-01":("روز کانادا","Canada Day"),"09-07":("روز کارگر","Labour Day"),
        "09-30":("روز حقیقت و آشتی","Truth and Reconciliation"),"10-12":("روز شکرگزاری","Thanksgiving"),
        "11-11":("روز یادبود","Remembrance Day"),"12-25":("کریسمس","Christmas Day"),
        "12-26":("باکسینگ دی","Boxing Day")]
    if d == CivilDay(2027,1,1) {
        return regions.intersection(["US","CA"]).sorted().map { .init(region:$0,fa:"سال نو",en:"New Year's Day") }
    }
    guard d.year == 2026 else { return [] }
    let key = String(format:"%02d-%02d",d.month,d.day)
    return [("US",us),("CA",ca)].compactMap { region, names in
        guard regions.contains(region), let name = names[key] else { return nil }
        return .init(region:region,fa:name.0,en:name.1)
    }
}

func normalizeSearchText(_ text: String) -> String {
    let folded = text.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "en_US_POSIX"))
    var out = String()
    out.reserveCapacity(folded.count)
    var lastWasSpace = true
    for scalar in folded.unicodeScalars {
        switch scalar.value {
        case 0x0622, 0x0623, 0x0625, 0x0671: // Alef with Madda/Hamza/Wasla -> plain Alef
            out.unicodeScalars.append(UnicodeScalar(0x0627)!)
            lastWasSpace = false
        case 0x064A, 0x0649: // Arabic Yeh / Alef Maksura -> Persian Yeh
            out.unicodeScalars.append(UnicodeScalar(0x06CC)!)
            lastWasSpace = false
        case 0x0643: // Arabic Kaf -> Persian Kaf
            out.unicodeScalars.append(UnicodeScalar(0x06A9)!)
            lastWasSpace = false
        case 0x0629, 0x06C0: // Teh Marbuta / Heh with Yeh above -> Heh
            out.unicodeScalars.append(UnicodeScalar(0x0647)!)
            lastWasSpace = false
        case 0x200C, 0x200D, 0x0640: // ZWNJ, ZWJ, Tatweel -> treat as word boundary space
            if !lastWasSpace { out.append(" "); lastWasSpace = true }
        default:
            if CharacterSet.alphanumerics.contains(scalar) {
                out.unicodeScalars.append(scalar)
                lastWasSpace = false
            } else if !lastWasSpace {
                out.append(" ")
                lastWasSpace = true
            }
        }
    }
    return out.trimmingCharacters(in: .whitespaces)
}
