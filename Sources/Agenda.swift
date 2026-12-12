import SwiftUI

enum ItemKind: String, Codable { case task, event }
struct AgendaItem: Identifiable, Codable, Equatable {
    var id = UUID()
    var kind: ItemKind = .task
    var title = ""
    var date: CivilDay
    // Civil-day items keep their date when the display time zone changes.
    var start: Date?
    var done = false
    var apple: AppleLink?
    var rule: RepeatRule?
    var occurrenceDay: CivilDay?
    // Minutes past midnight for civil dates, or minutes before a timed event.
    var reminderMinutes: Int?
    var rowID: String { id.uuidString + (occurrenceDay?.iso ?? "") }
    func displayedDay(_ zone: TimeZone) -> CivilDay { start.map { CivilDay($0,zone:zone) } ?? date }
}
@MainActor final class Agenda: ObservableObject {
    @Published private(set) var items: [AgendaItem] = []
    @Published private(set) var externalItems: [AgendaItem] = []
    @Published var problem: String?
    var defaultSkip = UserDefaults.standard.bool(forKey:"skipMissing")
    var didSave: (() -> Void)?
    var onExternalToggleDone: ((AgendaItem) -> Void)?
    var onExternalEdit: ((AgendaItem, EditRange, Bool, Bool) -> Void)?
    private var writable = true
    private let file: URL?
    init(file: URL?, migratingFrom legacyFile: URL? = nil) {
        self.file = file
        guard let file else { return }
        do {
            let data = try legacyFile.map { try Self.loadOrMigrate(to:file,from:$0) } ?? Data(contentsOf:file)
            items = try JSONDecoder().decode([AgendaItem].self,from:data)
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile && legacyFile == nil {
            // A fresh store with no existing agenda starts empty.
        } catch {
            writable = false
            problem = error.localizedDescription
        }
    }

    private static func loadOrMigrate(to file: URL, from legacy: URL) throws -> Data {
        do { return try Data(contentsOf:file) }
        catch let error as CocoaError where error.code == .fileReadNoSuchFile { }

        let data: Data
        do { data = try Data(contentsOf:legacy) }
        catch let error as CocoaError where error.code == .fileReadNoSuchFile {
            // Recheck the destination in case another launch just created it.
            do { return try Data(contentsOf:file) }
            catch let error as CocoaError where error.code == .fileReadNoSuchFile { return Data("[]".utf8) }
        }

        // Leave an unreadable old agenda untouched and surface the existing load error.
        _ = try JSONDecoder().decode([AgendaItem].self,from:data)
        let manager = FileManager.default
        let folder = file.deletingLastPathComponent()
        try manager.createDirectory(at:folder,withIntermediateDirectories:true)
        let staging = folder.appendingPathComponent(".agenda-migration-\(UUID().uuidString)")
        try data.write(to:staging,options:.withoutOverwriting)
        defer { try? manager.removeItem(at:staging) }
        do {
            // Publish a complete copy atomically without replacing an existing agenda.
            try manager.linkItem(at:staging,to:file)
            return data
        } catch let error as CocoaError where error.code == .fileWriteFileExists {
            return try Data(contentsOf:file)
        }
    }

    func setExternalItems(_ next: [AgendaItem]) {
        guard externalItems != next else { return }
        externalItems = next
        didSave?()
    }
    func put(_ item: AgendaItem) {
        var next = items
        if let i = next.firstIndex(where: { $0.id == item.id }) { next[i] = item }
        else { next.append(item) }
        commit(next)
    }
    func remove(_ item: AgendaItem) {
        commit(items.filter { $0.id != item.id })
    }
    @discardableResult func commit(_ next: [AgendaItem]) -> Bool {
        guard writable else { problem = "The agenda could not be loaded."; return false }
        do {
            if let file {
                try FileManager.default.createDirectory(at:file.deletingLastPathComponent(),withIntermediateDirectories:true)
                try JSONEncoder().encode(next).write(to:file,options:.atomic)
            }
            items = next; problem = nil; didSave?()
            return true
        } catch { problem = error.localizedDescription; return false }
    }
    private static func sortRank(_ item: AgendaItem) -> Int {
        switch item.kind {
        case .event: return item.start == nil ? 0 : 1
        case .task: return item.done ? 3 : 2
        }
    }
    func on(_ day: CivilDay, _ zone: TimeZone) -> [AgendaItem] {
        instances(day,zone).sorted { a, b in
            let ra = Self.sortRank(a), rb = Self.sortRank(b)
            if ra != rb { return ra < rb }
            if let sa = a.start, let sb = b.start, sa != sb { return sa < sb }
            return a.title.localizedStandardCompare(b.title) == .orderedAscending
        }
    }
}

struct StandardTimeZone: Identifiable, Hashable {
    let id: String
    let fa: String
    let en: String

