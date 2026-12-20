import Foundation

@main struct WeatherChecks {
    @MainActor static func main() throws {
        // 1. Bundled city catalog integrity
        let cities = WeatherCityCatalog.all
        precondition(cities.count >= 200, "Expected at least 200 bundled cities, got \(cities.count)")
        precondition(Set(cities.map(\.id)).count == cities.count, "Duplicate city IDs in cities.json")
        precondition(cities.allSatisfy(\.isValidCoordinate), "Invalid coordinates in cities.json")
        precondition(WeatherCityCatalog.city(withID: "tehran-ir") != nil)
        precondition(WeatherCityCatalog.city(withID: "toronto-ca") != nil)

        // 2. Bilingual & normalized city search
        precondition(WeatherCityCatalog.filter(cities, query: "tehran").first?.id == "tehran-ir")
        precondition(WeatherCityCatalog.filter(cities, query: "sao paulo").contains { $0.id == "sao-paulo-br" })
        precondition(WeatherCityCatalog.filter(cities, query: "dusseldorf").contains { $0.id == "dusseldorf-de" })
        precondition(WeatherCityCatalog.filter(cities, query: "تهران").first?.id == "tehran-ir")
        // Arabic Yeh / Kaf normalization and ZWNJ / space collapsing
        precondition(WeatherCityCatalog.filter(cities, query: "شيراز").first?.id == "shiraz-ir")
        precondition(WeatherCityCatalog.filter(cities, query: "كاشان").first?.id == "kashan-ir")
        precondition(WeatherCityCatalog.filter(cities, query: "بندر عباس").first?.id == "bandar-abbas-ir")
        precondition(WeatherCityCatalog.filter(cities, query: "لس انجلس").first?.id == "los-angeles-us")
        precondition(WeatherCityCatalog.filter(cities, query: "کانادا").contains { $0.id == "vancouver-ca" })

        // 3. Temperature conversion & Persian/English formatting
        precondition(TemperatureUnit.celsius.shortTemperature(fromCelsius: 24.4, persian: false) == "24°")
        precondition(TemperatureUnit.celsius.shortTemperature(fromCelsius: 24.4, persian: true) == "۲۴°")
        precondition(TemperatureUnit.celsius.shortTemperature(fromCelsius: -3.2, persian: false) == "-3°")
        precondition(TemperatureUnit.celsius.shortTemperature(fromCelsius: -3.2, persian: true) == "−۳°")
        precondition(TemperatureUnit.fahrenheit.shortTemperature(fromCelsius: 0, persian: false) == "32°")
        precondition(TemperatureUnit.fahrenheit.shortTemperature(fromCelsius: 25, persian: true) == "۷۷°")

        // 4. Condition priority (snow > rain > wind >= 35 > cloudy > clearNight/clearDay)
        precondition(WeatherCondition.classify(snow: true, rain: true, cloudy: true, isDay: true, windKmh: 50) == .snow)
        precondition(WeatherCondition.classify(snow: false, rain: true, cloudy: true, isDay: false, windKmh: 50) == .rain)
        precondition(WeatherCondition.classify(snow: false, rain: false, cloudy: true, isDay: true, windKmh: 40) == .wind)
        precondition(WeatherCondition.classify(snow: false, rain: false, cloudy: true, isDay: false, windKmh: 10) == .cloudy)
        precondition(WeatherCondition.classify(snow: false, rain: false, cloudy: false, isDay: false, windKmh: 10) == .clearNight)
        precondition(WeatherCondition.classify(snow: false, rain: false, cloudy: false, isDay: true, windKmh: 10) == .clearDay)

        let city = WeatherCity.tehran
        let now = Date(timeIntervalSince1970: 1_765_000_000)

        // 5. Open-Meteo parser (day clear, night clear, snow, wind override)
        let omClearDay = #"{"current":{"temperature_2m":23.6,"weather_code":0,"wind_speed_10m":12.0,"is_day":1}}"#.data(using: .utf8)!
        let omSnap1 = try WeatherProvider.openMeteo.parse(data: omClearDay, city: city, now: now)
        precondition(omSnap1.condition == .clearDay && omSnap1.temperatureCelsius == 23.6)

        let omClearNight = #"{"current":{"temperature_2m":9.2,"weather_code":1,"wind_speed_10m":5.0,"is_day":0}}"#.data(using: .utf8)!
        let omSnap2 = try WeatherProvider.openMeteo.parse(data: omClearNight, city: city, now: now)
        precondition(omSnap2.condition == .clearNight)

        let omSnow = #"{"current":{"temperature_2m":-2.0,"weather_code":73,"wind_speed_10m":45.0,"is_day":1}}"#.data(using: .utf8)!
        let omSnap3 = try WeatherProvider.openMeteo.parse(data: omSnow, city: city, now: now)
        precondition(omSnap3.condition == .snow)

        let omWind = #"{"current":{"temperature_2m":18.0,"weather_code":2,"wind_speed_10m":38.5,"is_day":1}}"#.data(using: .utf8)!
        let omSnap4 = try WeatherProvider.openMeteo.parse(data: omWind, city: city, now: now)
        precondition(omSnap4.condition == .wind)

        // 6. MET Norway parser + headers
        let metReq = try WeatherProvider.metNorway.request(for: city, apiKey: nil, userAgent: "DalCalendar/1.5.0", lastModified: "Sat, 05 Dec 2026 10:00:00 GMT")
        precondition(metReq.value(forHTTPHeaderField: "User-Agent") == "DalCalendar/1.5.0")
        precondition(metReq.value(forHTTPHeaderField: "If-Modified-Since") == "Sat, 05 Dec 2026 10:00:00 GMT")

        let metRainJSON = """
        {"properties":{"timeseries":[{"data":{"instant":{"details":{"air_temperature":13.4,"wind_speed":4.0}},"next_1_hours":{"summary":{"symbol_code":"lightrain_day"}}}}]}}
        """.data(using: .utf8)!
        let metSnap = try WeatherProvider.metNorway.parse(data: metRainJSON, city: city, now: now)
        precondition(metSnap.condition == .rain && abs(metSnap.windSpeedKmh - 14.4) < 0.01)

        let metNightJSON = """
        {"properties":{"timeseries":[{"data":{"instant":{"details":{"air_temperature":7.0,"wind_speed":2.0}},"next_1_hours":{"summary":{"symbol_code":"clearsky_night"}}}}]}}
        """.data(using: .utf8)!
        let metNightSnap = try WeatherProvider.metNorway.parse(data: metNightJSON, city: city, now: now)
        precondition(metNightSnap.condition == .clearNight)

        // 7. wttr.in parser (astronomy day/night + WWO weather codes)
        let wttrNightJSON = """
        {"current_condition":[{"temp_C":"11","weatherCode":"113","windspeedKmph":"8","localObsDateTime":"2026-12-05 09:15 PM"}],"weather":[{"astronomy":[{"sunrise":"06:50 AM","sunset":"04:55 PM"}]}]}
        """.data(using: .utf8)!
        let wttrNightSnap = try WeatherProvider.wttrIn.parse(data: wttrNightJSON, city: city, now: now)
        precondition(wttrNightSnap.condition == .clearNight)

        let wttrCloudJSON = """
        {"current_condition":[{"temp_C":"17","weatherCode":"119","windspeedKmph":"14","localObsDateTime":"2026-12-05 01:30 PM"}],"weather":[{"astronomy":[{"sunrise":"06:50 AM","sunset":"04:55 PM"}]}]}
        """.data(using: .utf8)!
        let wttrCloudSnap = try WeatherProvider.wttrIn.parse(data: wttrCloudJSON, city: city, now: now)
        precondition(wttrCloudSnap.condition == .cloudy)

        // 8. OpenWeatherMap parser + missing key check
        do {
            _ = try WeatherProvider.openWeatherMap.request(for: city, apiKey: "   ", userAgent: "DalCalendar/1.5.0")
            preconditionFailure("Expected missingAPIKey error for OpenWeatherMap")
        } catch WeatherError.missingAPIKey {
            // expected
        }
        let owmJSON = #"{"main":{"temp":-4.5},"wind":{"speed":3.0},"weather":[{"id":601,"icon":"13n"}]}"#.data(using: .utf8)!
        let owmSnap = try WeatherProvider.openWeatherMap.parse(data: owmJSON, city: city, now: now)
        precondition(owmSnap.condition == .snow && !owmSnap.isDay)

        let owmSquallJSON = #"{"main":{"temp":19.0},"wind":{"speed":5.0},"weather":[{"id":771,"icon":"50d"}]}"#.data(using: .utf8)!
        let owmSquallSnap = try WeatherProvider.openWeatherMap.parse(data: owmSquallJSON, city: city, now: now)
        precondition(owmSquallSnap.condition == .wind)

        // 9. WeatherAPI.com parser + missing key check
        do {
            _ = try WeatherProvider.weatherAPI.request(for: city, apiKey: "", userAgent: "DalCalendar/1.5.0")
            preconditionFailure("Expected missingAPIKey error for WeatherAPI.com")
        } catch WeatherError.missingAPIKey {
            // expected
        }
        let wapiJSON = #"{"current":{"temp_c":14.2,"is_day":1,"wind_kph":20.0,"condition":{"code":1189}}}"#.data(using: .utf8)!
        let wapiSnap = try WeatherProvider.weatherAPI.parse(data: wapiJSON, city: city, now: now)
        precondition(wapiSnap.condition == .rain)

        // 10. Header badge visibility (independent of available updates)
        let freshSnap = WeatherSnapshot(
            cityID: city.id, provider: .openMeteo, temperatureCelsius: 22,
            windSpeedKmh: 10, isDay: true, condition: .clearDay, fetchedAt: now
        )
        precondition(WeatherService.shouldShowWeatherBadge(
            weatherEnabled: true, cityID: city.id, snapshot: freshSnap, now: now.addingTimeInterval(600)
        ) == true)
        precondition(WeatherService.shouldShowWeatherBadge(
            weatherEnabled: false, cityID: city.id, snapshot: freshSnap, now: now.addingTimeInterval(600)
        ) == false)
        precondition(WeatherService.shouldShowWeatherBadge(
            weatherEnabled: true, cityID: "london-gb", snapshot: freshSnap, now: now.addingTimeInterval(600)
        ) == false)
        precondition(WeatherService.shouldShowWeatherBadge(
            weatherEnabled: true, cityID: city.id, snapshot: freshSnap, now: now.addingTimeInterval(7 * 3600)
        ) == false, "Expired weather (>6h) should hide")

        // 11. LocalBackup round-trip & legacy compatibility (no API keys exported)
        let opts = Options(checkpoint: true)
        precondition(opts.weatherEnabled == false, "Weather must default to Off")
        opts.weatherEnabled = true
        opts.weatherCity = WeatherCityCatalog.city(withID: "toronto-ca")!
        opts.weatherProvider = .metNorway
        opts.weatherUnit = .fahrenheit
        opts.weatherRefreshMinutes = .oneHour

        let encodedBackup = try JSONEncoder().encode(LocalBackup(items: [], options: opts))
        let decodedBackup = try JSONDecoder().decode(LocalBackup.self, from: encodedBackup)
        try decodedBackup.validate()
        precondition(decodedBackup.weatherEnabled == true)
        precondition(decodedBackup.weatherCity?.id == "toronto-ca")
        precondition(decodedBackup.weatherProvider == .metNorway)
        precondition(decodedBackup.weatherUnit == .fahrenheit)
        precondition(decodedBackup.weatherRefreshMinutes == .oneHour)

        // Legacy backup missing all weather fields still decodes and validates
        let legacyJSON = """
        {"version":1,"items":[],"language":"fa","appearance":"light","persianPrimary":true,"secondary":true,"tehran":true,"names":true,"religious":true,"cultural":true,"followRegion":true,"us":false,"ca":false}
        """.data(using: .utf8)!
        let legacyBackup = try JSONDecoder().decode(LocalBackup.self, from: legacyJSON)
        try legacyBackup.validate()
        precondition(legacyBackup.weatherEnabled == nil && legacyBackup.weatherCity == nil)

        print("Weather catalog, 5 API parsers, 6 conditions, visibility, and backup checks passed.")
    }
}
