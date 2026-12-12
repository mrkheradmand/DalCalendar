import SwiftUI

private enum WidgetSampleKind: String, CaseIterable {
    case month
    case agenda
    case poster

    func title(persian: Bool) -> String {
        switch self {
        case .month: persian ? "ماهانه" : "Month"
        case .agenda: persian ? "برنامه" : "Agenda"
        case .poster: persian ? "رومیزی" : "Poster"
        }
    }
}

struct WidgetPreferences: View {
    @ObservedObject var opt: Options
    @ObservedObject var agenda: Agenda
    @ObservedObject private var weather = WeatherService.shared
    @Environment(\.colorScheme) private var systemScheme
    @State private var sampleKind: WidgetSampleKind = .month
    @State private var isRefreshing = false
    @State private var justRefreshed = false

    private var style: WidgetStyleConfig { opt.widgetStyle }
    private var previewScheme: ColorScheme { style.resolvedScheme(system: systemScheme) }
    private var accentColor: Color { style.accentColor(scheme: previewScheme, fallback: opt.countdownColor) }
    private var accentBarColor: Color { style.accentBarColor(scheme: previewScheme, fallback: opt.countdownColor) }
    private var cardFill: Color { style.cardFill(scheme: previewScheme, fallback: opt.countdownColor) }
    private var cardStroke: Color { style.cardStroke(scheme: previewScheme, fallback: opt.countdownColor) }
    private var pillFill: Color { style.pillFill(scheme: previewScheme) }
    private var dividerColor: Color { style.dividerColor(scheme: previewScheme) }
    private var holidayColor: Color { style.holidayColor(scheme: previewScheme, fallback: opt.countdownColor) }
    private var eventDotColor: Color { Color(.sRGB, red: 0.0, green: 0.53, blue: 1.0) }
    private var taskDotColor: Color { Color(.sRGB, red: 1.0, green: 0.68, blue: 0.14) }

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            livePreviewSection

            SettingsGroup(opt.t("سبک و رنگ ویجت‌ها", "Color style")) {
                presetGrid
                LabeledContent(opt.t("ظاهر ویجت‌ها", "Appearance")) {
                    Picker(opt.t("ظاهر ویجت‌ها", "Appearance"), selection: $opt.widgetAppearance) {
                        ForEach(WidgetAppearanceMode.allCases, id: \.self) { mode in
                            Text(mode.title(persian: opt.fa)).tag(mode)
                        }
                    }
                    .labelsHidden()
                    .fixedSize()
                }
                Toggle(opt.t("رنگ اختصاصی برای ویجت‌ها", "Custom widget accent color"), isOn: $opt.widgetUseCustomAccent)
                let accentTitle = opt.t("رنگ اصلی ویجت‌ها", "Widget accent color")
                LabeledContent(accentTitle) {
                    CountdownColorPicker(
                        title: accentTitle,
                        persian: opt.fa,
                        selection: opt.widgetUseCustomAccent ? $opt.widgetAccentColor : $opt.countdownColor
                    )
                }
                .disabled(!opt.widgetUseCustomAccent)
                .opacity(opt.widgetUseCustomAccent ? 1 : 0.55)
                if !opt.widgetUseCustomAccent {
                    Text(opt.t(
                        "در حالت خاموش، ویجت‌ها از رنگ شمارش معکوس در تب تقویم‌ها پیروی می‌کنند.",
                        "When off, widgets automatically match your Countdown color from the Calendars tab."
                    ))
                    .font(vaz(11.5))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                }
                LabeledContent(opt.t("رنگ تعطیلات و جمعه‌ها", "Holiday & weekend color")) {
                    HStack(spacing: 8) {
                        Circle()
                            .fill(holidayColor)
                            .frame(width: 9, height: 9)
                        Picker(opt.t("رنگ تعطیلات و جمعه‌ها", "Holiday & weekend color"), selection: $opt.widgetHolidayTone) {
                            ForEach(WidgetHolidayTone.allCases, id: \.self) { tone in
                                Text(tone.title(persian: opt.fa)).tag(tone)
                            }
                        }
                        .labelsHidden()
                        .fixedSize()
                    }
                }
            }

