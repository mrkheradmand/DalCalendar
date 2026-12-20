import SwiftUI
import AppKit
import Combine

struct WeatherCity: Codable, Hashable, Identifiable {
    let id: String
    let en: String
    let fa: String
    let countryEn: String
    let countryFa: String
    let lat: Double
    let lon: Double
    let tz: String?

    init(
        id: String,
        en: String,
        fa: String,
        countryEn: String,
        countryFa: String,
        lat: Double,
        lon: Double,
        tz: String? = nil
    ) {
        self.id = id
        self.en = en
        self.fa = fa
        self.countryEn = countryEn
        self.countryFa = countryFa
        self.lat = lat
        self.lon = lon
        self.tz = tz
    }

    static let tehran = WeatherCity(
        id: "tehran-ir",
        en: "Tehran",
        fa: "تهران",
        countryEn: "Iran",
        countryFa: "ایران",
        lat: 35.6892,
        lon: 51.3890,
        tz: "Asia/Tehran"
    )

    var resolvedTimeZoneID: String {
        if let tz, !tz.isEmpty, TimeZone(identifier: tz) != nil {
            return tz
        }
        let approxHours = max(-12, min(14, Int((lon / 15.0).rounded())))
        if approxHours == 0 { return "GMT" }
        // POSIX Etc/GMT signs are inverted relative to UTC.
        let sign = approxHours > 0 ? "-" : "+"
        return "Etc/GMT\(sign)\(abs(approxHours))"
    }

    func cityName(persian: Bool) -> String {
        persian && !fa.isEmpty ? fa : en
    }

    func countryName(persian: Bool) -> String {
        persian && !countryFa.isEmpty ? countryFa : countryEn
    }

    func displayName(persian: Bool) -> String {
        let city = cityName(persian: persian)
        let country = countryName(persian: persian)
        guard !country.isEmpty else { return city }
        return persian ? "\(city)، \(country)" : "\(city), \(country)"
    }

    var coordinateLabel: String {
        let ns = lat >= 0 ? "N" : "S"
        let ew = lon >= 0 ? "E" : "W"
        return String(format: "%.2f°%@, %.2f°%@", abs(lat), ns, abs(lon), ew)
    }

    var isValidCoordinate: Bool {
        lat.isFinite && lon.isFinite && (-90.0...90.0).contains(lat) && (-180.0...180.0).contains(lon)
    }
}

enum TemperatureUnit: String, CaseIterable, Codable {
    case celsius, fahrenheit

    static var systemDefault: TemperatureUnit {
        Locale.autoupdatingCurrent.measurementSystem == .us ? .fahrenheit : .celsius
    }

    var symbol: String {
        switch self {
        case .celsius: "°C"
        case .fahrenheit: "°F"
        }
    }

    func title(persian: Bool) -> String {
        switch self {
        case .celsius: persian ? "سانتی‌گراد (°C)" : "Celsius (°C)"
        case .fahrenheit: persian ? "فارنهایت (°F)" : "Fahrenheit (°F)"
        }
    }

    func value(fromCelsius celsius: Double) -> Double {
        switch self {
        case .celsius: celsius
        case .fahrenheit: celsius * 9.0 / 5.0 + 32.0
        }
    }

    func formattedNumber(fromCelsius celsius: Double, persian: Bool) -> String {
        let rounded = Int(value(fromCelsius: celsius).rounded())
        let absValue = abs(rounded)
        let number = persian ? digits(absValue) : String(absValue)
        if rounded < 0 {
            return (persian ? "−" : "-") + number
        }
        return number
    }

    func shortTemperature(fromCelsius celsius: Double, persian: Bool) -> String {
        formattedNumber(fromCelsius: celsius, persian: persian) + "°"
    }

    func fullTemperature(fromCelsius celsius: Double, persian: Bool) -> String {
        formattedNumber(fromCelsius: celsius, persian: persian) + symbol
    }
}

enum WeatherRefreshInterval: Int, CaseIterable, Codable {
    case fifteenMinutes = 15
    case thirtyMinutes = 30
    case oneHour = 60

    var seconds: TimeInterval { TimeInterval(rawValue * 60) }

    func title(persian: Bool) -> String {
        switch self {
        case .fifteenMinutes: persian ? "هر ۱۵ دقیقه" : "Every 15 minutes"
        case .thirtyMinutes: persian ? "هر ۳۰ دقیقه" : "Every 30 minutes"
        case .oneHour: persian ? "هر ۱ ساعت" : "Every 1 hour"
        }
    }
}

enum WeatherCondition: String, CaseIterable, Codable, Equatable {
    case clearDay, clearNight, cloudy, rain, snow, wind

    static let windThresholdKmh: Double = 35.0

    var symbolName: String {
        switch self {
        case .clearDay: "sun.max.fill"
        case .clearNight: "moon.stars.fill"
        case .cloudy: "cloud.fill"
        case .rain: "cloud.rain.fill"
        case .snow: "snowflake"
        case .wind: "wind"
        }
    }