    static let systemID = "system"

    static let all: [StandardTimeZone] = [
        .init(id: "Asia/Tehran", fa: "تهران", en: "Tehran"),
        .init(id: "UTC", fa: "ساعت جهانی (UTC)", en: "UTC"),
        .init(id: "Pacific/Honolulu", fa: "هاوایی — هونولولو", en: "Hawaii — Honolulu"),
        .init(id: "America/Anchorage", fa: "آلاسکا — انکوریج", en: "Alaska — Anchorage"),
        .init(id: "America/Los_Angeles", fa: "اقیانوس آرام — لس‌آنجلس / ونکوور", en: "Pacific — Los Angeles / Vancouver"),
        .init(id: "America/Denver", fa: "کوهستانی — دنور / کلگری", en: "Mountain — Denver / Calgary"),
        .init(id: "America/Chicago", fa: "مرکزی — شیکاگو / وینیپگ", en: "Central — Chicago / Winnipeg"),
        .init(id: "America/New_York", fa: "شرقی — نیویورک / تورنتو", en: "Eastern — New York / Toronto"),
        .init(id: "America/Halifax", fa: "آتلانتیک — هلیفکس", en: "Atlantic — Halifax"),
        .init(id: "America/St_Johns", fa: "نیوفاندلند — سنت جانز", en: "Newfoundland — St. John’s"),
        .init(id: "America/Sao_Paulo", fa: "سائوپائولو", en: "São Paulo"),
        .init(id: "Europe/London", fa: "لندن", en: "London"),
        .init(id: "Europe/Paris", fa: "اروپای مرکزی — پاریس / برلین", en: "Central Europe — Paris / Berlin"),
        .init(id: "Europe/Athens", fa: "اروپای شرقی — آتن / هلسینکی", en: "Eastern Europe — Athens / Helsinki"),
        .init(id: "Europe/Istanbul", fa: "استانبول", en: "Istanbul"),
        .init(id: "Europe/Moscow", fa: "مسکو", en: "Moscow"),
        .init(id: "Asia/Dubai", fa: "دبی", en: "Dubai"),
        .init(id: "Asia/Kabul", fa: "کابل", en: "Kabul"),
        .init(id: "Asia/Karachi", fa: "کراچی", en: "Karachi"),
        .init(id: "Asia/Kolkata", fa: "هند — کلکته", en: "India — Kolkata"),
        .init(id: "Asia/Bangkok", fa: "بانکوک", en: "Bangkok"),
        .init(id: "Asia/Singapore", fa: "سنگاپور", en: "Singapore"),
        .init(id: "Asia/Shanghai", fa: "پکن / شانگهای", en: "Beijing / Shanghai"),
        .init(id: "Asia/Tokyo", fa: "توکیو", en: "Tokyo"),
        .init(id: "Asia/Seoul", fa: "سئول", en: "Seoul"),
        .init(id: "Australia/Sydney", fa: "سیدنی", en: "Sydney"),
        .init(id: "Pacific/Auckland", fa: "اوکلند", en: "Auckland")
    ]

    static func isValid(_ id: String) -> Bool {
        id == systemID || TimeZone(identifier: id) != nil
    }

    static func offsetLabel(for zone: TimeZone, at date: Date = Date()) -> String {
        let seconds = zone.secondsFromGMT(for: date)
        if seconds == 0 { return "UTC+0" }
        let sign = seconds >= 0 ? "+" : "−"
        let absSeconds = abs(seconds)
        let hours = absSeconds / 3600
        let minutes = (absSeconds % 3600) / 60
        return minutes == 0
            ? "UTC\(sign)\(hours)"
            : String(format: "UTC%@%d:%02d", sign, hours, minutes)
    }