            SettingsGroup(opt.t("سطح و کنتراست", "Surface & contrast")) {
                LabeledContent(opt.t("کنتراست کارت‌های داخلی", "Inner card contrast")) {
                    segmentedPills(
                        items: WidgetCardContrast.allCases,
                        selection: $opt.widgetCardContrast,
                        label: { $0.title(persian: opt.fa) }
                    )
                }
            }

            SettingsGroup(opt.t("محتوای ویجت‌ها", "Widget content")) {
                Toggle(opt.t("نمایش نقطه‌های رویداد و کار در تقویم", "Show event & task dots on calendars"), isOn: $opt.widgetShowDots)
                Toggle(opt.t("نمایش تاریخ تقویم دوم در ویجت‌ها", "Show secondary calendar dates"), isOn: $opt.widgetShowSecondaryDates)
                Toggle(opt.t("نمایش آب‌وهوا در ویجت‌ها", "Show weather on widgets"), isOn: $opt.widgetShowWeather)
                if opt.widgetShowWeather && !opt.weatherEnabled {
                    Text(opt.t(
                        "برای نمایش دمای زنده، آب‌وهوا را در تب «آب‌وهوا» روشن کنید.",
                        "Turn on Weather in the Weather tab to display live temperatures."
                    ))
                    .font(vaz(11.5))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                }
                Toggle(opt.t("نمایش کارهای انجام‌شده در لیست ویجت", "Show completed tasks in widget agenda"), isOn: $opt.widgetShowCompletedTasks)
            }

            SettingsGroup(opt.t("همگام‌سازی و بازنشانی", "Sync & reset")) {
                HStack(spacing: 10) {
                    Button {
                        guard !isRefreshing else { return }
                        isRefreshing = true
                        justRefreshed = false
                        WidgetSnapshotSync.forceRefreshWidgets(
                            options: opt,
                            agenda: agenda,
                            weatherSnapshot: weather.snapshot
                        ) {
                            isRefreshing = false
                            justRefreshed = true
                            DispatchQueue.main.asyncAfter(deadline: .now() + 2.0) {
                                justRefreshed = false
                            }
                        }
                    } label: {
                        HStack(spacing: 5) {
                            if isRefreshing {
                                ProgressView().controlSize(.mini)
                            } else {
                                Image(systemName: justRefreshed ? "checkmark.circle.fill" : "arrow.clockwise")
                                    .font(.system(size: 11, weight: .semibold))
                            }
                            Text(justRefreshed
                                 ? opt.t("ویجت‌ها به‌روزرسانی شدند", "Widgets Refreshed")
                                 : opt.t("به‌روزرسانی ویجت‌ها", "Refresh Widgets"))
                        }
                    }
                    .disabled(opt.checkpoint || isRefreshing)

                    Spacer()

                    Button(opt.t("بازنشانی ظاهر ویجت‌ها", "Reset Widget Style")) {
                        opt.resetWidgetStyle()
                    }
                }
                Text(opt.t(
                    "تغییرات ظاهر و رنگ به‌صورت خودکار روی تمام ۲۰ ویجت دسکتاپ و مرکز اعلان‌های مک اعمال می‌شوند.",
                    "Style and content changes automatically sync across all 20 macOS desktop and Notification Center widgets."
                ))
                .font(vaz(11.5))
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private var livePreviewSection: some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack {
                Text(opt.t("پیش‌نمایش زنده", "Live preview"))
                    .font(vaz(15, bold: true))
                    .accessibilityAddTraits(.isHeader)
                Spacer()
                segmentedPills(
                    items: WidgetSampleKind.allCases,
                    selection: $sampleKind,
                    label: { $0.title(persian: opt.fa) }
                )
            }

            ZStack {
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: systemScheme == .dark
                                ? [
                                    Color(.sRGB, red: 0.14, green: 0.17, blue: 0.28),
                                    Color(.sRGB, red: 0.24, green: 0.15, blue: 0.26),
                                    Color(.sRGB, red: 0.12, green: 0.21, blue: 0.26)
                                ]
                                : [
                                    Color(.sRGB, red: 0.72, green: 0.80, blue: 0.94),
                                    Color(.sRGB, red: 0.84, green: 0.76, blue: 0.90),
                                    Color(.sRGB, red: 0.74, green: 0.86, blue: 0.88)
                                ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .overlay(
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .strokeBorder(.primary.opacity(0.08), lineWidth: 1)
                    )

                sampleWidgetFrame
                    .shadow(color: .black.opacity(previewScheme == .dark ? 0.34 : 0.16), radius: 14, y: 6)
                    .padding(.vertical, 16)
            }
            .frame(maxWidth: .infinity)
            .animation(.easeInOut(duration: 0.18), value: style)
            .animation(.easeInOut(duration: 0.18), value: sampleKind)
        }
    }