    func color(in scheme: ColorScheme) -> Color {
        switch self {
        case .clearDay:
            return scheme == .dark
                ? Color(red: 1.0, green: 0.78, blue: 0.25)
                : Color(red: 0.85, green: 0.50, blue: 0.02)
        case .clearNight:
            return scheme == .dark
                ? Color(red: 0.64, green: 0.68, blue: 1.0)
                : Color(red: 0.34, green: 0.36, blue: 0.72)
        case .cloudy:
            return scheme == .dark ? Color(white: 0.72) : Color(white: 0.42)
        case .rain:
            return scheme == .dark
                ? Color(red: 0.42, green: 0.72, blue: 1.0)
                : Color(red: 0.14, green: 0.48, blue: 0.86)
        case .snow:
            return scheme == .dark
                ? Color(red: 0.50, green: 0.86, blue: 1.0)
                : Color(red: 0.12, green: 0.58, blue: 0.78)
        case .wind:
            return scheme == .dark
                ? Color(red: 0.50, green: 0.80, blue: 0.84)
                : Color(red: 0.22, green: 0.52, blue: 0.56)
        }
    }

    func title(persian: Bool) -> String {
        switch self {
        case .clearDay: persian ? "آفتابی" : "Clear"
        case .clearNight: persian ? "شب صاف" : "Clear night"
        case .cloudy: persian ? "ابری" : "Cloudy"
        case .rain: persian ? "بارانی" : "Rain"
        case .snow: persian ? "برفی" : "Snow"
        case .wind: persian ? "بادی" : "Windy"
        }
    }

    /// Priority: snow > rain > strong wind > cloudy > clearNight / clearDay.
    static func classify(snow: Bool, rain: Bool, cloudy: Bool, isDay: Bool, windKmh: Double, forceWind: Bool = false) -> WeatherCondition {
        if snow { return .snow }
        if rain { return .rain }
        if forceWind || windKmh >= windThresholdKmh { return .wind }
        if cloudy { return .cloudy }
        return isDay ? .clearDay : .clearNight
    }
}

enum WeatherProvider: String, CaseIterable, Codable, Identifiable {
    case openMeteo
    case metNorway
    case wttrIn
    case openWeatherMap
    case weatherAPI

    var id: String { rawValue }

    var name: String {
        switch self {
        case .openMeteo: "Open-Meteo"
        case .metNorway: "MET Norway (Yr.no)"
        case .wttrIn: "wttr.in"
        case .openWeatherMap: "OpenWeatherMap"
        case .weatherAPI: "WeatherAPI.com"
        }
    }

    var requiresAPIKey: Bool {
        switch self {
        case .openMeteo, .metNorway, .wttrIn: false
        case .openWeatherMap, .weatherAPI: true
        }
    }

    func pickerTitle(persian: Bool) -> String {
        guard requiresAPIKey else { return name }
        return persian ? "\(name) (کلید API رایگان)" : "\(name) (Free API key)"
    }

    var apiKeyURL: URL? {
        switch self {
        case .openWeatherMap: URL(string: "https://home.openweathermap.org/api_keys")
        case .weatherAPI: URL(string: "https://www.weatherapi.com/signup.aspx")
        case .openMeteo, .metNorway, .wttrIn: nil
        }
    }

