import AppKit
import SwiftUI

@MainActor final class CalendarSearchPanel: NSPanel {
    private let glass = PopupGlass()
    private let onClose: () -> Void

    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }

    init(options: Options, agenda: Agenda, selection: CalendarSelection, onClose: @escaping () -> Void) {
        self.onClose = onClose
        super.init(contentRect:.zero,styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:true)
        title = options.t("جست‌وجو در تقویم","Search calendar")
        isOpaque = false
        backgroundColor = .clear
        hasShadow = true
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        level = .popUpMenu
        collectionBehavior = [.transient,.moveToActiveSpace,.fullScreenAuxiliary]
        glass.material = .popover
        glass.blendingMode = .behindWindow
        glass.state = .active
        glass.pointerHeight = 0
        contentView = glass
        let host = NSHostingView(rootView:CalendarSearchView(opt:options,agenda:agenda,selectDay:{ selection.day = $0 },onClose:onClose))
        host.sizingOptions = []
        host.frame = glass.bounds
        host.autoresizingMask = [.width,.height]
        glass.addSubview(host)
    }

    static func frame(beside popup: CGRect, visible: CGRect) -> CGRect {
        let area = visible.insetBy(dx:4,dy:4)
        let gap: CGFloat = 10
        let width = min(376,area.width)
        let height = min(424,area.height)
        let left = popup.minX - gap - width
        let right = popup.maxX + gap
        let top = min(popup.maxY - 9,area.maxY)
        let y = max(top - height,area.minY)
        if left >= area.minX { return CGRect(x:left,y:y,width:width,height:height) }
        if right + width <= area.maxX { return CGRect(x:right,y:y,width:width,height:height) }

        let below = popup.minY - gap - area.minY
        if below >= 220 {
            let fittedHeight = min(height,below)
            let x = min(max(popup.midX - width / 2,area.minX),area.maxX - width)
            return CGRect(x:x,y:popup.minY - gap - fittedHeight,width:width,height:fittedHeight)
        }
        let x = popup.midX >= area.midX ? area.minX : area.maxX - width
        return CGRect(x:x,y:y,width:width,height:height)
    }

    func place(beside popup: CGRect, visible: CGRect) {
        let target = Self.frame(beside:popup,visible:visible)
        guard frame != target else { return }
        setFrame(target,display:false)
        glass.updateShape()
    }

    override func cancelOperation(_ sender: Any?) { onClose() }
    override func performClose(_ sender: Any?) { onClose() }
}

private extension AgendaSearchCategory {
    @MainActor func title(_ opt: Options) -> String {
        switch self {
        case .event: opt.t("رویداد","Event")
        case .task: opt.t("کار","Task")
        case .observance: opt.t("مناسبت‌","Observance")
        }
    }

    var symbol: String {
        switch self {
        case .event: "calendar"
        case .task: "checkmark.square"
        case .observance: "sparkle"
        }
    }

    var color: Color {
        switch self {
        case .event: .blue
        case .task: .teal
        case .observance: .orange
        }
    }
}

private struct CalendarSearchView: View {
    private struct EventRequest: Equatable {
        let calendarIDs: Set<String>
        let revision: Int
        let range: ClosedRange<CivilDay>
        let zone: TimeZone
    }

    private struct ObservanceRequest: Equatable {
        let range: ClosedRange<CivilDay>
        let categories: Set<OccasionCategory>
        let regions: Set<String>
    }

    @ObservedObject var opt: Options
    @ObservedObject var agenda: Agenda
    @ObservedObject private var sync = AppleCalendarSync.shared
    @Environment(\.colorScheme) private var colorScheme
    @FocusState private var fieldFocused: Bool
    @State private var query = ""
    @State private var filters = Set(AgendaSearchCategory.allCases)
    @State private var highlighted: AgendaSearchResult.ID?
    @State private var today: CivilDay
    @State private var appleResults: (EventRequest, [AgendaSearchResult])?
    @State private var observanceResults: (ObservanceRequest, [AgendaSearchResult])?
    let selectDay: (CivilDay) -> Void
    let onClose: () -> Void
    private let searchBlue = Color(red:0.04,green:0.35,blue:0.86)
    private var direction: LayoutDirection { opt.fa ? .rightToLeft : .leftToRight }

    init(opt: Options, agenda: Agenda, selectDay: @escaping (CivilDay) -> Void, onClose: @escaping () -> Void) {
        self.opt = opt
        self.agenda = agenda
        self.selectDay = selectDay
        self.onClose = onClose
        _today = State(initialValue:opt.today)
    }