    func label(persian: Bool, at date: Date = Date()) -> String {
        let name = persian ? fa : en
        guard id != "UTC", let zone = TimeZone(identifier: id) else { return name }
        return "\(name) (\(Self.offsetLabel(for: zone, at: date)))"
    }
}

@MainActor final class Options: ObservableObject {
    private let defaults: UserDefaults
    @Published var language: String { didSet { save(language,"language") } }
    @Published var appearance: String { didSet { save(appearance,"appearance"); applyAppearance() } }
    @Published var persianPrimary: Bool { didSet { save(persianPrimary,"persianPrimary") } }
    @Published var menuBarDateFormat: MenuBarDateFormat { didSet { save(menuBarDateFormat.rawValue,"menuBarDateFormat") } }
    @Published var menuBarShowTime: Bool { didSet { save(menuBarShowTime,"menuBarShowTime") } }
    @Published var menuBarShowAMPM: Bool { didSet { save(menuBarShowAMPM,"menuBarShowAMPM") } }
    @Published var menuBarAgendaIndicator: MenuBarAgendaIndicator { didSet { save(menuBarAgendaIndicator.rawValue,"menuBarAgendaIndicator") } }
    @Published var countdownColor: CountdownColor { didSet { save(countdownColor.rawValue,"countdownColor") } }
    @Published var darkCountdownCard: Bool { didSet { save(darkCountdownCard,"darkCountdownCard") } }
    @Published var darkMonthGrid: Bool { didSet { save(darkMonthGrid,"darkMonthGrid") } }
    @Published var keepPopupOpen: Bool { didSet { save(keepPopupOpen,"keepPopupOpen") } }
    @Published var crossOutPastDays: Bool { didSet { save(crossOutPastDays,"crossOutPastDays") } }
    @Published var secondary: Bool { didSet { save(secondary,"secondary") } }
    @Published var timeZoneID: String {
        didSet {
            save(timeZoneID,"timeZoneID")
            save(timeZoneID == "Asia/Tehran","tehran")
        }
    }
    @Published var names: Bool { didSet { save(names,"names") } }
    @Published var religious: Bool { didSet { save(religious,"religious") } }
    @Published var cultural: Bool { didSet { save(cultural,"cultural") } }
    @Published var professions: Bool { didSet { save(professions,"professions") } }
    @Published var international: Bool { didSet { save(international,"international") } }
    @Published var followRegion: Bool { didSet { save(followRegion,"followRegion") } }
    @Published var us: Bool { didSet { save(us,"us") } }
    @Published var ca: Bool { didSet { save(ca,"ca") } }
    @Published var weatherEnabled: Bool { didSet { save(weatherEnabled,"weatherEnabled") } }
    @Published var weatherCity: WeatherCity {
        didSet {
            if let data = try? JSONEncoder().encode(weatherCity) { save(data,"weatherCity") }
        }
    }
    @Published var weatherProvider: WeatherProvider { didSet { save(weatherProvider.rawValue,"weatherProvider") } }
    @Published var weatherUnit: TemperatureUnit { didSet { save(weatherUnit.rawValue,"weatherUnit") } }
    @Published var weatherRefreshMinutes: WeatherRefreshInterval { didSet { save(weatherRefreshMinutes.rawValue,"weatherRefreshMinutes") } }
    @Published var widgetStylePreset: WidgetStylePreset { didSet { save(widgetStylePreset.rawValue,"widgetStylePreset") } }
    @Published var widgetAppearance: WidgetAppearanceMode { didSet { save(widgetAppearance.rawValue,"widgetAppearance") } }
    @Published var widgetCardContrast: WidgetCardContrast { didSet { save(widgetCardContrast.rawValue,"widgetCardContrast") } }
    @Published var widgetHolidayTone: WidgetHolidayTone { didSet { save(widgetHolidayTone.rawValue,"widgetHolidayTone") } }
    @Published var widgetUseCustomAccent: Bool { didSet { save(widgetUseCustomAccent,"widgetUseCustomAccent") } }
    @Published var widgetAccentColor: CountdownColor { didSet { save(widgetAccentColor.rawValue,"widgetAccentColor") } }
    @Published var widgetShowDots: Bool { didSet { save(widgetShowDots,"widgetShowDots") } }
    @Published var widgetShowSecondaryDates: Bool { didSet { save(widgetShowSecondaryDates,"widgetShowSecondaryDates") } }
    @Published var widgetShowWeather: Bool { didSet { save(widgetShowWeather,"widgetShowWeather") } }
    @Published var widgetShowCompletedTasks: Bool { didSet { save(widgetShowCompletedTasks,"widgetShowCompletedTasks") } }
    var regions: Set<String> {
        var result = Set<String>()
        if followRegion, let region = Locale.autoupdatingCurrent.region?.identifier { result.insert(region) }
        if us { result.insert("US") }
        if ca { result.insert("CA") }
        return result
    }
    let checkpoint: Bool
    init(checkpoint: Bool) {
        self.checkpoint = checkpoint
        let d = checkpoint ? UserDefaults(suiteName:"local.jey.PersianCalendar.preview")! : .standard
        defaults = d
        followRegion = d.object(forKey:"followRegion") as? Bool ?? true
        us = checkpoint || d.bool(forKey:"us"); ca = checkpoint || d.bool(forKey:"ca")
        language = checkpoint ? "fa" : d.string(forKey:"language") ?? "system"
        appearance = checkpoint ? "light" : d.string(forKey:"appearance") ?? "system"
        persianPrimary = checkpoint || (d.object(forKey:"persianPrimary") as? Bool ?? true)
        menuBarDateFormat = checkpoint ? .day : d.string(forKey:"menuBarDateFormat").flatMap(MenuBarDateFormat.init(rawValue:)) ?? .day
        menuBarShowTime = !checkpoint && d.bool(forKey:"menuBarShowTime")
        menuBarShowAMPM = checkpoint || (d.object(forKey:"menuBarShowAMPM") as? Bool ?? true)
        menuBarAgendaIndicator = checkpoint ? .doubleDot : d.string(forKey:"menuBarAgendaIndicator").flatMap(MenuBarAgendaIndicator.init(rawValue:)) ?? .doubleDot
        countdownColor = checkpoint ? .cobalt : d.string(forKey:"countdownColor").flatMap(CountdownColor.init(rawValue:)) ?? .cobalt
        darkCountdownCard = !checkpoint && d.bool(forKey:"darkCountdownCard")
        darkMonthGrid = !checkpoint && d.bool(forKey:"darkMonthGrid")
        keepPopupOpen = checkpoint || (d.object(forKey:"keepPopupOpen") as? Bool ?? true)
        crossOutPastDays = !checkpoint && d.bool(forKey:"crossOutPastDays")
        secondary = checkpoint || (d.object(forKey:"secondary") as? Bool ?? true)
        if checkpoint {
            timeZoneID = StandardTimeZone.systemID
        } else if let saved = d.string(forKey:"timeZoneID"), StandardTimeZone.isValid(saved) {
            timeZoneID = saved
        } else {
            timeZoneID = d.bool(forKey:"tehran") ? "Asia/Tehran" : StandardTimeZone.systemID
        }
        names = d.object(forKey:"names") as? Bool ?? true
        religious = d.object(forKey:"religious") as? Bool ?? true
        cultural = d.object(forKey:"cultural") as? Bool ?? true
        professions = d.object(forKey:"professions") as? Bool ?? true
        international = d.object(forKey:"international") as? Bool ?? true
        weatherEnabled = !checkpoint && d.bool(forKey:"weatherEnabled")
        if let cityData = d.data(forKey:"weatherCity"),
           let savedCity = try? JSONDecoder().decode(WeatherCity.self,from:cityData),
           savedCity.isValidCoordinate {
            weatherCity = savedCity
        } else {
            weatherCity = .tehran
        }
        weatherProvider = d.string(forKey:"weatherProvider").flatMap(WeatherProvider.init(rawValue:)) ?? .openMeteo
        weatherUnit = d.string(forKey:"weatherUnit").flatMap(TemperatureUnit.init(rawValue:)) ?? .systemDefault
        let savedRefresh = d.integer(forKey:"weatherRefreshMinutes")
        weatherRefreshMinutes = WeatherRefreshInterval(rawValue:savedRefresh) ?? .thirtyMinutes
        widgetStylePreset = d.string(forKey:"widgetStylePreset").flatMap(WidgetStylePreset.init(rawValue:)) ?? .system
        widgetAppearance = d.string(forKey:"widgetAppearance").flatMap(WidgetAppearanceMode.init(rawValue:)) ?? .system
        widgetCardContrast = d.string(forKey:"widgetCardContrast").flatMap(WidgetCardContrast.init(rawValue:)) ?? .balanced
        widgetHolidayTone = d.string(forKey:"widgetHolidayTone").flatMap(WidgetHolidayTone.init(rawValue:)) ?? .red
        widgetUseCustomAccent = d.bool(forKey:"widgetUseCustomAccent")
        widgetAccentColor = d.string(forKey:"widgetAccentColor").flatMap(CountdownColor.init(rawValue:)) ?? .cobalt
        widgetShowDots = d.object(forKey:"widgetShowDots") as? Bool ?? true
        widgetShowSecondaryDates = d.object(forKey:"widgetShowSecondaryDates") as? Bool ?? true
        widgetShowWeather = d.object(forKey:"widgetShowWeather") as? Bool ?? true
        widgetShowCompletedTasks = d.object(forKey:"widgetShowCompletedTasks") as? Bool ?? true
    }
    var widgetStyle: WidgetStyleConfig {
        WidgetStyleConfig(
            preset: widgetStylePreset,
            appearance: widgetAppearance,
            cardContrast: widgetCardContrast,
            holidayTone: widgetHolidayTone,
            useCustomAccent: widgetUseCustomAccent,
            customAccentColor: widgetAccentColor,
            showDots: widgetShowDots,
            showSecondaryDates: widgetShowSecondaryDates,
            showWeather: widgetShowWeather,
            showCompletedTasks: widgetShowCompletedTasks
        )
    }
    func resetWidgetStyle() {
        widgetStylePreset = .system
        widgetAppearance = .system
        widgetCardContrast = .balanced
        widgetHolidayTone = .red
        widgetUseCustomAccent = false
        widgetAccentColor = countdownColor
        widgetShowDots = true
        widgetShowSecondaryDates = true
        widgetShowWeather = true
        widgetShowCompletedTasks = true
    }
    func save(_ value: Any, _ key: String) { if !checkpoint { defaults.set(value,forKey:key) } }
    func applyAppearance() {
        NSApp?.appearance = appearance == "system" ? nil : NSAppearance(named: appearance == "dark" ? .darkAqua : .aqua)
    }
    var fa: Bool { language == "fa" || (language == "system" && (Locale.preferredLanguages.first ?? "").hasPrefix("fa")) }
    func t(_ faText: String, _ en: String) -> String { fa ? faText : en }
    func shows(_ occasion: Occasion) -> Bool {
        guard names else { return false }
        switch occasion.category {
        case .cultural: return cultural
        case .religious: return religious
        case .professions: return professions
        case .international: return international
        }
    }
    var zone: TimeZone {
        guard timeZoneID != StandardTimeZone.systemID, let tz = TimeZone(identifier:timeZoneID) else {
            return .autoupdatingCurrent
        }
        return tz
    }
    var today: CivilDay { checkpoint ? CivilDay(2026,11,30) : CivilDay(Date(),zone:zone) }
    var primary: Calendar.Identifier { persianPrimary ? .persian : .gregorian }
    var menuBarDate: String { menuBarDateFormat.display(today,primary:primary) }
    func menuBarDisplay(now: Date = Date()) -> String {
        guard menuBarShowTime else { return menuBarDate }
        let fmt = DateFormatter()
        fmt.locale = Locale(identifier: "en_US_POSIX")
        fmt.timeZone = zone
        fmt.dateFormat = menuBarShowAMPM ? "h:mm a" : "HH:mm"
        return "\(menuBarDate) \(fmt.string(from: now))"
    }
}

struct LocalBackup: Codable {
    let defaultEventCalendarID, defaultReminderListID: String?
    let skipMissing: Bool?
    let menuBarDateFormat: MenuBarDateFormat?
    let menuBarAgendaIndicator: MenuBarAgendaIndicator?
    let countdownColor: CountdownColor?
    let darkCountdownCard: Bool?
    let darkMonthGrid: Bool?
    let keepPopupOpen: Bool?
    let crossOutPastDays: Bool?
    let timeZoneID: String?
    let weatherEnabled: Bool?
    let weatherCity: WeatherCity?
    let weatherProvider: WeatherProvider?
    let weatherUnit: TemperatureUnit?
    let weatherRefreshMinutes: WeatherRefreshInterval?
    let widgetStyle: WidgetStyleConfig?
    let professions: Bool?
    let international: Bool?
    let version: Int
    let items: [AgendaItem]
    let language, appearance: String
    let persianPrimary, secondary, tehran, names, religious, cultural, followRegion, us, ca: Bool
    @MainActor init(items: [AgendaItem],options o: Options) {
        defaultEventCalendarID = UserDefaults.standard.string(forKey:"defaultAppleEventCalendarID")
        defaultReminderListID = UserDefaults.standard.string(forKey:"defaultAppleReminderListID")
        skipMissing = UserDefaults.standard.bool(forKey:"skipMissing"); version = 1; self.items = items
        language = o.language; appearance = o.appearance
        menuBarDateFormat = o.menuBarDateFormat
        menuBarAgendaIndicator = o.menuBarAgendaIndicator
        countdownColor = o.countdownColor
        darkCountdownCard = o.darkCountdownCard
        darkMonthGrid = o.darkMonthGrid
        keepPopupOpen = o.keepPopupOpen
        crossOutPastDays = o.crossOutPastDays
        timeZoneID = o.timeZoneID
        weatherEnabled = o.weatherEnabled
        weatherCity = o.weatherCity
        weatherProvider = o.weatherProvider
        weatherUnit = o.weatherUnit
        weatherRefreshMinutes = o.weatherRefreshMinutes
        widgetStyle = o.widgetStyle
        persianPrimary = o.persianPrimary; secondary = o.secondary; tehran = o.timeZoneID == "Asia/Tehran"
        names = o.names; religious = o.religious; cultural = o.cultural
        professions = o.professions; international = o.international
        followRegion = o.followRegion; us = o.us; ca = o.ca
    }
    func validate() throws {
        guard version == 1, Set(items.map(\.id)).count == items.count,
              ["system","fa","en"].contains(language), ["system","dark","light"].contains(appearance),
              timeZoneID.map(StandardTimeZone.isValid) ?? true,
              weatherCity?.isValidCoordinate ?? true
        else { throw CocoaError(.fileReadCorruptFile) }
        for item in items {
            let d = item.date
            guard (1...9999).contains(d.year),(1...12).contains(d.month),(1...31).contains(d.day),
                  CivilDay(d.noon) == d, !item.title.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty
            else { throw CocoaError(.fileReadCorruptFile) }
        }
    }
    @MainActor func apply(to o: Options) {
        if !o.checkpoint {
            if let defaultEventCalendarID { UserDefaults.standard.set(defaultEventCalendarID,forKey:"defaultAppleEventCalendarID") }
            if let defaultReminderListID { UserDefaults.standard.set(defaultReminderListID,forKey:"defaultAppleReminderListID") }
        }
        o.language = language; o.appearance = appearance; o.persianPrimary = persianPrimary
        if let menuBarDateFormat { o.menuBarDateFormat = menuBarDateFormat }
        if let menuBarAgendaIndicator { o.menuBarAgendaIndicator = menuBarAgendaIndicator }
        if let countdownColor { o.countdownColor = countdownColor }
        if let darkCountdownCard { o.darkCountdownCard = darkCountdownCard }
        if let darkMonthGrid { o.darkMonthGrid = darkMonthGrid }
        if let keepPopupOpen { o.keepPopupOpen = keepPopupOpen }
        if let crossOutPastDays { o.crossOutPastDays = crossOutPastDays }
        if let weatherEnabled { o.weatherEnabled = weatherEnabled }
        if let weatherCity, weatherCity.isValidCoordinate { o.weatherCity = weatherCity }
        if let weatherProvider { o.weatherProvider = weatherProvider }
        if let weatherUnit { o.weatherUnit = weatherUnit }
        if let weatherRefreshMinutes { o.weatherRefreshMinutes = weatherRefreshMinutes }
        if let widgetStyle {
            o.widgetStylePreset = widgetStyle.preset
            o.widgetAppearance = widgetStyle.appearance
            o.widgetCardContrast = widgetStyle.cardContrast
            o.widgetHolidayTone = widgetStyle.holidayTone
            o.widgetUseCustomAccent = widgetStyle.useCustomAccent
            o.widgetAccentColor = widgetStyle.customAccentColor
            o.widgetShowDots = widgetStyle.showDots
            o.widgetShowSecondaryDates = widgetStyle.showSecondaryDates
            o.widgetShowWeather = widgetStyle.showWeather
            o.widgetShowCompletedTasks = widgetStyle.showCompletedTasks
        }
        o.secondary = secondary
        o.timeZoneID = timeZoneID ?? (tehran ? "Asia/Tehran" : StandardTimeZone.systemID)
        o.names = names; o.religious = religious
        o.cultural = cultural
        if let professions { o.professions = professions }
        if let international { o.international = international }
        o.followRegion = followRegion; o.us = us; o.ca = ca
    }
}