    func request(for city: WeatherCity, apiKey: String?, userAgent: String, lastModified: String? = nil) throws -> URLRequest {
        let lat = String(format: "%.4f", city.lat)
        let lon = String(format: "%.4f", city.lon)
        let url: URL
        switch self {
        case .openMeteo:
            var c = URLComponents(string: "https://api.open-meteo.com/v1/forecast")!
            c.queryItems = [
                URLQueryItem(name: "latitude", value: lat),
                URLQueryItem(name: "longitude", value: lon),
                URLQueryItem(name: "current", value: "temperature_2m,weather_code,wind_speed_10m,is_day"),
                URLQueryItem(name: "wind_speed_unit", value: "kmh")
            ]
            url = c.url!
        case .metNorway:
            var c = URLComponents(string: "https://api.met.no/weatherapi/locationforecast/2.0/compact")!
            c.queryItems = [
                URLQueryItem(name: "lat", value: lat),
                URLQueryItem(name: "lon", value: lon)
            ]
            url = c.url!
        case .wttrIn:
            url = URL(string: "https://wttr.in/\(lat),\(lon)?format=j1")!
        case .openWeatherMap:
            let key = (apiKey ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            guard !key.isEmpty else { throw WeatherError.missingAPIKey }
            var c = URLComponents(string: "https://api.openweathermap.org/data/2.5/weather")!
            c.queryItems = [
                URLQueryItem(name: "lat", value: lat),
                URLQueryItem(name: "lon", value: lon),
                URLQueryItem(name: "units", value: "metric"),
                URLQueryItem(name: "appid", value: key)
            ]
            url = c.url!
        case .weatherAPI:
            let key = (apiKey ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            guard !key.isEmpty else { throw WeatherError.missingAPIKey }
            var c = URLComponents(string: "https://api.weatherapi.com/v1/current.json")!
            c.queryItems = [
                URLQueryItem(name: "key", value: key),
                URLQueryItem(name: "q", value: "\(lat),\(lon)"),
                URLQueryItem(name: "aqi", value: "no")
            ]
            url = c.url!
        }

        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 15)
        request.setValue(userAgent, forHTTPHeaderField: "User-Agent")
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if self == .metNorway, let lastModified, !lastModified.isEmpty {
            request.setValue(lastModified, forHTTPHeaderField: "If-Modified-Since")
        }
        return request
    }

    func parse(data: Data, city: WeatherCity, now: Date = Date()) throws -> WeatherSnapshot {
        switch self {
        case .openMeteo:
            return try Self.parseOpenMeteo(data: data, city: city, now: now)
        case .metNorway:
            return try Self.parseMetNorway(data: data, city: city, now: now)
        case .wttrIn:
            return try Self.parseWttrIn(data: data, city: city, now: now)
        case .openWeatherMap:
            return try Self.parseOpenWeatherMap(data: data, city: city, now: now)
        case .weatherAPI:
            return try Self.parseWeatherAPI(data: data, city: city, now: now)
        }
    }

    // MARK: - Provider Decoders

    private struct OpenMeteoResponse: Decodable {
        struct Current: Decodable {
            let temperature_2m: Double
            let weather_code: Int
            let wind_speed_10m: Double?
            let is_day: Int?
        }
        let current: Current
    }

    private static func parseOpenMeteo(data: Data, city: WeatherCity, now: Date) throws -> WeatherSnapshot {
        let decoded = try JSONDecoder().decode(OpenMeteoResponse.self, from: data)
        let current = decoded.current
        let code = current.weather_code
        let wind = max(0, current.wind_speed_10m ?? 0)
        let isDay = (current.is_day ?? 1) != 0
        let snow = [71, 73, 75, 77, 85, 86].contains(code)
        let rain = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].contains(code)
        let cloudy = [2, 3, 45, 48].contains(code)
        let condition = WeatherCondition.classify(snow: snow, rain: rain, cloudy: cloudy, isDay: isDay, windKmh: wind)
        return WeatherSnapshot(
            cityID: city.id,
            provider: .openMeteo,
            temperatureCelsius: current.temperature_2m,
            windSpeedKmh: wind,
            isDay: isDay,
            condition: condition,
            fetchedAt: now
        )
    }

    private struct MetNorwayResponse: Decodable {
        struct Properties: Decodable {
            struct Entry: Decodable {
                struct DataBlock: Decodable {
                    struct Instant: Decodable {
                        struct Details: Decodable {
                            let air_temperature: Double?
                            let wind_speed: Double?
                        }
                        let details: Details
                    }
                    struct ForecastPeriod: Decodable {
                        struct Summary: Decodable {
                            let symbol_code: String?
                        }
                        let summary: Summary?
                    }
                    let instant: Instant
                    let next_1_hours: ForecastPeriod?
                    let next_6_hours: ForecastPeriod?
                    let next_12_hours: ForecastPeriod?
                }
                let data: DataBlock
            }
            let timeseries: [Entry]
        }
        let properties: Properties
    }

    private static func parseMetNorway(data: Data, city: WeatherCity, now: Date) throws -> WeatherSnapshot {
        let decoded = try JSONDecoder().decode(MetNorwayResponse.self, from: data)
        guard let first = decoded.properties.timeseries.first,
              let temp = first.data.instant.details.air_temperature else {
            throw WeatherError.invalidResponse
        }
        let windKmh = max(0, (first.data.instant.details.wind_speed ?? 0) * 3.6)
        let symbol = (first.data.next_1_hours?.summary?.symbol_code
                      ?? first.data.next_6_hours?.summary?.symbol_code
                      ?? first.data.next_12_hours?.summary?.symbol_code
                      ?? "clearsky_day").lowercased()
        let isDay = !symbol.contains("_night")
        let snow = symbol.contains("snow") || symbol.contains("sleet")
        let rain = symbol.contains("rain") || symbol.contains("thunder")
        let cloudy = symbol.contains("cloudy") || symbol.contains("fog")
        let condition = WeatherCondition.classify(snow: snow, rain: rain, cloudy: cloudy, isDay: isDay, windKmh: windKmh)
        return WeatherSnapshot(
            cityID: city.id,
            provider: .metNorway,
            temperatureCelsius: temp,
            windSpeedKmh: windKmh,
            isDay: isDay,
            condition: condition,
            fetchedAt: now
        )
    }

    private struct WttrResponse: Decodable {
        struct CurrentCondition: Decodable {
            let temp_C: String
            let weatherCode: String
            let windspeedKmph: String?
            let localObsDateTime: String?
        }
        struct DayBlock: Decodable {
            struct Astronomy: Decodable {
                let sunrise: String?
                let sunset: String?
            }
            let astronomy: [Astronomy]?
        }
        let current_condition: [CurrentCondition]
        let weather: [DayBlock]?
    }