    @ViewBuilder
    private var sampleWidgetFrame: some View {
        let size: CGSize = sampleKind == .poster
            ? CGSize(width: 164, height: 164)
            : CGSize(width: 344, height: 164)

        ZStack {
            style.backgroundView(scheme: previewScheme, fallback: opt.countdownColor)
            switch sampleKind {
            case .month:
                sampleMonthWidget
            case .agenda:
                sampleAgendaWidget
            case .poster:
                samplePosterWidget
            }
        }
        .frame(width: size.width, height: size.height)
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .strokeBorder(
                    previewScheme == .dark ? Color.white.opacity(0.18) : Color.black.opacity(0.10),
                    lineWidth: 1
                )
        )
        .environment(\.colorScheme, previewScheme)
        .environment(\.layoutDirection, opt.fa ? .rightToLeft : .leftToRight)
    }

    private var sampleMonthWidget: some View {
        let today = opt.today
        let fa = opt.fa
        let primary = opt.primary
        let progress = today.yearProgress(primary)
        let pct = Int((progress.fraction * 100).rounded())
        let monthTitle = sampleDayMonthYear(today, kind: primary)
        let secondaryText = sampleFullSecondary(today, primary: primary)
        let headers = primary == .persian ? ["ج", "پ", "چ", "س", "د", "ی", "ش"] : ["S", "M", "T", "W", "T", "F", "S"]
        let sampleRows: [[(Int, Bool, Bool, Bool)]] = [
            [(6, true, false, false), (5, false, true, false), (4, false, true, false), (3, false, false, false), (2, false, true, false), (1, false, false, false), (30, false, false, false)],
            [(13, true, false, false), (12, false, false, false), (11, false, true, false), (10, false, false, true), (9, false, false, false), (8, false, true, false), (7, false, false, false)],
            [(20, true, false, false), (19, false, true, false), (18, false, false, false), (17, false, true, true), (16, false, true, false), (15, false, false, false), (14, false, false, false)],
            [(27, true, false, false), (26, false, true, true), (25, false, false, false), (24, false, false, false), (23, false, true, false), (22, false, false, false), (21, false, false, false)]
        ]

        return HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 4) {
                    Text(monthTitle)
                        .font(vaz(11.5, bold: true))
                        .monospacedDigit()
                        .lineLimit(1)
                        .frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
                    HStack(spacing: 3) {
                        Image(systemName: "chevron.left")
                            .font(.system(size: 8, weight: .bold))
                            .frame(width: 17, height: 17)
                            .background(Circle().fill(pillFill))
                        Image(systemName: "chevron.right")
                            .font(.system(size: 8, weight: .bold))
                            .frame(width: 17, height: 17)
                            .background(Circle().fill(pillFill))
                    }
                    .environment(\.layoutDirection, .leftToRight)
                }

                if opt.widgetShowSecondaryDates {
                    Text(secondaryText)
                        .font(vaz(9.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .environment(\.layoutDirection, primary == .persian ? .leftToRight : .rightToLeft)
                        .padding(.top, 2)
                }

                Spacer(minLength: 4)

                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text(fa ? "امروز \(sampleDayMonthShort(today, kind: primary))" : "Today · \(sampleDayMonthShort(today, kind: primary))")
                            .font(vaz(9.5, bold: true))
                            .lineLimit(1)
                        Spacer(minLength: 2)
                        Text(fa ? "\(digits(pct))٪" : "\(pct)%")
                            .font(vaz(9))
                            .monospacedDigit()
                            .foregroundStyle(.secondary)
                    }
                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            Capsule().fill(dividerColor)
                            Capsule().fill(accentBarColor)
                                .frame(width: max(4, geo.size.width * CGFloat(progress.fraction)))
                        }
                    }
                    .frame(height: 4)
                    Text(fa
                         ? "\(digits(progress.remaining)) روز تا نوروز"
                         : "\(progress.remaining)d to \(primary == .persian ? "Nowruz" : "New Year")")
                        .font(vaz(8.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 6)
                .background(RoundedRectangle(cornerRadius: 9, style: .continuous).fill(cardFill))
                .overlay(RoundedRectangle(cornerRadius: 9, style: .continuous).strokeBorder(cardStroke, lineWidth: 0.75))

                if opt.widgetShowDots {
                    HStack(spacing: 8) {
                        HStack(spacing: 3) {
                            Circle().fill(eventDotColor).frame(width: 5, height: 5)
                            Text(fa ? "رویداد" : "Event").font(vaz(8.5)).foregroundStyle(.secondary)
                        }
                        HStack(spacing: 3) {
                            Circle().fill(taskDotColor).frame(width: 5, height: 5)
                            Text(fa ? "کار" : "Task").font(vaz(8.5)).foregroundStyle(.secondary)
                        }
                    }
                    .padding(.top, 5)
                }
            }
            .frame(width: 138, alignment: .leading)

            VStack(spacing: 3) {
                HStack(spacing: 0) {
                    ForEach(Array(headers.enumerated()), id: \.offset) { idx, label in
                        let isWknd = primary == .persian && idx == 0
                        Text(label)
                            .font(vaz(8.5, bold: true))
                            .foregroundStyle(isWknd ? holidayColor.opacity(0.88) : .secondary)
                            .frame(maxWidth: .infinity)
                    }
                }
                ForEach(Array(sampleRows.enumerated()), id: \.offset) { rIdx, row in
                    HStack(spacing: 0) {
                        ForEach(Array(row.enumerated()), id: \.offset) { cIdx, cell in
                            let isDim = rIdx == 0 && cIdx == 6
                            let todayDayNum = min(27, max(1, today.parts(primary).day ?? 17))
                            let isTodayCell = !isDim && cell.0 == todayDayNum
                            VStack(spacing: 1) {
                                Text(primary == .persian ? digits(cell.0) : String(cell.0))
                                    .font(vaz(9.5, bold: isTodayCell))
                                    .monospacedDigit()
                                    .foregroundStyle(
                                        isDim ? AnyShapeStyle(.quaternary)
                                            : cell.1 ? AnyShapeStyle(holidayColor)
                                            : isTodayCell ? AnyShapeStyle(accentColor)
                                            : AnyShapeStyle(.primary)
                                    )
                                HStack(spacing: 2) {
                                    if opt.widgetShowDots && cell.2 {
                                        Circle().fill(eventDotColor).frame(width: 3, height: 3)
                                    }
                                    if opt.widgetShowDots && cell.3 {
                                        Circle().fill(taskDotColor).frame(width: 3, height: 3)
                                    }
                                }
                                .frame(height: 3.5)
                            }
                            .frame(maxWidth: .infinity)
                        }
                    }
                }
            }
            .environment(\.layoutDirection, .leftToRight)
            .padding(.horizontal, 6)
            .padding(.vertical, 7)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(cardFill))
            .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(cardStroke, lineWidth: 0.75))
        }
        .padding(11)
    }

    private var sampleAgendaWidget: some View {
        let today = opt.today
        let fa = opt.fa
        let primary = opt.primary
        let dayNum = today.parts(primary).day ?? 17
        let dayStr = primary == .persian ? digits(dayNum) : String(dayNum)

        return HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 3) {
                if opt.widgetShowWeather {
                    HStack(spacing: 4) {
                        Image(systemName: weather.snapshot?.condition.symbolName ?? "sun.max.fill")
                            .font(.system(size: 10, weight: .semibold))
                            .foregroundStyle(.orange)
                        Text(fa ? "۱۲°" : "12°")
                            .font(vaz(10, bold: true))
                            .monospacedDigit()
                        Text(opt.weatherCity.cityName(persian: fa))
                            .font(vaz(9))
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                    .padding(.horizontal, 7)
                    .padding(.vertical, 3)
                    .background(Capsule().fill(pillFill))
                }

                Spacer(minLength: 0)

                Text(dayStr)
                    .font(vaz(34, bold: true))
                    .monospacedDigit()
                    .foregroundStyle(accentColor)
                    .lineLimit(1)

                Text(sampleMonthYear(today, kind: primary))
                    .font(vaz(10.5, bold: true))
                    .lineLimit(1)

                if opt.widgetShowSecondaryDates {
                    Text(sampleSecondaryDate(today, primary: primary))
                        .font(vaz(9))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .environment(\.layoutDirection, primary == .persian ? .leftToRight : .rightToLeft)
                }
            }
            .frame(width: 108, alignment: .leading)

            Rectangle().fill(dividerColor).frame(width: 0.75)

            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(fa ? "برنامه امروز" : "Today’s Agenda")
                        .font(vaz(10.5, bold: true))
                    Spacer()
                    Text(fa ? "۱ معوقه" : "1 overdue")
                        .font(vaz(8.5, bold: true))
                        .foregroundStyle(holidayColor)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(Capsule().fill(holidayColor.opacity(0.16)))
                }

                VStack(spacing: 6) {
                    sampleAgendaRow(
                        isEvent: true,
                        done: false,
                        title: fa ? "جلسه طراحی محصول" : "Product design review",
                        meta: fa ? "۱۰:۳۰" : "10:30"
                    )
                    sampleAgendaRow(
                        isEvent: false,
                        done: false,
                        title: fa ? "ارسال نسخه جدید تقویم" : "Ship widget settings update",
                        meta: fa ? "یادآور" : "Reminders"
                    )
                    if opt.widgetShowCompletedTasks {
                        sampleAgendaRow(
                            isEvent: false,
                            done: true,
                            title: fa ? "بررسی رنگ ویجت‌ها" : "Review widget color presets",
                            meta: fa ? "محلی" : "Local"
                        )
                    }
                }
                .padding(.horizontal, 8)
                .padding(.vertical, 7)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
                .background(RoundedRectangle(cornerRadius: 11, style: .continuous).fill(cardFill))
                .overlay(RoundedRectangle(cornerRadius: 11, style: .continuous).strokeBorder(cardStroke, lineWidth: 0.75))
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .padding(11)
    }

    private func sampleAgendaRow(isEvent: Bool, done: Bool, title: String, meta: String) -> some View {
        HStack(spacing: 6) {
            if isEvent {
                RoundedRectangle(cornerRadius: 1.5, style: .continuous)
                    .fill(eventDotColor)
                    .frame(width: 3, height: 12)
            } else if done {
                Image(systemName: "checkmark.circle.fill")
                    .font(.system(size: 11.5, weight: .semibold))
                    .foregroundStyle(accentColor)
            } else {
                Image(systemName: "circle")
                    .font(.system(size: 11.5, weight: .medium))
                    .foregroundStyle(taskDotColor)
            }
            Text(title)
                .font(vaz(10.5))
                .foregroundStyle(done ? .secondary : .primary)
                .strikethrough(done)
                .lineLimit(1)
                .truncationMode(.tail)
                .frame(maxWidth: .infinity, alignment: .leading)
            Text(meta)
                .font(vaz(9))
                .monospacedDigit()
                .foregroundStyle(.secondary)
                .lineLimit(1)
        }
    }

    private var samplePosterWidget: some View {
        let today = opt.today
        let fa = opt.fa
        let primary = opt.primary
        let dayNum = today.parts(primary).day ?? 17
        let dayStr = primary == .persian ? digits(dayNum) : String(dayNum)
        let weekday = sampleWeekday(today, fa: fa)
        let showWeather = opt.weatherEnabled && opt.widgetShowWeather

        return VStack(spacing: 0) {
            HStack {
                Text(sampleMonthYear(today, kind: primary))
                    .font(vaz(10.5, bold: true))
                    .lineLimit(1)
                Spacer(minLength: 4)
                Text(weekday)
                    .font(vaz(10))
                    .opacity(0.92)
                    .lineLimit(1)
            }
            .foregroundStyle(.white)
            .padding(.horizontal, 16)
            .padding(.top, 12)
            .padding(.bottom, 8)
            .background(accentBarColor)

            VStack(spacing: 0) {
                Spacer(minLength: 4)

                Text(dayStr)
                    .font(vaz(showWeather ? 44 : 48, bold: true))
                    .monospacedDigit()
                    .lineLimit(1)
                    .padding(.top, showWeather ? -12 : -13)
                    .padding(.bottom, showWeather ? -19 : -20.5)

                Spacer(minLength: 4)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            if showWeather {
                Divider().overlay(dividerColor.opacity(0.75))
                HStack(spacing: 4) {
                    Image(systemName: weather.snapshot?.condition.symbolName ?? "sun.max.fill")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(.orange)
                    Text(fa ? "۱۲°" : "12°")
                        .font(vaz(10, bold: true))
                        .monospacedDigit()
                    Text(opt.weatherCity.cityName(persian: fa))
                        .font(vaz(9.5))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .truncationMode(.tail)
                }
                .frame(maxWidth: .infinity)
                .padding(.horizontal, 14)
                .padding(.vertical, 4.5)
                .background(cardFill.opacity(0.55))
            }

            Divider().overlay(dividerColor)

            HStack {
                if opt.widgetShowSecondaryDates {
                    Text(sampleSecondaryDate(today, primary: primary))
                        .font(vaz(9.5))
                        .monospacedDigit()
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .environment(\.layoutDirection, primary == .persian ? .leftToRight : .rightToLeft)
                }
                Spacer(minLength: 4)
                if opt.widgetShowDots {
                    HStack(spacing: 3) {
                        Circle().fill(eventDotColor).frame(width: 5, height: 5)
                        Circle().fill(taskDotColor).frame(width: 5, height: 5)
                    }
                }
            }
            .padding(.horizontal, 16)
            .padding(.top, 7)
            .padding(.bottom, 11)
        }
    }

    private var presetGrid: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 3), spacing: 8) {
            ForEach(WidgetStylePreset.allCases, id: \.self) { preset in
                let selected = opt.widgetStylePreset == preset
                let swatchStyle = WidgetStyleConfig(
                    preset: preset,
                    appearance: opt.widgetAppearance,
                    cardContrast: opt.widgetCardContrast,
                    holidayTone: opt.widgetHolidayTone,
                    useCustomAccent: opt.widgetUseCustomAccent,
                    customAccentColor: opt.widgetAccentColor
                )
                let swatchScheme = swatchStyle.resolvedScheme(system: systemScheme)
                let swatchAccent = swatchStyle.accentBarColor(scheme: swatchScheme, fallback: opt.countdownColor)
                let swatchCard = swatchStyle.cardFill(scheme: swatchScheme, fallback: opt.countdownColor)
                let swatchStroke = swatchStyle.cardStroke(scheme: swatchScheme, fallback: opt.countdownColor)

                Button {
                    opt.widgetStylePreset = preset
                } label: {
                    VStack(spacing: 6) {
                        ZStack {
                            swatchStyle.backgroundView(scheme: swatchScheme, fallback: opt.countdownColor)
                            VStack(alignment: .leading, spacing: 4) {
                                Capsule()
                                    .fill(swatchAccent)
                                    .frame(width: 32, height: 4)
                                RoundedRectangle(cornerRadius: 4, style: .continuous)
                                    .fill(swatchCard)
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 4, style: .continuous)
                                            .strokeBorder(swatchStroke, lineWidth: 0.75)
                                    )
                                    .frame(height: 16)
                            }
                            .padding(7)
                            if selected {
                                VStack {
                                    HStack {
                                        Spacer()
                                        Image(systemName: "checkmark.circle.fill")
                                            .font(.system(size: 13, weight: .bold))
                                            .foregroundStyle(.white, Color.accentColor)
                                            .padding(4)
                                    }
                                    Spacer()
                                }
                            }
                        }
                        .frame(height: 44)
                        .clipShape(RoundedRectangle(cornerRadius: 9, style: .continuous))
                        .overlay(
                            RoundedRectangle(cornerRadius: 9, style: .continuous)
                                .strokeBorder(
                                    selected ? Color.accentColor : Color.primary.opacity(0.14),
                                    lineWidth: selected ? 2 : 0.75
                                )
                        )

                        Text(preset.title(persian: opt.fa))
                            .font(vaz(11, bold: selected))
                            .foregroundStyle(selected ? .primary : .secondary)
                            .lineLimit(1)
                    }
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(selected ? .isSelected : [])
            }
        }
        .padding(.vertical, 2)
    }

    private func segmentedPills<T: Hashable>(
        items: [T],
        selection: Binding<T>,
        label: @escaping (T) -> String
    ) -> some View {
        HStack(spacing: 2) {
            ForEach(items, id: \.self) { item in
                let active = selection.wrappedValue == item
                Button {
                    selection.wrappedValue = item
                } label: {
                    Text(label(item))
                        .font(vaz(11, bold: active))
                        .foregroundStyle(active ? .primary : .secondary)
                        .padding(.horizontal, 10)
                        .padding(.vertical, 4)
                        .background(
                            RoundedRectangle(cornerRadius: 7, style: .continuous)
                                .fill(active ? Color.primary.opacity(systemScheme == .dark ? 0.16 : 0.10) : .clear)
                        )
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
        }
        .padding(2)
        .background(RoundedRectangle(cornerRadius: 9, style: .continuous).fill(.primary.opacity(0.06)))
        .overlay(RoundedRectangle(cornerRadius: 9, style: .continuous).strokeBorder(.primary.opacity(0.08), lineWidth: 0.75))
    }

    private func sampleWeekday(_ day: CivilDay, fa: Bool) -> String {
        let wd = day.parts(.gregorian).weekday ?? 1
        let idx = max(0, min(6, wd - 1))
        if fa { return persianWeek[idx] }
        return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][idx]
    }

    private func sampleMonthYear(_ day: CivilDay, kind: Calendar.Identifier) -> String {
        let p = day.parts(kind)
        let m = max(1, min(12, p.month ?? 1))
        let y = p.year ?? 2026
        if kind == .persian {
            return "\(persianMonths[m - 1]) \(digits(y))"
        }
        return "\(westernMonths[m - 1]) \(y)"
    }

    private func sampleDayMonthShort(_ day: CivilDay, kind: Calendar.Identifier) -> String {
        let p = day.parts(kind)
        let m = max(1, min(12, p.month ?? 1))
        let d = p.day ?? 1
        if kind == .persian {
            return "\(digits(d)) \(persianMonths[m - 1])"
        }
        return "\(westernMonths[m - 1]) \(d)"
    }

    private func sampleDayMonthYear(_ day: CivilDay, kind: Calendar.Identifier) -> String {
        let p = day.parts(kind)
        let m = max(1, min(12, p.month ?? 1))
        let d = p.day ?? 1
        let y = p.year ?? 2026
        if kind == .persian {
            return "\(digits(d)) \(persianMonths[m - 1]) \(digits(y))"
        }
        return "\(westernMonths[m - 1]) \(d), \(y)"
    }

    private func sampleSecondaryDate(_ day: CivilDay, primary: Calendar.Identifier) -> String {
        sampleDayMonthYear(day, kind: primary == .persian ? .gregorian : .persian)
    }

    private func sampleFullSecondary(_ day: CivilDay, primary: Calendar.Identifier) -> String {
        if primary == .persian {
            return "\(sampleWeekday(day, fa: false)), \(sampleDayMonthYear(day, kind: .gregorian))"
        }
        return "\(sampleWeekday(day, fa: true)) \(sampleDayMonthYear(day, kind: .persian))"
    }
}
