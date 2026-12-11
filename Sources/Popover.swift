import SwiftUI

enum CalendarGridKey: Equatable {
    case up, down, left, right, enter
}

extension Notification.Name {
    static let dalCalendarGridKey = Notification.Name("local.jey.DalCalendar.gridKey")
}

enum CalendarGridNavigation {
    static func nextDay(from selected: CivilDay, today: CivilDay, primary: Calendar.Identifier, key: CalendarGridKey) -> CivilDay {
        switch key {
        case .enter:
            return today
        case .left:
            return selected.adding(1)
        case .right:
            return selected.adding(-1)
        case .up:
            return selected.adding(-7)
        case .down:
            return selected.adding(7)
        }
    }
}

func vaz(_ size: CGFloat, bold: Bool = false) -> Font {
    .custom(bold ? "Vazirmatn-Bold" : "Vazirmatn-Regular", fixedSize:size)
}

struct CalendarPanel: View {
    @Environment(\.colorScheme) private var colorScheme
    @ObservedObject var opt: Options
    @ObservedObject var agenda: Agenda
    @ObservedObject private var services = SystemServices.shared
    @ObservedObject private var weather = WeatherService.shared
    var about: () -> Void
    var updates: () -> Void
    var convert: (CivilDay) -> Void
    var prefs: () -> Void
    var edit: (AgendaItem) -> Void
    @State var today: CivilDay
    @State var selected: CivilDay
    @State private var overdueOpen = false
    @State private var agendaAtBottom = false
    let heightLimit: CGFloat
    init(_ options: Options, _ store: Agenda, limit: CGFloat, initialDay: CivilDay? = nil, about: @escaping () -> Void = {}, updates: @escaping () -> Void = {}, convert: @escaping (CivilDay) -> Void = {_ in}, prefs: @escaping () -> Void, edit: @escaping (AgendaItem) -> Void) {
        self.about = about; self.updates = updates; self.convert = convert
        opt = options; agenda = store; self.prefs = prefs; self.edit = edit
        heightLimit = limit
        _today = State(initialValue:options.today); _selected = State(initialValue:initialDay ?? options.today)
    }
    var primary: Calendar.Identifier { opt.primary }
    var rows: [AgendaItem] { agenda.on(selected,opt.zone) }
    var overdue: [AgendaItem] {
        guard selected == today else { return [] }
        return agenda.overdue(before:today,zone:opt.zone)
    }
    var tomorrow: [AgendaItem] { selected == today ? agenda.on(today.adding(1),opt.zone) : [] }
    var holidayItems: [String] {
        let regional = regionalHolidays(selected,regions:opt.regions).map { (opt.fa ? $0.fa : $0.en) + " (" + $0.region + ")" }
        let iranian = occasions(selected).filter { opt.shows($0) }
            .map { (opt.fa ? $0.fa : $0.en) + ($0.estimated ? opt.t(" · پیش‌بینی‌شده"," · Estimated") : "") }
        return iranian + regional
    }
    var body: some View {
        VStack(spacing: 0) {
            header
            Divider().opacity(0.55).padding(.horizontal,12)
            VStack(spacing: 8) {
                progress
                VStack(spacing: 5) {
                    monthHeader
                    calendarGrid
                }
                .padding(.horizontal,5).padding(.vertical,8)
                .background {
                    if opt.darkMonthGrid {
                        RoundedRectangle(cornerRadius:15)
                            .fill(Color(red:0.11,green:0.11,blue:0.13).opacity(colorScheme == .dark ? 0.72 : 0.78))
                    } else {
                        RoundedRectangle(cornerRadius:15)
                            .fill(.regularMaterial.opacity(0.38))
                    }
                }
                .environment(\.colorScheme,opt.darkMonthGrid ? .dark : colorScheme)
                agendaView
            }.padding(.horizontal,10).padding(.bottom,10)
        }
        .frame(width:358)
        .font(vaz(13))
        .environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
        .onReceive(Timer.publish(every:30,on:.main,in:.common).autoconnect()) { _ in refreshToday() }
        .onReceive(NotificationCenter.default.publisher(for:.dalCalendarGridKey)) { note in
            guard let key = note.object as? CalendarGridKey else { return }
            selected = CalendarGridNavigation.nextDay(from:selected,today:today,primary:primary,key:key)
        }
        .onChange(of:selected,initial:true) { _,day in
            agendaAtBottom = false
            if !opt.checkpoint { AppleCalendarSync.shared.showMonth(day) }
        }
        .onChange(of:opt.timeZoneID) { _,_ in refreshToday() }
        .alert(opt.t("ذخیرهٔ اطلاعات","Agenda storage"),isPresented:Binding(get:{agenda.problem != nil},set:{ if !$0 { agenda.problem = nil } })) {
            Button(opt.t("باشه","OK")) { agenda.problem = nil }
        } message:{ Text(agenda.problem ?? "") }
    }
    func refreshToday() {
        if selected == today { selected = opt.today }
        today = opt.today
    }
    private var availableUpdate: String? {
        guard !opt.checkpoint, services.updatesEnabled,
              case .available(let version) = services.updateStatus else { return nil }
        return version
    }
    private static func menuAmberDot() -> NSImage {
        let image = NSImage(size:NSSize(width:10,height:10),flipped:false) { _ in
            NSColor(srgbRed:1,green:0.68,blue:0.14,alpha:1).setFill()
            NSBezierPath(ovalIn:NSRect(x:1,y:1,width:8,height:8)).fill()
            return true
        }
        image.isTemplate = false
        return image
    }
    var header: some View {
        let date = today.todayLabel(primary,locale:Locale(identifier:opt.fa ? "fa_IR" : "en_US"))
        return ZStack {
            Button { selected = today } label:{
                Text(opt.fa ? "امروز: " + date : "Today · " + date)
                    .font(vaz(15)).lineLimit(1).padding(.horizontal,40).frame(maxWidth:.infinity)
                    .offset(y:2)
            }.buttonStyle(.plain).help(opt.t("بازگشت به امروز","Return to today"))
            HStack(spacing:0) {
                if let version = availableUpdate {
                    Button(action:updates) {
                        Image(systemName:"arrow.down.circle.fill")
                            .font(.system(size:13.5,weight:.semibold))
                            .foregroundStyle(Color.accentColor)
                            .frame(width:26,height:26)
                            .background(Color.accentColor.opacity(0.13),in:RoundedRectangle(cornerRadius:8))
                            .overlay(alignment:.topTrailing) {
                                Circle()
                                    .fill(Color.red)
                                    .frame(width:7,height:7)
                                    .overlay(Circle().stroke(colorScheme == .dark ? Color(white:0.14) : Color.white,lineWidth:1.2))
                                    .offset(x:2,y:-2)
                            }
                            .frame(width:32,height:32)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .padding(.leading,5)
                    .help(opt.t("نسخهٔ \(version) موجود است","Version \(version) is available"))
                    .accessibilityLabel(opt.t("نسخهٔ جدید \(version) موجود است","Update available: version \(version)"))
                } else if let snapshot = weather.visibleSnapshot(for:opt,availableUpdate:availableUpdate) {
                    Button {
                        weather.refreshManually(enforceCooldown:true)
                    } label:{
                        VStack(spacing:-1.5) {
                            Image(systemName:snapshot.condition.symbolName)
                                .font(.system(size:10,weight:.semibold))
                                .foregroundStyle(snapshot.condition.color(in:colorScheme))
                            Text(opt.weatherUnit.shortTemperature(fromCelsius:snapshot.temperatureCelsius,persian:opt.fa))
                                .font(opt.fa ? vaz(9.5,bold:true) : .system(size:9.5,weight:.bold))
                                .monospacedDigit()
                                .foregroundStyle(.primary.opacity(0.88))
                                .offset(y:opt.fa ? 0.5 : 0)
                        }
                        .frame(minWidth:28,maxWidth:32,minHeight:28,maxHeight:28)
                        .opacity(weather.isRefreshing ? 0.65 : 1)
                        .frame(width:32,height:32)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .padding(.leading,5)
                    .help(weather.tooltipText(for:snapshot,options:opt))
                    .accessibilityLabel(opt.t(
                        "آب‌وهوای \(opt.weatherCity.cityName(persian:true))، \(snapshot.condition.title(persian:true))، \(opt.weatherUnit.fullTemperature(fromCelsius:snapshot.temperatureCelsius,persian:true))",
                        "Weather in \(opt.weatherCity.cityName(persian:false)), \(snapshot.condition.title(persian:false)), \(opt.weatherUnit.fullTemperature(fromCelsius:snapshot.temperatureCelsius,persian:false))"
                    ))
                }
                Spacer()
                Menu {
                    Button(opt.t("کار یا رویداد جدید","New Task or Event")) { edit(AgendaItem(date:selected)) }
                    Button(opt.t("تبدیل تاریخ","Convert Date")) { convert(selected) }
                    Divider()
                    Button(opt.t("تنظیمات","Settings"),action:prefs).keyboardShortcut(",")
                    Button {
                        updates()
                        services.check(manual:true)
                    } label:{
                        if availableUpdate != nil {
                            Label {
                                Text(opt.t("نسخهٔ جدید موجود است","Update Available"))
                            } icon:{
                                Image(nsImage:Self.menuAmberDot())
                            }
                        } else {
                            Text(opt.t("بررسی به‌روزرسانی","Check for Updates"))
                        }
                    }
                    .disabled(!services.updatesEnabled || opt.checkpoint)
                    Button(opt.t("درباره","About"),action:about)
                    Divider()
                    Button(opt.t("خروج","Quit")) { NSApp.terminate(nil) }.keyboardShortcut("q")
                } label:{
                    Image(systemName:"slider.horizontal.3")
                        .font(.system(size:13,weight:.semibold))
                        .frame(width:26,height:26)
                        .background(.primary.opacity(0.06),in:RoundedRectangle(cornerRadius:8))
                        .frame(width:32,height:32)
                        .contentShape(Rectangle())
                }.menuStyle(.borderlessButton).menuIndicator(.hidden).fixedSize().padding(.trailing,5)
                 .accessibilityLabel(opt.t("منوی تقویم","Calendar menu"))
            }
        }.environment(\.layoutDirection,.leftToRight).frame(height:43)
    }
    var progress: some View {
        let p = today.yearProgress(primary)
        let persian = primary == .persian
        let newYear = persian ? opt.t("نوروز","Nowruz") : opt.t("سال نو میلادی","New Year")
        let remaining = opt.t("\(digits(p.remaining)) روز تا \(newYear)",
                              "\(p.remaining) \(p.remaining == 1 ? "day" : "days") to \(newYear)")
        let percentage = Int((p.fraction * 100).rounded())
        let darkCard = opt.darkCountdownCard
        let accent = opt.countdownColor.color(in:darkCard ? .dark : colorScheme)
        let track = darkCard ? Color.white.opacity(0.20) : accent.opacity(0.13)
        let textColor = darkCard ? Color.white.opacity(0.92) : opt.countdownColor.color(in:colorScheme,forText:true)
        return HStack(spacing:8) {
            Text(opt.fa ? "\(digits(percentage))٪" : "\(percentage)%").monospacedDigit()
            GeometryReader { proxy in
                ZStack(alignment:.leading) {
                    Capsule().fill(track)
                    Capsule().fill(accent).frame(width:proxy.size.width * p.fraction)
                }
            }.frame(height:2).accessibilityLabel(persian
                ? opt.t("سال شمسی","Persian year") : opt.t("سال میلادی","Gregorian year"))
            Text(remaining)
        }.font(vaz(10)).foregroundStyle(textColor)
         .padding(.horizontal,10).padding(.vertical,6)
         .background {
             if darkCard {
                 RoundedRectangle(cornerRadius:12)
                     .fill(Color(red:0.11,green:0.11,blue:0.13).opacity(colorScheme == .dark ? 0.72 : 0.78))
             } else {
                 RoundedRectangle(cornerRadius:12)
                     .fill(.regularMaterial.opacity(0.38))
             }
         }
         .padding(.top,10).padding(.bottom,2)
    }
    var monthHeader: some View {
        HStack {
            nav("chevron.left",1)
            Spacer()
            VStack(spacing:0) {
                Text(heading(selected,primary)).font(vaz(21,bold:true))
                if opt.secondary { Text(subtitle(selected,primary:primary)).font(vaz(14)).foregroundStyle(.secondary) }
            }
            Spacer()
            nav("chevron.right",-1)
        }.padding(.horizontal,8).environment(\.layoutDirection,.leftToRight)
    }
    func nav(_ symbol: String,_ offset: Int) -> some View {
        Button { selected = selected.moveMonth(offset,primary) } label:{
            Image(systemName:symbol).font(.system(size:17,weight:.medium)).frame(width:48,height:44).contentShape(Rectangle())
        }.buttonStyle(.plain).foregroundStyle(.secondary)
            .accessibilityLabel(offset == 1 ? opt.t("ماه بعد","Next month") : opt.t("ماه قبل","Previous month"))
    }
    var calendarGrid: some View {
        let days = selected.grid(primary)
        let weekdays = opt.persianPrimary ? ["ج","پ","چ","س","د","ی","ش"] : ["F","T","W","T","M","S","S"]
        return VStack(spacing:1) {
            HStack(spacing:0) {
                ForEach(weekdays.indices,id:\.self) { i in Text(weekdays[i]).font(vaz(13,bold:true)).frame(maxWidth:.infinity) }
            }.padding(.vertical,5)
            ForEach(0..<days.count/7,id:\.self) { row in
                HStack(spacing:0) {
                    ForEach(0..<7,id:\.self) { col in cell(days[row*7+6-col]) }
                }
            }
        }.environment(\.layoutDirection,.leftToRight)
    }
    func cell(_ day: CivilDay) -> some View {
        let p = day.parts(.persian), red = p.weekday == 6 || occasions(day).contains { $0.holiday }
        let active = selected == day
        let inMonth = day.parts(primary).month == selected.parts(primary).month
        let gridScheme: ColorScheme = opt.darkMonthGrid ? .dark : colorScheme
        let todayColor = Color(red:0.98,green:0.83,blue:0.40)
        let persianColor: Color = red ? .red : .primary
        let gcolor: Color = regionalHolidays(day,regions:opt.regions).isEmpty ? .primary : .red
        let summary = AgendaIndicatorSummary(agenda.instances(day,opt.zone))
        return Button { selected = day } label:{
            ZStack {
                if active && (day != today || !opt.crossOutPastDays) {
                    let gridDark = gridScheme == .dark
                    Circle().fill(day == today
                                  ? todayColor.opacity(gridDark ? 0.28 : 0.67)
                                  : Color.primary.opacity(gridDark ? 0.16 : 0.105))
                        .frame(width:44,height:44)
                }
                else if day == today && !opt.crossOutPastDays {
                    Circle().strokeBorder(todayColor,lineWidth:1).frame(width:44,height:44)
                }
                VStack(spacing:-3) {
                    Text(opt.persianPrimary ? digits(p.day!) : String(day.day))
                        .font(vaz(18)).foregroundStyle(opt.persianPrimary ? persianColor : gcolor)
                        .overlay {
                            if opt.crossOutPastDays && inMonth && day < today {
                                PassedDayStrikeShape()
                                    .stroke(opt.countdownColor.color(in:gridScheme),style:StrokeStyle(lineWidth:2,lineCap:.round,lineJoin:.round))
                                    .padding(.horizontal,-3).padding(.vertical,1)
                                    .allowsHitTesting(false).accessibilityHidden(true)
                            }
                        }
                    if opt.secondary {
                        Text(opt.persianPrimary ? String(day.day) : digits(p.day!))
                            .font(vaz(9)).foregroundStyle((opt.persianPrimary ? gcolor : persianColor).opacity((opt.persianPrimary ? gcolor : persianColor) == .red ? 1 : 0.60))
                    }
                }
                if summary.events > 0 || summary.unfinishedTasks > 0 {
                    HStack(spacing:3) {
                        if summary.events > 0 {
                            Circle().fill(Color(red:0,green:0.53,blue:1)).frame(width:3,height:3)
                        }
                        if summary.unfinishedTasks > 0 {
                            Circle().fill(Color(red:0.74,green:0.53,blue:0)).frame(width:3,height:3)
                        }
                    }.offset(y:19).accessibilityHidden(true)
                }
            }.frame(maxWidth:.infinity).frame(height:43).contentShape(Rectangle())
        }.buttonStyle(.plain).opacity(inMonth ? 1 : 0.30)
            .accessibilityLabel(day.iso + " · " + digits(p.day!) + " " + heading(day,.persian))
            .accessibilityValue(summary.total == 0 ? "" : opt.t("\(digits(summary.total)) مورد","\(summary.total) agenda items"))
            .accessibilityAddTraits(active ? .isSelected : [])
    }
    private var visibleAgendaItemCount: Int {
        rows.count + (overdueOpen ? overdue.count : 0) + tomorrow.count
    }
    var agendaView: some View {
        let gridHeight = CGFloat(selected.grid(primary).count / 7) * 44
        let room = max(60,heightLimit - gridHeight - 225)
        let showScrollTriangle = visibleAgendaItemCount > 9
        let maxHeight = showScrollTriangle ? min(room,300) : room
        let scrollHeight = showScrollTriangle ? max(60,maxHeight - 16) : maxHeight
        return VStack(spacing:2) {
            if showScrollTriangle {
                ScrollView { agendaContent }
                    .scrollIndicators(.never)
                    .onScrollGeometryChange(for:Bool.self) { geo in
                        let maxOffset = max(0,geo.contentSize.height - geo.containerSize.height)
                        return maxOffset > 1 && (geo.contentOffset.y + geo.contentInsets.top) >= maxOffset - 2
                    } action: { _,atBottom in
                        agendaAtBottom = atBottom
                    }
                    .frame(height:scrollHeight)
                Image(systemName:"arrowtriangle.down.fill")
                    .font(.system(size:8))
                    .foregroundStyle(.secondary.opacity(0.8))
                    .rotationEffect(.degrees(agendaAtBottom ? 180 : 0))
                    .animation(.easeInOut(duration:0.18),value:agendaAtBottom)
                    .frame(maxWidth:.infinity)
                    .frame(height:14)
                    .accessibilityHidden(true)
            } else {
                ViewThatFits(in:.vertical) {
                    agendaContent.fixedSize(horizontal:false,vertical:true)
                    ScrollView { agendaContent }
                        .scrollIndicators(.never)
                        .frame(height:room)
                }.frame(maxHeight:room).fixedSize(horizontal:false,vertical:true)
            }
        }
        .frame(maxHeight:room).fixedSize(horizontal:false,vertical:true)
    }
    var agendaContent: some View {
        VStack(alignment:.leading,spacing:3) {
            if !holidayItems.isEmpty {
                VStack(alignment:.leading,spacing:2) {
                    ForEach(Array(holidayItems.enumerated()),id:\.offset) { _, item in
                        Text(item)
                            .font(vaz(12))
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.leading)
                            .fixedSize(horizontal:false,vertical:true)
                            .frame(maxWidth:.infinity,alignment:.leading)
                    }
                }
                .padding(.vertical,3)
            }
            HStack {
                if !rows.isEmpty { Text(selected == today ? opt.t("امروز","Today") : opt.t("برنامهٔ روز","Agenda")).font(vaz(12,bold:true)) }
                Spacer()
                Button { edit(AgendaItem(date:selected)) } label:{
                    Image(systemName:"plus").frame(width:27,height:21)
                }.buttonStyle(.bordered).controlSize(.small)
                    .accessibilityLabel(opt.t("افزودن کار یا رویداد","Add task or event"))
            }
            ForEach(rows) { item in row(item) }
            if !overdue.isEmpty {
                Button {
                    overdueOpen.toggle()
                } label: {
                    HStack(spacing:5) {
                        Image(systemName:overdueOpen ? "chevron.down" : "chevron.forward")
                            .font(.system(size:8,weight:.semibold)).foregroundStyle(.secondary)
                            .accessibilityHidden(true)
                        Text(opt.t("عقب‌افتاده","Overdue") + " (\(overdue.count))").font(vaz(12,bold:true))
                    }
                    .frame(maxWidth:.infinity,minHeight:22,alignment:.leading)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityValue(overdueOpen ? opt.t("باز","Expanded") : opt.t("بسته","Collapsed"))
                if overdueOpen {
                    ForEach(overdue,id:\.rowID) { item in row(item) }
                }
            }
            if !tomorrow.isEmpty {
                Text(opt.t("فردا","Tomorrow")).font(vaz(12,bold:true)).foregroundStyle(.secondary).padding(.top,4)
                ForEach(tomorrow) { item in row(item) }
            }
        }.padding(.horizontal,8)
    }
    func row(_ item: AgendaItem) -> some View {
        HStack(alignment:.top,spacing:8) {
            if item.kind == .event {
                Capsule().fill(item.apple?.color ?? Color.blue).frame(width:3,height:19).padding(.top,1).accessibilityHidden(true)
            } else if let color = item.apple?.color {
                Circle().fill(color).frame(width:6,height:6).padding(.top,7).accessibilityHidden(true)
            }
            if item.kind == .task {
                Button {
                    agenda.toggleDone(item)
                } label:{ Image(systemName:item.done ? "checkmark.circle.fill" : "circle") }
                .buttonStyle(.plain).padding(.top,2).accessibilityLabel(opt.t("تغییر وضعیت کار","Toggle task completion"))
            } else if let start = item.start {
                Text(start.formatted(Date.FormatStyle(date:.omitted,time:.shortened,locale:Locale(identifier:opt.fa ? "fa_IR" : "en_US"),timeZone:opt.zone)))
                    .font(vaz(11)).foregroundStyle(.secondary).padding(.top,2).fixedSize()
            } else { Text(opt.t("تمام‌روز","All day")).font(vaz(11)).foregroundStyle(.secondary).padding(.top,2).fixedSize() }
            Button { edit(item) } label:{
                Text(item.title)
                    .strikethrough(item.done)
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal:false,vertical:true)
                    .frame(maxWidth:.infinity,alignment:.leading)
            }.buttonStyle(.plain)
        }.padding(.vertical,3).frame(minHeight:27)
    }
}