    private static func parseWttrIn(data: Data, city: WeatherCity, now: Date) throws -> WeatherSnapshot {
        let decoded = try JSONDecoder().decode(WttrResponse.self, from: data)
        guard let current = decoded.current_condition.first,
              let temp = Double(current.temp_C.trimmingCharacters(in: .whitespaces)),
              let code = Int(current.weatherCode.trimmingCharacters(in: .whitespaces)) else {
            throw WeatherError.invalidResponse
        }
        let wind = max(0, Double(current.windspeedKmph?.trimmingCharacters(in: .whitespaces) ?? "0") ?? 0)
        let isDay = wttrIsDay(
            localObs: current.localObsDateTime,
            sunrise: decoded.weather?.first?.astronomy?.first?.sunrise,
            sunset: decoded.weather?.first?.astronomy?.first?.sunset,
            city: city,
            now: now
        )
        let snowCodes: Set<Int> = [179, 182, 185, 227, 230, 317, 320, 323, 326, 329, 332, 335, 338, 350, 362, 365, 368, 371, 374, 377, 392, 395]
        let rainCodes: Set<Int> = [176, 200, 263, 266, 281, 284, 293, 296, 299, 302, 305, 308, 311, 314, 353, 356, 359, 386, 389]
        let cloudyCodes: Set<Int> = [116, 119, 122, 143, 248, 260]
        let condition = WeatherCondition.classify(
            snow: snowCodes.contains(code),
            rain: rainCodes.contains(code),
            cloudy: cloudyCodes.contains(code),
            isDay: isDay,
            windKmh: wind
        )
        return WeatherSnapshot(
            cityID: city.id,
            provider: .wttrIn,
            temperatureCelsius: temp,
            windSpeedKmh: wind,
            isDay: isDay,
            condition: condition,
            fetchedAt: now
        )
    }

    private static func wttrIsDay(localObs: String?, sunrise: String?, sunset: String?, city: WeatherCity, now: Date) -> Bool {
        if let obsMin = parseWttrClockMinutes(localObs),
           let riseMin = parseWttrClockMinutes(sunrise),
           let setMin = parseWttrClockMinutes(sunset) {
            return obsMin >= riseMin && obsMin < setMin
        }
        // Fallback solar-time estimate using longitude (15 deg = 1 hour from UTC).
        let utcSeconds = now.timeIntervalSince1970.truncatingRemainder(dividingBy: 86400)
        let solarHours = ((utcSeconds / 3600.0) + (city.lon / 15.0) + 24.0).truncatingRemainder(dividingBy: 24.0)
        return solarHours >= 6.0 && solarHours < 18.0
    }

    private static func parseWttrClockMinutes(_ raw: String?) -> Int? {
        guard let raw else { return nil }
        // Matches e.g. "06:42 AM", "05:19 PM", or "2026-12-05 02:30 PM"
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        let parts = trimmed.split(separator: " ")
        guard parts.count >= 2 else { return nil }
        let ampm = parts.last!.uppercased()
        guard ampm == "AM" || ampm == "PM" else { return nil }
        let hm = parts[parts.count - 2].split(separator: ":")
        guard hm.count == 2, var h = Int(hm[0]), let m = Int(hm[1]), (1...12).contains(h), (0...59).contains(m) else {
            return nil
        }
        if ampm == "AM" {
            if h == 12 { h = 0 }
        } else {
            if h != 12 { h += 12 }
        }
        return h * 60 + m
    }

    private struct OpenWeatherMapResponse: Decodable {
        struct Main: Decodable { let temp: Double }
        struct Wind: Decodable { let speed: Double? }
        struct WeatherItem: Decodable { let id: Int; let icon: String? }
        struct Sys: Decodable { let sunrise: Double?; let sunset: Double? }
        let main: Main
        let wind: Wind?
        let weather: [WeatherItem]
        let sys: Sys?
        let dt: Double?
    }

    private static func parseOpenWeatherMap(data: Data, city: WeatherCity, now: Date) throws -> WeatherSnapshot {
        let decoded = try JSONDecoder().decode(OpenWeatherMapResponse.self, from: data)
        guard let item = decoded.weather.first else { throw WeatherError.invalidResponse }
        let windKmh = max(0, (decoded.wind?.speed ?? 0) * 3.6)
        let isDay: Bool
        if let icon = item.icon, icon.hasSuffix("n") {
            isDay = false
        } else if let icon = item.icon, icon.hasSuffix("d") {
            isDay = true
        } else if let rise = decoded.sys?.sunrise, let set = decoded.sys?.sunset {
            let t = decoded.dt ?? now.timeIntervalSince1970
            isDay = t >= rise && t < set
        } else {
            isDay = true
        }
        let id = item.id
        let snow = (600...699).contains(id)
        let rain = (200...599).contains(id)
        let forceWind = id == 771 || id == 781
        let cloudy = (700...770).contains(id) || (802...804).contains(id)
        let condition = WeatherCondition.classify(
            snow: snow,
            rain: rain,
            cloudy: cloudy,
            isDay: isDay,
            windKmh: windKmh,
            forceWind: forceWind
        )
        return WeatherSnapshot(
            cityID: city.id,
            provider: .openWeatherMap,
            temperatureCelsius: decoded.main.temp,
            windSpeedKmh: windKmh,
            isDay: isDay,
            condition: condition,
            fetchedAt: now
        )
    }