    var body: some View {
        let range = AgendaSearch.dateRange(around:today)
        let events = EventRequest(calendarIDs:opt.checkpoint ? [] : sync.searchableCalendarIDs,revision:sync.searchRevision,range:range,zone:opt.zone)
        let observances = ObservanceRequest(range:range,categories:Set(OccasionCategory.allCases.filter { opt.shows($0) }),regions:opt.regions)
        let results = searchResults(events:events,observances:observances)
        return VStack(spacing:10) {
            searchBar
            filterBar
            Divider().opacity(0.65)
            resultsPane(results,loading:(!events.calendarIDs.isEmpty && appleResults?.0 != events && filters.contains(.event))
                        || (observanceResults?.0 != observances && filters.contains(.observance)))
        }
        .padding(12)
        .frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.top)
        .font(vaz(12))
        .environment(\.layoutDirection,direction)
        .defaultFocus($fieldFocused,true)
        .onExitCommand(perform:onClose)
        .onChange(of:query) { highlighted = nil }
        .onChange(of:opt.timeZoneID) { today = opt.today }
        .onReceive(Timer.publish(every:30,on:.main,in:.common).autoconnect()) { _ in today = opt.today }
        .task(id:events) {
            guard !events.calendarIDs.isEmpty else { appleResults = nil; return }
            let items = await sync.eventsForSearch(in:events.range)
            guard !Task.isCancelled else { return }
            appleResults = (events,items.compactMap { item in
                let day = item.displayedDay(events.zone)
                return events.range.contains(day) ? .init(item:item,day:day) : nil
            })
        }
        .task(id:observances) {
            observanceResults = (observances,AgendaSearch.observances(in:observances.range,categories:observances.categories,regions:observances.regions))
        }
    }

    private func searchResults(events: EventRequest, observances: ObservanceRequest) -> [AgendaSearchResult] {
        guard !query.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty else { return [] }
        var external = appleResults?.0 == events ? appleResults?.1 ?? [] : []
        if filters.contains(.task), !opt.checkpoint, sync.remindersEnabled, sync.remindersAccess == .authorized {
            external += agenda.externalItems.compactMap { item in
                guard item.kind == .task, let link = item.apple, sync.isCalendarVisible(link.calendarID) else { return nil }
                return .init(item:item,day:item.displayedDay(events.zone))
            }
        }
        return AgendaSearch.results(query:query,categories:filters,today:today,zone:events.zone,local:agenda.items,
                                    external:external,observances:observanceResults?.0 == observances ? observanceResults?.1 ?? [] : [],
                                    defaultSkip:agenda.defaultSkip)
    }

    private var searchBar: some View {
        HStack(spacing:8) {
            searchField.environment(\.layoutDirection,direction)
            Button(action:onClose) {
                Image(systemName:"xmark")
                    .font(.system(size:12,weight:.semibold))
                    .frame(width:36,height:36)
                    .background(.white.opacity(colorScheme == .dark ? 0.09 : 0.30),in:RoundedRectangle(cornerRadius:9))
                    .overlay { RoundedRectangle(cornerRadius:9).strokeBorder(.white.opacity(0.22),lineWidth:1) }
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(opt.t("بستن پنجرهٔ جست‌وجو","Close search window"))
            .help(opt.t("بستن پنجرهٔ جست‌وجو (Esc)","Close search window (Esc)"))
        }
        .environment(\.layoutDirection,.leftToRight)
    }

    private var searchField: some View {
        HStack(spacing:8) {
            Image(systemName:"magnifyingglass")
                .font(.system(size:14,weight:.medium))
                .foregroundStyle(.secondary)
                .accessibilityHidden(true)
            TextField(opt.t("جست‌وجو در تقویم","Search calendar"),text:$query)
                .font(vaz(14))
                .textFieldStyle(.plain)
                .multilineTextAlignment(opt.fa ? .trailing : .leading)
                .environment(\.layoutDirection,.leftToRight)
                .focused($fieldFocused)
                .frame(maxWidth:.infinity)
            if !query.isEmpty {
                Button {
                    query = ""
                    fieldFocused = true
                } label:{
                    Image(systemName:"xmark.circle.fill")
                        .foregroundStyle(.secondary)
                        .frame(width:24,height:26)
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(opt.t("پاک کردن جست‌وجو","Clear search"))
                .help(opt.t("پاک کردن جست‌وجو","Clear search"))
            }
        }
        .padding(.horizontal,10)
        .frame(height:42)
        .background(.white.opacity(colorScheme == .dark ? 0.08 : 0.24),in:RoundedRectangle(cornerRadius:10))
        .overlay {
            RoundedRectangle(cornerRadius:10)
                .strokeBorder(fieldFocused ? searchBlue : Color.primary.opacity(0.16),lineWidth:fieldFocused ? 1.3 : 1)
                .allowsHitTesting(false)
        }
    }

    private var filterBar: some View {
        HStack(spacing:6) {
            let all = Set(AgendaSearchCategory.allCases)
            filter(opt.t("همه","All"),enabled:Binding(get:{ filters == all },set:{ filters = $0 ? all : [] }))
            ForEach(AgendaSearchCategory.allCases,id:\.self) { category in
                filter(category.title(opt),enabled:Binding(get:{ filters.contains(category) },set:{ checked in
                    if checked { filters.insert(category) } else { filters.remove(category) }
                }))
            }
        }
        .toggleStyle(CircularSearchFilterStyle(tint:searchBlue))
    }

    private func filter(_ name: String, enabled: Binding<Bool>) -> some View {
        Toggle(isOn:enabled) { Text(name).lineLimit(1) }
    }

    private func resultsPane(_ results: [AgendaSearchResult], loading: Bool) -> some View {
        ZStack {
            if !results.isEmpty {
                ScrollView {
                    LazyVStack(spacing:4) {
                        ForEach(results) { result in
                            resultRow(result)
                        }
                        if loading { ProgressView().controlSize(.small).padding(8) }
                    }
                }
                .scrollBounceBehavior(.basedOnSize)
                .defaultScrollAnchor(.top)
                .id(query)
            } else if !query.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty {
                if loading {
                    ProgressView().controlSize(.small)
                        .accessibilityLabel(opt.t("در حال جست‌وجو","Searching"))
                } else {
                    Text(filters.isEmpty ? opt.t("یک دسته را انتخاب کنید","Choose a category") : opt.t("نتیجه‌ای پیدا نشد","No results"))
                        .foregroundStyle(.secondary)
                }
            }
        }
        .frame(maxWidth:.infinity,maxHeight:.infinity)
    }

    private func resultRow(_ result: AgendaSearchResult) -> some View {
        let title = opt.fa ? result.alternateTitle ?? result.title : result.title
        let type = result.completed ? opt.t("کار انجام‌شده","Completed task") : result.category.title(opt)
        let date = MenuBarDateFormat.fullDate.display(result.day,primary:opt.primary,persian:opt.fa)
        return Button {
            highlighted = result.id
            selectDay(result.day)
        } label:{
            HStack(spacing:9) {
                HStack(spacing:9) {
                    Image(systemName:result.completed ? "checkmark.square.fill" : result.category.symbol)
                        .font(.system(size:13,weight:.semibold))
                        .foregroundStyle(result.category.color)
                        .frame(width:31,height:31)
                        .background(result.category.color.opacity(0.14),in:RoundedRectangle(cornerRadius:8))
                        .accessibilityHidden(true)
                    VStack(alignment:.leading,spacing:1) {
                        Text(title).font(vaz(13,bold:true)).lineLimit(2)
                        Text("\(type) · \(date)").font(vaz(11)).foregroundStyle(.secondary).lineLimit(1)
                    }
                    Spacer(minLength:4)
                }
                .environment(\.layoutDirection,direction)
                Image(systemName:"chevron.right")
                    .font(.system(size:9,weight:.semibold))
                    .foregroundStyle(.secondary)
                    .accessibilityHidden(true)
            }
            .padding(.horizontal,8).padding(.vertical,6)
            .frame(maxWidth:.infinity,alignment:.leading)
            .environment(\.layoutDirection,.leftToRight)
            .contentShape(Rectangle())
        }
        .buttonStyle(SearchRowStyle(selected:highlighted == result.id))
        .accessibilityLabel("\(title), \(type), \(date)")
        .accessibilityHint(opt.t("نمایش این روز در تقویم","Show this day in the calendar"))
    }
}

private struct CircularSearchFilterStyle: ToggleStyle {
    let tint: Color

    func makeBody(configuration: Configuration) -> some View {
        Button {
            configuration.isOn.toggle()
        } label:{
            HStack(spacing:5) {
                ZStack {
                    if configuration.isOn {
                        Circle().fill(tint)
                        Image(systemName:"checkmark")
                            .font(.system(size:8,weight:.bold))
                            .foregroundStyle(.white)
                    } else {
                        Circle().strokeBorder(.secondary,lineWidth:1.2)
                    }
                }
                .frame(width:15,height:15)
                .accessibilityHidden(true)
                configuration.label
                    .font(vaz(11.5,bold:configuration.isOn))
                    .minimumScaleFactor(0.8)
            }
            .padding(.horizontal,4)
            .frame(minWidth:0,maxWidth:.infinity)
            .frame(height:33)
            .background(configuration.isOn ? tint.opacity(0.16) : .white.opacity(0.15),in:RoundedRectangle(cornerRadius:10))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityRepresentation {
            Toggle(isOn:configuration.$isOn) { configuration.label }.toggleStyle(.checkbox)
        }
    }
}

private struct SearchRowStyle: ButtonStyle {
    var selected: Bool
    @State private var hovered = false

    func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius:9)
        return configuration.label
            .background {
                if selected {
                    shape.fill(Color.accentColor.opacity(configuration.isPressed ? 0.24 : 0.17))
                } else {
                    shape.fill(.primary.opacity(configuration.isPressed ? 0.13 : (hovered ? 0.09 : 0.035)))
                }
            }
            .onHover { hovered = $0 }
    }
}