    private struct WeatherAPIResponse: Decodable {
        struct Current: Decodable {
            struct Condition: Decodable { let code: Int }
            let temp_c: Double
            let is_day: Int
            let wind_kph: Double?
            let condition: Condition
        }
        let current: Current
    }

    private static func parseWeatherAPI(data: Data, city: WeatherCity, now: Date) throws -> WeatherSnapshot {
        let decoded = try JSONDecoder().decode(WeatherAPIResponse.self, from: data)
        let current = decoded.current
        let code = current.condition.code
        let wind = max(0, current.wind_kph ?? 0)
        let isDay = current.is_day != 0
        let snowCodes: Set<Int> = [1066, 1069, 1072, 1114, 1117, 1204, 1207, 1210, 1213, 1216, 1219, 1222, 1225, 1237, 1249, 1252, 1255, 1258, 1261, 1264, 1279, 1282]
        let rainCodes: Set<Int> = [1063, 1087, 1150, 1153, 1168, 1171, 1180, 1183, 1186, 1189, 1192, 1195, 1198, 1201, 1240, 1243, 1246, 1273, 1276]
        let cloudyCodes: Set<Int> = [1003, 1006, 1009, 1030, 1135, 1147]
        let condition = WeatherCondition.classify(
            snow: snowCodes.contains(code),
            rain: rainCodes.contains(code),
            cloudy: cloudyCodes.contains(code),
            isDay: isDay,
            windKmh: wind
        )
        return WeatherSnapshot(
            cityID: city.id,
            provider: .weatherAPI,
            temperatureCelsius: current.temp_c,
            windSpeedKmh: wind,
            isDay: isDay,
            condition: condition,
            fetchedAt: now
        )
    }
}

struct WeatherSnapshot: Codable, Equatable {
    let cityID: String
    let provider: WeatherProvider
    let temperatureCelsius: Double
    let windSpeedKmh: Double
    let isDay: Bool
    let condition: WeatherCondition
    let fetchedAt: Date
}

enum WeatherError: Error, Equatable {
    case missingAPIKey
    case unauthorized
    case rateLimited
    case httpStatus(Int)
    case invalidResponse
    case network

    func message(persian: Bool) -> String {
        switch self {
        case .missingAPIKey:
            return persian ? "کلید API این سرویس هنوز وارد نشده است." : "Enter a free API key for this provider."
        case .unauthorized:
            return persian ? "کلید API نامعتبر یا غیرفعال است." : "The API key was rejected or is invalid."
        case .rateLimited:
            return persian ? "محدودیت درخواست سرویس موقتاً پر شده است." : "Provider rate limit reached. Retrying later."
        case .httpStatus(let code):
            return persian ? "پاسخ نامعتبر از سرویس (کد \(digits(code)))." : "Weather provider returned HTTP \(code)."
        case .invalidResponse:
            return persian ? "داده‌های دریافتی قابل خواندن نبودند." : "Couldn’t read the weather response."
        case .network:
            return persian ? "اتصال به سرویس آب‌وهوا ممکن نبود." : "Couldn’t reach the weather service."
        }
    }
}

enum WeatherCityCatalog {
    static let all: [WeatherCity] = loadBundledCities()

    static func loadBundledCities() -> [WeatherCity] {
        let candidates: [URL?] = [
            Bundle.main.url(forResource: "cities", withExtension: "json"),
            URL(fileURLWithPath: FileManager.default.currentDirectoryPath).appendingPathComponent("Resources/cities.json")
        ]
        for case let url? in candidates {
            if let data = try? Data(contentsOf: url),
               let cities = try? JSONDecoder().decode([WeatherCity].self, from: data),
               !cities.isEmpty {
                return cities
            }
        }
        return [.tehran]
    }

    static func city(withID id: String) -> WeatherCity? {
        all.first { $0.id == id }
    }

    static func filter(_ cities: [WeatherCity], query: String) -> [WeatherCity] {
        let needle = normalizeSearchText(query)
        guard !needle.isEmpty else { return cities }
        let compactNeedle = needle.replacingOccurrences(of: " ", with: "")
        var ranked: [(rank: Int, index: Int, city: WeatherCity)] = []
        for (index, city) in cities.enumerated() {
            let en = normalizeSearchText(city.en)
            let fa = normalizeSearchText(city.fa)
            let countryEn = normalizeSearchText(city.countryEn)
            let countryFa = normalizeSearchText(city.countryFa)
            let enCompact = en.replacingOccurrences(of: " ", with: "")
            let faCompact = fa.replacingOccurrences(of: " ", with: "")

            if en.hasPrefix(needle) || fa.hasPrefix(needle) || enCompact.hasPrefix(compactNeedle) || faCompact.hasPrefix(compactNeedle) {
                ranked.append((0, index, city))
            } else if en.contains(needle) || fa.contains(needle) || enCompact.contains(compactNeedle) || faCompact.contains(compactNeedle) {
                ranked.append((1, index, city))
            } else if countryEn.contains(needle) || countryFa.contains(needle) {
                ranked.append((2, index, city))
            }
        }
        return ranked.sorted { a, b in
            a.rank != b.rank ? a.rank < b.rank : a.index < b.index
        }.map(\.city)
    }

    private struct GeocodingResponse: Decodable {
        struct Item: Decodable {
            let id: Int
            let name: String
            let country: String?
            let admin1: String?
            let latitude: Double
            let longitude: Double
            let timezone: String?
        }
        let results: [Item]?
    }

    static func searchOnline(query: String, userAgent: String) async throws -> [WeatherCity] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.count >= 2 else { return [] }
        var c = URLComponents(string: "https://geocoding-api.open-meteo.com/v1/search")!
        c.queryItems = [
            URLQueryItem(name: "name", value: trimmed),
            URLQueryItem(name: "count", value: "8"),
            URLQueryItem(name: "language", value: "en"),
            URLQueryItem(name: "format", value: "json")
        ]
        var req = URLRequest(url: c.url!, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        req.setValue(userAgent, forHTTPHeaderField: "User-Agent")
        let (data, response) = try await URLSession.shared.data(for: req)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else {
            throw WeatherError.network
        }
        let decoded = try JSONDecoder().decode(GeocodingResponse.self, from: data)
        return (decoded.results ?? []).map { item in
            let country = [item.admin1, item.country]
                .compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
                .filter { !$0.isEmpty }
                .joined(separator: ", ")
            return WeatherCity(
                id: "geo-\(item.id)",
                en: item.name,
                fa: item.name,
                countryEn: country,
                countryFa: country,
                lat: item.latitude,
                lon: item.longitude,
                tz: item.timezone
            )
        }
    }
}

/// Stores optional personal API keys locally in Application Support (0600 permissions),
/// separate from UserDefaults and never included in LocalBackup exports.
enum WeatherAPIKeyStore {
    private static var fileURL: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        return base.appendingPathComponent("local.jey.DalCalendar/weather-keys.json")
    }

    static func load(for provider: WeatherProvider) -> String {
        guard provider.requiresAPIKey,
              let data = try? Data(contentsOf: fileURL),
              let dict = try? JSONDecoder().decode([String: String].self, from: data) else {
            return ""
        }
        return dict[provider.rawValue] ?? ""
    }

    static func save(_ key: String, for provider: WeatherProvider) {
        guard provider.requiresAPIKey else { return }
        var dict: [String: String] = [:]
        if let data = try? Data(contentsOf: fileURL),
           let existing = try? JSONDecoder().decode([String: String].self, from: data) {
            dict = existing
        }
        let trimmed = key.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty {
            dict.removeValue(forKey: provider.rawValue)
        } else {
            dict[provider.rawValue] = trimmed
        }
        let folder = fileURL.deletingLastPathComponent()
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        if let encoded = try? JSONEncoder().encode(dict) {
            try? encoded.write(to: fileURL, options: .atomic)
            try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: fileURL.path)
        }
    }
}

@MainActor final class WeatherService: ObservableObject {
    static let shared = WeatherService()
    private static let cacheKey = "weatherCachedSnapshot"
    static let maxDisplayAgeSeconds: TimeInterval = 6 * 3600
    static let staleTooltipAgeSeconds: TimeInterval = 3 * 3600
    private static let manualCooldownSeconds: TimeInterval = 60

    @Published private(set) var snapshot: WeatherSnapshot?
    @Published private(set) var isRefreshing = false
    @Published private(set) var lastError: WeatherError?

    private weak var boundOptions: Options?
    private var cancellables: Set<AnyCancellable> = []
    private var refreshTimer: Timer?
    private var activeTask: Task<Void, Never>?
    private var wakeObserver: NSObjectProtocol?
    private var consecutiveFailures = 0
    private var nextAllowedRetry: Date = .distantPast
    private var lastManualTrigger: Date = .distantPast
    private var metNorwayExpires: Date?
    private var metNorwayLastModified: String?

    var userAgent: String {
        let ver = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.5.0"
        return "DalCalendar/\(ver) (https://github.com/mrkheradmand/DalCalendar)"
    }

    init() {
        if let data = UserDefaults.standard.data(forKey: Self.cacheKey),
           let cached = try? JSONDecoder().decode(WeatherSnapshot.self, from: data) {
            snapshot = cached
        }
    }

    static func shouldShowWeatherBadge(
        weatherEnabled: Bool,
        cityID: String,
        snapshot: WeatherSnapshot?,
        now: Date = Date()
    ) -> Bool {
        guard weatherEnabled, let snapshot else { return false }
        guard snapshot.cityID == cityID else { return false }
        let age = now.timeIntervalSince(snapshot.fetchedAt)
        return age >= -300 && age <= maxDisplayAgeSeconds
    }

    func visibleSnapshot(for options: Options, now: Date = Date()) -> WeatherSnapshot? {
        guard !options.checkpoint,
              Self.shouldShowWeatherBadge(
                weatherEnabled: options.weatherEnabled,
                cityID: options.weatherCity.id,
                snapshot: snapshot,
                now: now
              ) else { return nil }
        return snapshot
    }

    func start(options: Options) {
        guard !options.checkpoint else { return }
        boundOptions = options
        cancellables.removeAll()

        options.$weatherEnabled
            .dropFirst()
            .sink { [weak self] _ in
                DispatchQueue.main.async { self?.handleConfigurationChange(immediateFetch: true) }
            }
            .store(in: &cancellables)

        options.$weatherCity
            .dropFirst()
            .sink { [weak self] _ in
                DispatchQueue.main.async { self?.handleConfigurationChange(immediateFetch: true) }
            }
            .store(in: &cancellables)

        options.$weatherProvider
            .dropFirst()
            .sink { [weak self] _ in
                DispatchQueue.main.async { self?.handleConfigurationChange(immediateFetch: true) }
            }
            .store(in: &cancellables)

        options.$weatherRefreshMinutes
            .dropFirst()
            .sink { [weak self] _ in
                DispatchQueue.main.async { self?.rescheduleTimer() }
            }
            .store(in: &cancellables)

        if wakeObserver == nil {
            wakeObserver = NSWorkspace.shared.notificationCenter.addObserver(
                forName: NSWorkspace.didWakeNotification,
                object: nil,
                queue: .main
            ) { [weak self] _ in
                Task { @MainActor [weak self] in
                    try? await Task.sleep(nanoseconds: 5_000_000_000)
                    self?.refreshIfNeeded()
                }
            }
        }

        rescheduleTimer()
        if options.weatherEnabled {
            refreshIfNeeded()
        }
    }

    func handleAPIKeyUpdated() {
        handleConfigurationChange(immediateFetch: true)
    }

    private func handleConfigurationChange(immediateFetch: Bool) {
        guard let options = boundOptions, !options.checkpoint else { return }
        activeTask?.cancel()
        activeTask = nil
        isRefreshing = false
        metNorwayExpires = nil
        metNorwayLastModified = nil
        consecutiveFailures = 0
        nextAllowedRetry = .distantPast
        rescheduleTimer()
        if !options.weatherEnabled {
            lastError = nil
            return
        }
        if immediateFetch {
            fetch(options: options, respectExpiry: false)
        }
    }

    private func rescheduleTimer() {
        refreshTimer?.invalidate()
        refreshTimer = nil
        guard let options = boundOptions, !options.checkpoint, options.weatherEnabled else { return }
        let interval = options.weatherRefreshMinutes.seconds
        refreshTimer = Timer.scheduledTimer(withTimeInterval: interval, repeats: true) { [weak self] _ in
            Task { @MainActor in self?.refreshIfNeeded() }
        }
    }

    func refreshIfNeeded() {
        guard let options = boundOptions, !options.checkpoint, options.weatherEnabled else { return }
        let now = Date()
        guard now >= nextAllowedRetry else { return }
        if let current = snapshot,
           current.cityID == options.weatherCity.id,
           current.provider == options.weatherProvider,
           now.timeIntervalSince(current.fetchedAt) < options.weatherRefreshMinutes.seconds {
            return
        }
        if options.weatherProvider == .metNorway, let expires = metNorwayExpires, now < expires,
           snapshot?.cityID == options.weatherCity.id, snapshot?.provider == .metNorway {
            return
        }
        fetch(options: options, respectExpiry: true)
    }

    func refreshManually(enforceCooldown: Bool = false) {
        guard let options = boundOptions, !options.checkpoint, options.weatherEnabled else { return }
        let now = Date()
        if enforceCooldown && now.timeIntervalSince(lastManualTrigger) < Self.manualCooldownSeconds {
            return
        }
        lastManualTrigger = now
        consecutiveFailures = 0
        nextAllowedRetry = .distantPast
        fetch(options: options, respectExpiry: false)
    }

    private func fetch(options: Options, respectExpiry: Bool) {
        let city = options.weatherCity
        let provider = options.weatherProvider
        let apiKey = provider.requiresAPIKey ? WeatherAPIKeyStore.load(for: provider) : nil
        let ua = userAgent
        let lastMod = (respectExpiry && provider == .metNorway) ? metNorwayLastModified : nil

        activeTask?.cancel()
        isRefreshing = true
        lastError = nil

        activeTask = Task { [weak self] in
            guard let self else { return }
            do {
                let request = try provider.request(for: city, apiKey: apiKey, userAgent: ua, lastModified: lastMod)
                let (data, response) = try await URLSession.shared.data(for: request)
                guard !Task.isCancelled else { return }
                let http = response as? HTTPURLResponse
                let status = http?.statusCode ?? 0

                if provider == .metNorway, status == 304, let current = self.snapshot, current.cityID == city.id {
                    self.updateMetNorwayHeaders(from: http)
                    let refreshed = WeatherSnapshot(
                        cityID: current.cityID,
                        provider: current.provider,
                        temperatureCelsius: current.temperatureCelsius,
                        windSpeedKmh: current.windSpeedKmh,
                        isDay: current.isDay,
                        condition: current.condition,
                        fetchedAt: Date()
                    )
                    self.applySuccess(refreshed, options: options)
                    return
                }

                if status == 401 || status == 403 {
                    throw provider.requiresAPIKey ? WeatherError.unauthorized : WeatherError.httpStatus(status)
                }
                if status == 429 {
                    throw WeatherError.rateLimited
                }
                guard status == 200 else {
                    throw WeatherError.httpStatus(status)
                }

                if provider == .metNorway {
                    self.updateMetNorwayHeaders(from: http)
                }
                let parsed = try provider.parse(data: data, city: city, now: Date())
                guard !Task.isCancelled else { return }
                self.applySuccess(parsed, options: options)
            } catch let error as WeatherError {
                guard !Task.isCancelled else { return }
                self.applyFailure(error)
            } catch is DecodingError {
                guard !Task.isCancelled else { return }
                self.applyFailure(.invalidResponse)
            } catch {
                guard !Task.isCancelled else { return }
                self.applyFailure(.network)
            }
        }
    }

    private func applySuccess(_ next: WeatherSnapshot, options: Options) {
        // Ignore stale completion if user switched city/provider in the meantime.
        guard options.weatherCity.id == next.cityID, options.weatherProvider == next.provider else {
            isRefreshing = false
            activeTask = nil
            return
        }
        snapshot = next
        lastError = nil
        consecutiveFailures = 0
        nextAllowedRetry = .distantPast
        isRefreshing = false
        activeTask = nil
        if let encoded = try? JSONEncoder().encode(next) {
            UserDefaults.standard.set(encoded, forKey: Self.cacheKey)
        }
    }

    private func applyFailure(_ error: WeatherError) {
        lastError = error
        isRefreshing = false
        activeTask = nil
        if error == .missingAPIKey || error == .unauthorized {
            nextAllowedRetry = Date().addingTimeInterval(3600)
            return
        }
        consecutiveFailures += 1
        let delays: [TimeInterval] = [120, 300, 900]
        let delay = delays[min(consecutiveFailures - 1, delays.count - 1)]
        nextAllowedRetry = Date().addingTimeInterval(delay)
    }

    private func updateMetNorwayHeaders(from response: HTTPURLResponse?) {
        guard let response else { return }
        if let mod = response.value(forHTTPHeaderField: "Last-Modified") {
            metNorwayLastModified = mod
        }
        if let exp = response.value(forHTTPHeaderField: "Expires") {
            let fmt = DateFormatter()
            fmt.locale = Locale(identifier: "en_US_POSIX")
            fmt.timeZone = TimeZone(secondsFromGMT: 0)
            fmt.dateFormat = "EEE, dd MMM yyyy HH:mm:ss zzz"
            metNorwayExpires = fmt.date(from: exp)
        }
    }

    func tooltipText(for snapshot: WeatherSnapshot, options: Options, now: Date = Date()) -> String {
        let fa = options.fa
        let city = options.weatherCity.cityName(persian: fa)
        let cond = snapshot.condition.title(persian: fa)
        let temp = options.weatherUnit.fullTemperature(fromCelsius: snapshot.temperatureCelsius, persian: fa)
        let wind = Int(snapshot.windSpeedKmh.rounded())
        let windStr = fa ? "باد \(digits(wind)) کیلومتر/ساعت" : "Wind \(wind) km/h"
        let ageMinutes = max(0, Int(now.timeIntervalSince(snapshot.fetchedAt) / 60))
        let updated: String
        if ageMinutes < 1 {
            updated = fa ? "هم‌اکنون" : "Just now"
        } else if ageMinutes < 60 {
            updated = fa ? "\(digits(ageMinutes)) دقیقه پیش" : "\(ageMinutes)m ago"
        } else {
            let hours = ageMinutes / 60
            updated = fa ? "\(digits(hours)) ساعت پیش" : "\(hours)h ago"
        }
        let staleSuffix = now.timeIntervalSince(snapshot.fetchedAt) >= Self.staleTooltipAgeSeconds
            ? (fa ? " · قدیمی" : " · Stale")
            : ""
        let hint = fa ? "برای به‌روزرسانی کلیک کنید" : "Click to refresh"
        return "\(city) · \(cond) · \(temp) · \(windStr) · \(updated)\(staleSuffix) (\(snapshot.provider.name)) — \(hint)"
    }
}
