import SwiftUI
import UniformTypeIdentifiers
import ServiceManagement

struct ItemEditor: View {
    private enum TimeField: Hashable { case event, reminder }
    private enum Confirmation { case removal, scope(deleting: Bool) }
    @ObservedObject var opt: Options
    @ObservedObject var agenda: Agenda
    @State var item: AgendaItem
    @State private var picked: Date
    @State private var timed: Bool
    @State private var dateOpen = false
    @State private var expandedTimeField: TimeField?
    @State private var alertMenuOpen = false
    @State private var missingMenuOpen = false
    @State private var destMenuOpen = false
    @State private var endDateOpen = false
    @State private var confirmationOpen = false
    @State private var confirmation = Confirmation.removal
    @State private var closeAfterConfirmation = false
    @FocusState private var focus: Bool
    @Environment(\.displayScale) private var displayScale
    @Environment(\.colorScheme) private var colorScheme
    @State private var titleSelection: TextSelection?
    @State private var placingInitialCaret = true
    @ObservedObject private var apple = AppleCalendarSync.shared
    @ObservedObject private var reminders = AgendaReminders.shared
    @State private var destinationCalendarID = ""
    let original: AgendaItem
    private let onSize: (CGSize, Bool) -> Void
    let close: () -> Void
    private var isExisting: Bool { item.apple != nil || agenda.items.contains(where:{$0.id == item.id}) }
    private var isRecurringAppleEvent: Bool { original.apple?.kind == .event && original.apple?.recurring == true }
    private var isReadOnlyAppleItem: Bool { item.apple?.locked == true }
    private var repeatChanged: Bool {
        item.rule?.unit != original.rule?.unit || item.rule?.through != original.rule?.through
    }
    init(item: AgendaItem,opt: Options,agenda: Agenda,onSize: @escaping (CGSize, Bool) -> Void,close: @escaping () -> Void) {
        self.onSize = onSize
        original = item
        _item = State(initialValue:item)
        _titleSelection = State(initialValue:TextSelection(insertionPoint:item.title.endIndex))
        self.opt = opt; self.agenda = agenda; self.close = close
        let c = CivilDay.calendar(.gregorian,opt.zone)
        _picked = State(initialValue:item.start ?? c.date(from:DateComponents(year:item.date.year,month:item.date.month,day:item.date.day,hour:9))!)
        _timed = State(initialValue:item.start != nil)
    }
    func save() {
        item.title = item.title.trimmingCharacters(in:.whitespacesAndNewlines)
        guard !item.title.isEmpty, item.apple?.locked != true, !invalidRepeatEnd else { return }
        item.date = CivilDay(picked,zone:opt.zone)
        item.start = item.kind == .event && timed ? picked : nil
        if item.apple == nil && !isExisting && !destinationCalendarID.isEmpty {
            if apple.createItem(item,calendarID:destinationCalendarID) { close() }
            return
        }
        if isRecurringAppleEvent && repeatChanged {
            finish(.future)
            return
        }
        if original.occurrenceDay != nil || isRecurringAppleEvent { confirm(.scope(deleting:false)) }
        else { finish(.series) }
    }
    private func confirm(_ prompt: Confirmation) {
        confirmation = prompt
        confirmationOpen = true
    }
    func finish(_ range: EditRange, delete: Bool = false) {
        agenda.edit(item,original:original,range:range,delete:delete)
        if confirmationOpen {
            closeAfterConfirmation = agenda.problem == nil
            confirmationOpen = false
        } else if agenda.problem == nil {
            close()
        }
    }
    private let railWidth: CGFloat = 76
    private let formWidth: CGFloat = 424
    private var canvasBg: Color {
        colorScheme == .dark ? Color(red:0.098,green:0.106,blue:0.129) : Color(red:0.973,green:0.980,blue:0.988)
    }
    private var cardBg: Color {
        colorScheme == .dark ? Color(red:0.133,green:0.145,blue:0.180) : .white
    }
    private var cardBorder: Color {
        colorScheme == .dark ? Color(red:0.192,green:0.208,blue:0.259) : Color(red:0.886,green:0.910,blue:0.941)
    }
    private var pillBg: Color {
        colorScheme == .dark ? Color(red:0.169,green:0.184,blue:0.231) : Color(red:0.945,green:0.961,blue:0.976)
    }
    private var railBg: Color {
        colorScheme == .dark ? Color(red:0.067,green:0.075,blue:0.094) : Color(red:0.118,green:0.161,blue:0.231)
    }
    private var cancelBg: Color {
        colorScheme == .dark ? Color(red:0.169,green:0.184,blue:0.231) : Color(red:0.886,green:0.910,blue:0.941)
    }

    var body: some View {
        HStack(spacing:0) {
            charcoalRail
            FittedWindow(width:formWidth,bodyLimit:bodyLimit,spacing:12,inset:16,onSize:{ size, initial in
                onSize(CGSize(width:railWidth + size.width,height:size.height),initial)
            }) {
                titleField.padding(.top,22)
            } fields: {
                editorFields
            } footer: {
                HStack(spacing:8) {
                    Spacer()
                    Button(action:close) {
                        Text(opt.t("انصراف","Cancel"))
                            .font(vaz(12,bold:false))
                            .foregroundStyle(.primary)
                            .padding(.horizontal,16).padding(.vertical,7)
                            .background(cancelBg,in:RoundedRectangle(cornerRadius:10))
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .keyboardShortcut(.cancelAction)
                    let saveDisabled = item.apple?.locked == true || invalidRepeatEnd || item.title.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty
                    Button(action:save) {
                        Text(opt.t("ذخیره","Save"))
                            .font(vaz(12,bold:true))
                            .foregroundStyle(.white)
                            .padding(.horizontal,20).padding(.vertical,7)
                            .background(Color.accentColor,in:RoundedRectangle(cornerRadius:10))
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .opacity(saveDisabled ? 0.42 : 1)
                    .disabled(saveDisabled)
                    .keyboardShortcut(.defaultAction)
                }
            }
            .background(canvasBg)
        }
        .frame(width:railWidth + formWidth)
        .background(canvasBg)
        .ignoresSafeArea(.container,edges:.top)
        .transaction { transaction in
            transaction.animation = nil
            transaction.disablesAnimations = true
        }
        .font(vaz(14)).environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
        .environment(\.calendar,CivilDay.calendar(opt.primary,opt.zone)).environment(\.timeZone,opt.zone)
        .environment(\.locale,Locale(identifier:opt.fa ? "fa_IR" : "en_US"))
         .onAppear {
            focus = true
            if !opt.checkpoint { reminders.refreshAuthorization() }
            if !isExisting {
                destinationCalendarID = apple.resolvedDefaultDestination(for:item.kind)
            }
        }
        .onReceive(NotificationCenter.default.publisher(for:NSApplication.didBecomeActiveNotification)) { _ in
            if !opt.checkpoint { reminders.refreshAuthorization() }
        }
        .onChange(of:item.kind) { _,k in
            expandedTimeField = nil
            alertMenuOpen = false
            missingMenuOpen = false
            destMenuOpen = false
            if item.reminderMinutes != nil && timed {
                item.reminderMinutes = k == .event ? 15 : 540
            }
            if !isExisting {
                destinationCalendarID = apple.resolvedDefaultDestination(for:k)
            }
        }
        .onChange(of:timed) { _,now in
            expandedTimeField = nil
            alertMenuOpen = false
            if item.reminderMinutes != nil { item.reminderMinutes = now ? 15 : 540 }
        }
        .sheet(isPresented:$confirmationOpen,onDismiss:{
            guard closeAfterConfirmation else { return }
            closeAfterConfirmation = false
            close()
        }) {
            editorConfirmation
        }
    }

    private var editorConfirmation: some View {
        VStack(alignment:.leading,spacing:16) {
            switch confirmation {
            case .removal:
                ViewThatFits(in:.vertical) {
                    removalConfirmationText.fixedSize(horizontal:false,vertical:true)
                    ScrollView { removalConfirmationText }
                }
                .frame(maxHeight:200)
            case .scope:
                Text(opt.t("دامنهٔ تغییر","Apply to"))
                    .font(vaz(14,bold:true))
                    .accessibilityAddTraits(.isHeader)
                    .frame(maxWidth:.infinity,alignment:.leading)
            }

            VStack(spacing:6) {
                switch confirmation {
                case .removal:
                    if isRecurringAppleEvent {
                        confirmationButton(opt.t("حذف فقط همین نوبت","Delete Only This Occurrence"),role:.destructive) {
                            finish(.occurrence,delete:true)
                        }
                        confirmationButton(opt.t("حذف این نوبت و نوبت‌های بعدی","Delete This and Future Occurrences"),role:.destructive) {
                            finish(.future,delete:true)
                        }
                    } else {
                        confirmationButton(opt.t("حذف","Delete"),role:.destructive) {
                            if original.occurrenceDay != nil { confirm(.scope(deleting:true)) }
                            else { finish(.series,delete:true) }
                        }
                    }
                case .scope(let deleting):
                    let role: ButtonRole? = deleting ? .destructive : nil
                    confirmationButton(opt.t("فقط این مورد","This occurrence"),role:role) { finish(.occurrence,delete:deleting) }
                    confirmationButton(opt.t("این مورد و بعد از آن","This and future occurrences"),role:role) { finish(.future,delete:deleting) }
                    if !isRecurringAppleEvent {
                        confirmationButton(opt.t("تمام مجموعه","Entire series"),role:role) { finish(.series,delete:deleting) }
                    }
                }
                confirmationButton(opt.t("انصراف","Cancel"),role:.cancel) { confirmationOpen = false }
                    .keyboardShortcut(.cancelAction)
            }
            .buttonStyle(.bordered)
            .buttonBorderShape(.capsule)
            .controlSize(.large)
        }
        .padding(18)
        .frame(width:290)
        // The native sheet keeps its initial height when local removal advances to scope.
        .frame(minHeight:original.occurrenceDay == nil ? nil : 220)
        .presentationSizing(.fitted)
        .environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
    }

    private var removalConfirmationText: some View {
        VStack(alignment:.leading,spacing:8) {
            Text(deleteDialogTitle).font(vaz(14,bold:true)).accessibilityAddTraits(.isHeader)
            Text(deleteDialogMessage).font(vaz(12)).foregroundStyle(.secondary)
        }
        .multilineTextAlignment(.leading)
        .frame(maxWidth:.infinity,alignment:.leading)
    }

    private func confirmationButton(_ title: String, role: ButtonRole? = nil, action: @escaping () -> Void) -> some View {
        Button(role:role) {
            guard confirmationOpen else { return }
            action()
        } label:{
            Text(title).font(vaz(12)).multilineTextAlignment(.center)
                .frame(maxWidth:.infinity)
        }
        .tint(role == .destructive ? .red : nil)
    }

    private var deleteDialogTitle: String {
        let name = original.title.trimmingCharacters(in:.whitespacesAndNewlines)
        if name.isEmpty { return opt.t("این مورد حذف شود؟","Delete this item?") }
        return opt.t("«\(isolated(name))» حذف شود؟","Delete “\(isolated(name))”?")
    }
    private var deleteDialogMessage: String {
        if let link = original.apple {
            let name = isolated(link.displayName)
            if link.kind == .event {
                if link.recurring {
                    return opt.t(
                        "این رویداد در تقویم «\(name)» تکراری است. کدام نوبت‌ها حذف شوند؟",
                        "This is a repeating event in “\(name)”. Which occurrences do you want to delete?"
                    )
                }
                return opt.t(
                    "این رویداد از تقویم «\(name)» در تقویم مک حذف می‌شود.",
                    "This will delete this event from “\(name)” in macOS Calendar."
                )
            }
            return opt.t(
                "این یادآور از فهرست «\(name)» در یادآورهای مک حذف می‌شود.",
                "This will delete this reminder from “\(name)” in macOS Reminders."
            )
        }
        return opt.t(
            "این مورد از برنامهٔ دال‌کلندر روی این مک حذف می‌شود.",
            "This will remove this item from DalCalendar on this Mac."
        )
    }
    private func isolated(_ text: String) -> String { "\u{2068}\(text)\u{2069}" }
    private var charcoalRail: some View {
        VStack(spacing:10) {
            VStack(spacing:8) {
                railTab(.event,opt.t("رویداد","Event"))
                railTab(.task,opt.t("کار","Task"))
            }
            .disabled(item.apple != nil || item.occurrenceDay != nil)
            Spacer(minLength:12)
            if item.apple?.locked != true && isExisting {
                Button(role:.destructive) { confirm(.removal) } label:{
                    Image(systemName:"trash")
                        .font(.system(size:14,weight:.medium))
                        .foregroundStyle(Color.white.opacity(0.82))
                        .frame(width:44,height:36)
                        .background(Color.white.opacity(0.09),in:RoundedRectangle(cornerRadius:10))
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .help(opt.t("حذف","Delete"))
                .accessibilityLabel(opt.t("حذف","Delete"))
            }
        }
        .padding(.horizontal,10)
        .padding(.top,27)
        .padding(.bottom,16)
        .frame(width:railWidth)
        .frame(maxHeight:.infinity)
        .background(railBg)
    }

    private func railTab(_ kind: ItemKind, _ title: String) -> some View {
        let selected = item.kind == kind
        return Button { item.kind = kind } label: {
            Text(title)
                .font(vaz(12,bold:true))
                .frame(maxWidth:.infinity,minHeight:36)
                .foregroundStyle(selected ? Color.white : Color.white.opacity(0.72))
                .background(selected ? Color.accentColor : Color.white.opacity(0.08),in:RoundedRectangle(cornerRadius:10))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .opacity((item.apple != nil || item.occurrenceDay != nil) && !selected ? 0.45 : 1)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private var startDay: CivilDay { CivilDay(picked,zone:opt.zone) }
    private var invalidRepeatEnd: Bool { item.rule?.through.map { $0 < startDay } ?? false }

    private func repeatTitle(_ unit: RepeatUnit) -> String {
        switch unit {
        case .none: opt.t("هرگز","Never")
        case .daily: opt.t("روزانه","Daily")
        case .weekly: opt.t("هفتگی","Weekly")
        case .monthly: opt.t("ماهانه","Monthly")
        case .yearly: opt.t("سالانه","Yearly")
        }
    }

    private var repeatSettings: some View {
        VStack(alignment:.leading,spacing:10) {
            Text(opt.t("تکرار","Repeat"))
                .font(vaz(12,bold:true))
                .accessibilityAddTraits(.isHeader)
            HStack(spacing:2) {
                ForEach(RepeatUnit.allCases,id:\.self) { unit in
                    let selected = (item.rule?.unit ?? .none) == unit
                    Button {
                        endDateOpen = false
                        if unit == .none { item.rule = nil }
                        else if item.rule == nil {
                            item.rule = RepeatRule(unit:unit,persian:opt.persianPrimary,zoneID:opt.zone.identifier)
                        } else { item.rule?.unit = unit }
                    } label: {
                        Text(repeatTitle(unit))
                            .font(vaz(12,bold:selected))
                            .lineLimit(1).minimumScaleFactor(0.85)
                            .foregroundStyle(selected ? Color.white : Color.primary)
                            .frame(maxWidth:.infinity,minHeight:24)
                            .background(selected ? Color.accentColor : .clear,in:RoundedRectangle(cornerRadius:5))
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                }
            }
            .padding(3)
            .background(pillBg,in:RoundedRectangle(cornerRadius:10))
            .accessibilityElement(children:.contain)
            .accessibilityLabel(opt.t("تکرار","Repeat"))
            .disabled(isReadOnlyAppleItem)
            if item.apple?.hasCustomRecurrence == true && !isReadOnlyAppleItem {
                let detail = opt.fa ? item.apple?.customRecurrenceFa : item.apple?.customRecurrenceEn
                let notice = (detail?.isEmpty == false)
                    ? opt.t(
                        "الگوی فعلی: \(detail!) — با تغییر این بخش، الگوی جدید جایگزین می‌شود.",
                        "Current repeat: \(detail!) — changing repeat will replace it."
                    )
                    : opt.t(
                        "این مورد الگوی تکرار سفارشی دارد؛ با تغییر این بخش، الگوی جدید جایگزین می‌شود.",
                        "This item has a custom repeat pattern; changing repeat will replace it."
                    )
                Text(notice)
                    .font(vaz(11.5))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal:false,vertical:true)
            }
            if let rule = item.rule {
                Divider()
                LabeledContent(opt.t("پایان تکرار","End repeat")) {
                    let hasEnd = item.rule?.through != nil
                    HStack(spacing:2) {
                        Button {
                            item.rule?.through = nil
                            endDateOpen = false
                        } label: {
                            Text(opt.t("بدون پایان","Never"))
                                .font(vaz(11,bold:!hasEnd))
                                .foregroundStyle(!hasEnd ? Color.white : Color.secondary)
                                .padding(.horizontal,10).padding(.vertical,4)
                                .background(!hasEnd ? Color.accentColor : .clear,in:RoundedRectangle(cornerRadius:6))
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        Button {
                            item.rule?.through = startDay
                            endDateOpen = true
                        } label: {
                            Text(opt.t("در تاریخ","On date"))
                                .font(vaz(11,bold:hasEnd))
                                .foregroundStyle(hasEnd ? Color.white : Color.secondary)
                                .padding(.horizontal,10).padding(.vertical,4)
                                .background(hasEnd ? Color.accentColor : .clear,in:RoundedRectangle(cornerRadius:6))
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(2)
                    .background(pillBg,in:RoundedRectangle(cornerRadius:8))
                    .disabled(isReadOnlyAppleItem)
                }
                if let end = rule.through {
                    let kind: Calendar.Identifier = (item.apple != nil ? opt.persianPrimary : rule.persian) ? .persian : .gregorian
                    LabeledContent(opt.t("تاریخ پایان","End date")) {
                        DatePickerButton(kind:kind,selection:max(end,startDay),label:end.label(kind),
                                         earliest:startDay,pillBackground:pillBg,isPresented:$endDateOpen) { day in
                            item.rule?.through = day
                        }
                        .disabled(isReadOnlyAppleItem)
                    }
                    if invalidRepeatEnd {
                        Text(opt.t("تاریخ پایان باید در روز شروع یا بعد از آن باشد.","Choose an end date on or after the start date."))
                            .foregroundStyle(.red).font(vaz(12))
                    }
                }
                if rule.unit.usesDayOfMonth && item.apple == nil && destinationCalendarID.isEmpty {
                    Divider()
                    let currentMissing = item.rule?.missing ?? .settings
                    LabeledContent(opt.t("روز ناموجود","Missing date")) {
                        Button { missingMenuOpen.toggle() } label: {
                            HStack(spacing:5) {
                                Text(missingDayTitle(currentMissing))
                                    .font(vaz(12))
                                    .lineLimit(1)
                                Image(systemName:missingMenuOpen ? "chevron.up" : "chevron.down")
                                    .font(.system(size:8,weight:.semibold))
                                    .foregroundStyle(.secondary)
                            }
                            .foregroundStyle(.primary)
                            .padding(.horizontal,10).padding(.vertical,6)
                            .background(pillBg,in:RoundedRectangle(cornerRadius:8))
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .disabled(item.apple != nil)
                        .background {
                            PickerPopover(isPresented:$missingMenuOpen,placement:.below,tintPill:true) {
                                VStack(spacing:4) {
                                    ForEach(MissingDay.allCases,id:\.self) { choice in
                                        let selected = choice == currentMissing
                                        Button {
                                            item.rule?.missing = choice
                                            missingMenuOpen = false
                                        } label: {
                                            HStack(spacing:6) {
                                                Text(missingDayTitle(choice))
                                                    .font(vaz(12))
                                                    .lineLimit(1)
                                                Spacer(minLength:4)
                                                if selected {
                                                    Image(systemName:"checkmark")
                                                        .font(.system(size:10,weight:.semibold))
                                                }
                                            }
                                            .foregroundStyle(selected ? Color.white : Color.primary)
                                            .padding(.horizontal,10).padding(.vertical,7)
                                            .frame(maxWidth:.infinity,alignment:.leading)
                                            .background(selected ? Color.accentColor : .clear,in:RoundedRectangle(cornerRadius:7))
                                            .contentShape(Rectangle())
                                        }
                                        .buttonStyle(.plain)
                                    }
                                }
                                .padding(6)
                                .frame(width:136)
                                .environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
                            }
                        }
                    }
                }
            }
        }
        .labeledContentStyle(SettingsLabelStyle())
        .frame(maxWidth:.infinity,alignment:.leading)
        .padding(12)
        .background(cardBg,in:RoundedRectangle(cornerRadius:12))
        .overlay(RoundedRectangle(cornerRadius:12).stroke(cardBorder,lineWidth:1))
    }

    private func destinationRow(title: String, color: Color, selected: Bool, action: @escaping () -> Void) -> some View {
        Button(action:action) {
            HStack(spacing:6) {
                Circle()
                    .fill(color)
                    .frame(width:8,height:8)
                    .overlay(Circle().stroke(Color.white.opacity(selected ? 0.8 : 0),lineWidth:1))
                Text(title)
                    .font(vaz(12))
                    .lineLimit(1)
                Spacer(minLength:6)
                if selected {
                    Image(systemName:"checkmark")
                        .font(.system(size:10,weight:.semibold))
                }
            }
            .foregroundStyle(selected ? Color.white : Color.primary)
            .padding(.horizontal,10).padding(.vertical,7)
            .frame(maxWidth:.infinity,alignment:.leading)
            .background(selected ? Color.accentColor : .clear,in:RoundedRectangle(cornerRadius:7))
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }

    private func missingDayTitle(_ choice: MissingDay) -> String {
        switch choice {
        case .settings: opt.t("طبق تنظیمات","Follow Settings")
        case .last: opt.t("آخرین روز","Last day")
        case .skip: opt.t("رد کردن","Skip")
        }
    }

    private func alertTitle(_ minutes: Int) -> String {
        switch minutes {
        case 0: opt.t("هنگام رویداد","At event time")
        case 60: opt.t("۱ ساعت قبل","1 hour before")
        case 1440: opt.t("۱ روز قبل","1 day before")
        default: opt.t("\(digits(minutes)) دقیقه قبل","\(minutes) minutes before")
        }
    }

    private func timeExpansion(_ field: TimeField) -> Binding<Bool> {
        Binding(get:{ expandedTimeField == field },set:{ open in
            if open { expandedTimeField = field }
            else if expandedTimeField == field { expandedTimeField = nil }
        })
    }

    private func timePicker(_ field: TimeField, minutes: Binding<Int>) -> some View {
        FastTimePicker(title:opt.t("ساعت","Time"),opt:opt,minutes:minutes,expanded:timeExpansion(field))
    }

    private var alertBentoCard: some View {
        VStack(alignment:.leading,spacing:10) {
            HStack(spacing:6) {
                Text(opt.t("یادآوری","Alert"))
                    .font(vaz(11,bold:true))
                    .foregroundStyle(.secondary)
                Spacer(minLength:4)
                Toggle(opt.t("یادآوری","Alert"),isOn:Binding(
                    get:{ item.reminderMinutes != nil },
                    set:{
                        item.reminderMinutes = $0 ? (timed && item.kind == .event ? 15 : 540) : nil
                        if $0 && !opt.checkpoint { reminders.refreshAuthorization() }
                        if !$0 {
                            timeExpansion(.reminder).wrappedValue = false
                            alertMenuOpen = false
                        }
                    }
                ))
                .labelsHidden()
                .toggleStyle(.switch)
                .controlSize(.small)
            }
            if let minutes = item.reminderMinutes {
                if timed && item.kind == .event {
                    Button { alertMenuOpen.toggle() } label: {
                        HStack(spacing:4) {
                            Text(alertTitle(minutes))
                                .font(vaz(12))
                                .lineLimit(1)
                            Image(systemName:alertMenuOpen ? "chevron.up" : "chevron.down")
                                .font(.system(size:8,weight:.semibold))
                                .foregroundStyle(.secondary)
                        }
                        .foregroundStyle(.primary)
                        .frame(maxWidth:.infinity)
                        .padding(.horizontal,8).padding(.vertical,6)
                        .background(pillBg,in:RoundedRectangle(cornerRadius:8))
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(opt.t("زمان هشدار","Alert"))
                    .accessibilityValue(alertTitle(minutes))
                    .background {
                        PickerPopover(isPresented:$alertMenuOpen,placement:.below,tintPill:true) {
                            VStack(spacing:4) {
                                ForEach([0,5,15,30,60,1440],id:\.self) { value in
                                    let selected = value == minutes
                                    Button {
                                        item.reminderMinutes = value
                                        alertMenuOpen = false
                                    } label: {
                                        HStack(spacing:6) {
                                            Text(alertTitle(value))
                                                .font(vaz(12))
                                                .lineLimit(1)
                                            Spacer(minLength:4)
                                            if selected {
                                                Image(systemName:"checkmark")
                                                    .font(.system(size:10,weight:.semibold))
                                            }
                                        }
                                        .foregroundStyle(selected ? Color.white : Color.primary)
                                        .padding(.horizontal,10).padding(.vertical,7)
                                        .frame(maxWidth:.infinity,alignment:.leading)
                                        .background(selected ? Color.accentColor : .clear,in:RoundedRectangle(cornerRadius:7))
                                        .contentShape(Rectangle())
                                    }
                                    .buttonStyle(.plain)
                                }
                            }
                            .padding(6)
                            .frame(width:130)
                            .environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
                        }
                    }
                } else {
                    FastTimePicker(
                        title:opt.t("ساعت","Time"),
                        opt:opt,
                        minutes:Binding(get:{ item.reminderMinutes ?? 540 },set:{ item.reminderMinutes = $0 }),
                        expanded:timeExpansion(.reminder),
                        showTitle:false,
                        compactPill:pillBg,
                        fillWidth:true
                    )
                }
            } else {
                Text(opt.t("خاموش","Off"))
                    .font(vaz(12))
                    .foregroundStyle(.secondary)
                    .frame(maxWidth:.infinity)
                    .padding(.vertical,6)
                    .background(pillBg,in:RoundedRectangle(cornerRadius:8))
                    .opacity(0.6)
            }
        }
        .padding(12)
        .frame(width:154,alignment:.leading)
        .frame(maxHeight:.infinity,alignment:.top)
        .background(cardBg,in:RoundedRectangle(cornerRadius:12))
        .overlay(RoundedRectangle(cornerRadius:12).stroke(cardBorder,lineWidth:1))
    }

    private var dateBentoCard: some View {
        VStack(alignment:.leading,spacing:10) {
            HStack(spacing:6) {
                Text(item.kind == .event ? opt.t("تاریخ و ساعت","Date & Time") : opt.t("تاریخ","Date"))
                    .font(vaz(11,bold:true))
                    .foregroundStyle(.secondary)
                Spacer(minLength:4)
                if item.kind == .event {
                    Text(opt.t("تمام‌روز","All day"))
                        .font(vaz(11))
                        .foregroundStyle(.secondary)
                    Toggle(opt.t("تمام‌روز","All day"),isOn:Binding(get:{ !timed },set:{ timed = !$0 }))
                        .labelsHidden()
                        .toggleStyle(.switch)
                        .controlSize(.small)
                }
            }
            HStack(spacing:8) {
                DatePickerButton(kind:opt.primary,selection:startDay,
                                 label:startDay.label(opt.primary),
                                 pillBackground:pillBg,fillWidth:true,isPresented:$dateOpen) { day in
                    let calendar = CivilDay.calendar(.gregorian,opt.zone)
                    let time = calendar.dateComponents([.hour,.minute],from:picked)
                    if let instant = calendar.date(from:DateComponents(year:day.year,month:day.month,day:day.day,hour:time.hour,minute:time.minute)) { picked = instant }
                }
                if item.kind == .event {
                    FastTimePicker(title:opt.t("ساعت","Time"),opt:opt,minutes:eventTime,
                                   expanded:timeExpansion(.event),showTitle:false,compactPill:pillBg)
                        .fixedSize(horizontal:true,vertical:false)
                        .disabled(!timed)
                        .opacity(timed ? 1 : 0.38)
                }
            }
        }
        .padding(12)
        .frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.topLeading)
        .background(cardBg,in:RoundedRectangle(cornerRadius:12))
        .overlay(RoundedRectangle(cornerRadius:12).stroke(cardBorder,lineWidth:1))
    }

    private var eventTime: Binding<Int> {
        let calendar = CivilDay.calendar(.gregorian,opt.zone)
        return Binding(
            get:{
                let parts = calendar.dateComponents([.hour,.minute],from:picked)
                return (parts.hour ?? 0) * 60 + (parts.minute ?? 0)
            },
            set:{ minutes in
                let day = startDay
                let components = DateComponents(year:day.year,month:day.month,day:day.day,
                                                hour:minutes / 60,minute:minutes % 60)
                if let date = calendar.date(from:components) { picked = date }
            }
        )
    }

    private var titleOutline: some View {
        GeometryReader { proxy in
            let frame = proxy.frame(in:.global)
            let left = (frame.minX * displayScale).rounded() / displayScale
            let top = (frame.minY * displayScale).rounded() / displayScale
            let right = (frame.maxX * displayScale).rounded() / displayScale
            let bottom = (frame.maxY * displayScale).rounded() / displayScale
            let width = (displayScale * (focus ? 1.5 : 1)).rounded() / displayScale
            let bounds = CGRect(x:left-frame.minX,y:top-frame.minY,width:right-left,height:bottom-top)
                .insetBy(dx:width/2,dy:width/2)
            Path(roundedRect:bounds,cornerRadius:10-width/2)
                .stroke(focus ? Color.accentColor : Color.primary.opacity(0.23),lineWidth:width)
        }
    }

    private var titleField: some View {
        TextField(opt.t("عنوان","Subject"),text:$item.title,selection:$titleSelection)
            .font(vaz(16)).textFieldStyle(.plain).padding(11)
            .background(.background,in:RoundedRectangle(cornerRadius:10))
            .overlay {
                titleOutline.allowsHitTesting(false)
            }
            .focused($focus).onSubmit(save)
            .onChange(of:titleSelection) { _, selection in
                guard placingInitialCaret, let selection else { return }
                placingInitialCaret = false
                // AppKit can select the existing title when the field first becomes active.
                if !selection.isInsertion {
                    titleSelection = TextSelection(insertionPoint:item.title.endIndex)
                }
            }
    }

    var bodyLimit: CGFloat { min(680,max(240,(NSScreen.main?.visibleFrame.height ?? 760) - 140)) }
    private var editorFields: some View {
        VStack(alignment:.leading,spacing:12) {
            HStack(alignment:.top,spacing:10) {
                dateBentoCard
                if item.apple == nil {
                    alertBentoCard
                }
            }
            .fixedSize(horizontal:false,vertical:true)
            if item.apple == nil && item.reminderMinutes != nil && !opt.checkpoint && reminders.notificationsBlocked {
                VStack(alignment:.leading,spacing:6) {
                    Text(opt.t("اعلان‌های DalCalendar در تنظیمات مک غیرفعال هستند.",
                               "Notifications for DalCalendar are disabled in System Settings."))
                        .font(vaz(12))
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal:false,vertical:true)
                    Button(opt.t("باز کردن تنظیمات اعلان‌ها","Open Notification Settings")) {
                        AgendaReminders.openSystemNotificationSettings()
                    }
                    .controlSize(.small)
                }
                .frame(maxWidth:.infinity,alignment:.leading)
                .padding(12)
                .background(.quaternary.opacity(0.45),in:RoundedRectangle(cornerRadius:12))
            }
            repeatSettings
            if !opt.checkpoint {
                if let link = item.apple {
                    LabeledContent(opt.t("محل ذخیره","Destination")) {
                        HStack(spacing:4) {
                            Circle().fill(link.color ?? .blue).frame(width:8,height:8)
                            Text(link.displayName)
                        }
                        .environment(\.layoutDirection,.leftToRight)
                    }
                        .labeledContentStyle(SettingsLabelStyle())
                        .padding(12)
                        .background(cardBg,in:RoundedRectangle(cornerRadius:12))
                        .overlay(RoundedRectangle(cornerRadius:12).stroke(cardBorder,lineWidth:1))
                } else if !isExisting {
                    let destinations = apple.writableDestinations(for:item.kind)
                    if !destinations.isEmpty {
                        let selectedDest = destinations.first(where:{ $0.id == destinationCalendarID })
                        let destLabel = selectedDest?.displayName ?? opt.t("روی این مک","On this Mac")
                        let destColor = selectedDest?.color ?? Color.secondary
                        LabeledContent(opt.t("محل ذخیره","Destination")) {
                            Button { destMenuOpen.toggle() } label: {
                                HStack(spacing:6) {
                                    Circle().fill(destColor).frame(width:8,height:8)
                                    Text(destLabel)
                                        .font(vaz(12))
                                        .lineLimit(1)
                                    Image(systemName:destMenuOpen ? "chevron.up" : "chevron.down")
                                        .font(.system(size:8,weight:.semibold))
                                        .foregroundStyle(.secondary)
                                }
                                .foregroundStyle(.primary)
                                .padding(.horizontal,10).padding(.vertical,6)
                                .background(pillBg,in:RoundedRectangle(cornerRadius:8))
                                .contentShape(Rectangle())
                                .environment(\.layoutDirection,.leftToRight)
                            }
                            .buttonStyle(.plain)
                            .background {
                                PickerPopover(isPresented:$destMenuOpen,placement:.below,tintPill:true) {
                                    VStack(spacing:4) {
                                        destinationRow(title:opt.t("روی این مک","On this Mac"),color:.secondary,selected:destinationCalendarID.isEmpty) {
                                            destinationCalendarID = ""
                                            destMenuOpen = false
                                        }
                                        ForEach(destinations) { cal in
                                            destinationRow(title:cal.displayName,color:cal.color,selected:destinationCalendarID == cal.id) {
                                                destinationCalendarID = cal.id
                                                destMenuOpen = false
                                            }
                                        }
                                    }
                                    .padding(6)
                                    .frame(minWidth:210)
                                    .environment(\.layoutDirection,.leftToRight)
                                }
                            }
                        }
                        .labeledContentStyle(SettingsLabelStyle())
                        .padding(12)
                        .background(cardBg,in:RoundedRectangle(cornerRadius:12))
                        .overlay(RoundedRectangle(cornerRadius:12).stroke(cardBorder,lineWidth:1))
                    }
                }
            }
            if let problem = agenda.problem { Text(problem).foregroundStyle(.red) }
        }
    }

}

enum PreferenceTab: CaseIterable {
    case general, calendars, widgets, weather, data, updates, about
    var icon: String {
        switch self {
        case .general: "slider.horizontal.3"
        case .calendars: "calendar"
        case .widgets: "square.grid.2x2"
        case .weather: "cloud.sun"
        case .data: "externaldrive"
        case .updates: "arrow.triangle.2.circlepath"
        case .about: "info.circle"
        }
    }
    @MainActor func title(_ o:Options) -> String {
        switch self {
        case .general: o.t("عمومی","General")
        case .calendars: o.t("تقویم‌ها","Calendars")
        case .widgets: o.t("ویجت‌ها","Widgets")
        case .weather: o.t("آب‌وهوا","Weather")
        case .data: o.t("داده‌ها","Data")
        case .updates: o.t("به‌روزرسانی","Updates")
        case .about: o.t("درباره","About")
        }
    }
}
private struct SettingsLabelStyle: LabeledContentStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing:16) {
            configuration.label
            Spacer(minLength:12)
            configuration.content.fixedSize(horizontal:true,vertical:false)
        }
    }
}

private struct SettingsSwitchStyle: ToggleStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing:16) {
            configuration.label.accessibilityHidden(true)
            Spacer(minLength:12)
            Toggle(isOn:configuration.$isOn) { configuration.label }
                .labelsHidden()
                .toggleStyle(.switch)
                .fixedSize()
        }
    }
}

struct SettingsGroup<Content: View>: View {
    let title: String?
    @ViewBuilder var content: Content

    init(_ title: String? = nil, @ViewBuilder content: () -> Content) {
        self.title = title
        self.content = content()
    }

    var body: some View {
        VStack(alignment:.leading,spacing:9) {
            if let title {
                Text(title).font(vaz(15,bold:true)).accessibilityAddTraits(.isHeader)
            }
            VStack(spacing:0) {
                Group(subviews:content) { rows in
                    ForEach(rows) { row in
                        if row.id != rows.first?.id { Divider() }
                        row.frame(maxWidth:.infinity,alignment:.leading).padding(.vertical,10)
                    }
                }
            }
            .padding(.horizontal,15)
            .background(.primary.opacity(0.045),in:RoundedRectangle(cornerRadius:14))
            .overlay { RoundedRectangle(cornerRadius:14).strokeBorder(.primary.opacity(0.055)) }
        }
    }
}
struct MenuBarIndicatorPicker: NSViewRepresentable {
    let title: String
    let persian: Bool
    let sample: AgendaIndicatorSummary
    @Binding var selection: MenuBarAgendaIndicator

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeNSView(context: Context) -> NSPopUpButton {
        let button = NSPopUpButton(frame:.zero,pullsDown:false)
        button.target = context.coordinator
        button.action = #selector(Coordinator.selectIndicator(_:))
        return button
    }

    func updateNSView(_ button: NSPopUpButton, context: Context) {
        let coordinator = context.coordinator
        coordinator.selection = $selection
        if coordinator.persian != persian {
            coordinator.persian = persian
            let direction: NSUserInterfaceLayoutDirection = persian ? .rightToLeft : .leftToRight
            button.userInterfaceLayoutDirection = direction
            button.menu?.userInterfaceLayoutDirection = direction
            button.setAccessibilityLabel(title)
            button.removeAllItems()
            for style in MenuBarAgendaIndicator.allCases {
                button.addItem(withTitle:style.title(persian:persian))
                button.lastItem?.representedObject = style.rawValue
                button.lastItem?.image = style.pickerImage(for:sample,persian:persian)
            }
        }
        button.selectItem(withTitle:selection.title(persian:persian))
    }

    @MainActor final class Coordinator: NSObject {
        var persian: Bool?
        var selection: Binding<MenuBarAgendaIndicator>?

        @objc func selectIndicator(_ button: NSPopUpButton) {
            guard let rawValue = button.selectedItem?.representedObject as? String,
                  let style = MenuBarAgendaIndicator(rawValue:rawValue) else { return }
            selection?.wrappedValue = style
        }
    }
}

struct CountdownColorPicker: View {
    @Environment(\.colorScheme) private var scheme
    @State private var isOpen = false
    let title: String
    let persian: Bool
    @Binding var selection: CountdownColor

    var body: some View {
        Button {
            isOpen.toggle()
        } label: {
            HStack(spacing:6) {
                Circle().fill(selection.color(in:scheme)).frame(width:9,height:9)
                Text(selection.title(persian:persian))
                Image(systemName:"chevron.down").font(.system(size:8,weight:.semibold))
            }
        }
        .accessibilityLabel(title)
        .accessibilityValue(selection.title(persian:persian))
        .popover(isPresented:$isOpen,arrowEdge:.bottom) {
            LazyVGrid(columns:Array(repeating:GridItem(.fixed(60),spacing:6),count:5),spacing:10) {
                ForEach(CountdownColor.allCases,id:\.self) { choice in
                    let name = choice.title(persian:persian)
                    Button {
                        selection = choice
                        isOpen = false
                    } label: {
                        VStack(spacing:4) {
                            RoundedRectangle(cornerRadius:6)
                                .fill(choice.color(in:scheme))
                                .frame(width:30,height:22)
                                .overlay {
                                    if choice == selection {
                                        Image(systemName:"checkmark")
                                            .font(.system(size:10,weight:.bold))
                                            .foregroundStyle(.white).shadow(radius:1)
                                    }
                                }
                            Text(name).font(vaz(10)).multilineTextAlignment(.center)
                        }.frame(maxWidth:.infinity,minHeight:44)
                         .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(name)
                    .accessibilityAddTraits(choice == selection ? .isSelected : [])
                }
            }.padding(12)
        }
    }
}

struct WeatherPreferences: View {
    @ObservedObject var opt: Options
    @ObservedObject private var weather = WeatherService.shared
    @Environment(\.colorScheme) private var colorScheme
    @State private var searchText = ""
    @State private var onlineResults: [WeatherCity] = []
    @State private var searchingOnline = false
    @State private var onlineError = false
    @State private var onlineTask: Task<Void, Never>?
    @State private var apiKeyInput = ""
    @State private var keySaved = false

    private var filteredLocalCities: [WeatherCity] {
        WeatherCityCatalog.filter(WeatherCityCatalog.all, query: searchText)
    }

    private var displayedCities: [WeatherCity] {
        let local = filteredLocalCities
        guard !onlineResults.isEmpty else { return local }
        let existingIDs = Set(local.map(\.id))
        let extra = onlineResults.filter { !existingIDs.contains($0.id) }
        return local + extra
    }

    private var trimmedQuery: String {
        searchText.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            SettingsGroup(opt.t("نمایش آب‌وهوا", "Weather display")) {
                Toggle(opt.t("نمایش آب‌وهوا در پنجرهٔ تقویم", "Show weather in calendar popup"), isOn: $opt.weatherEnabled)
                Text(opt.t(
                    "دمای شهر انتخاب‌شده و نماد وضعیت هوا در سمت چپ نوار بالای پنجرهٔ تقویم نمایش داده می‌شود. هنگام موجود بودن نسخهٔ جدید، آیکون به‌روزرسانی به‌صورت خودکار جایگزین آن می‌شود.",
                    "Displays the selected city’s temperature and weather icon on the left side of the popup header. When an app update is available, the update icon automatically takes its place."
                ))
                .font(vaz(12))
                .foregroundStyle(.secondary)
                .fixedSize(horizontal: false, vertical: true)
                LabeledContent(opt.t("واحد دما", "Temperature unit")) {
                    Picker(opt.t("واحد دما", "Temperature unit"), selection: $opt.weatherUnit) {
                        ForEach(TemperatureUnit.allCases, id: \.self) { unit in
                            Text(unit.title(persian: opt.fa)).tag(unit)
                        }
                    }
                    .labelsHidden()
                    .fixedSize()
                }
            }

            SettingsGroup(opt.t("شهر", "City")) {
                HStack(spacing: 8) {
                    Image(systemName: "mappin.and.ellipse")
                        .font(.system(size: 13, weight: .semibold))
                        .foregroundStyle(Color.accentColor)
                    VStack(alignment: .leading, spacing: 1) {
                        Text(opt.weatherCity.displayName(persian: opt.fa))
                            .font(vaz(13, bold: true))
                        Text(opt.weatherCity.coordinateLabel)
                            .font(.system(size: 11))
                            .foregroundStyle(.secondary)
                            .environment(\.layoutDirection, .leftToRight)
                    }
                    Spacer()
                }

                VStack(alignment: .leading, spacing: 8) {
                    HStack(spacing: 6) {
                        Image(systemName: "magnifyingglass")
                            .font(.system(size: 12))
                            .foregroundStyle(.secondary)
                        TextField(opt.t("جستجوی شهر یا کشور…", "Search city or country…"), text: $searchText)
                            .textFieldStyle(.plain)
                            .font(vaz(12.5))
                        if !searchText.isEmpty {
                            Button {
                                searchText = ""
                                onlineResults = []
                                onlineError = false
                            } label: {
                                Image(systemName: "xmark.circle.fill")
                                    .font(.system(size: 12))
                                    .foregroundStyle(.secondary)
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel(opt.t("پاک کردن جستجو", "Clear search"))
                        }
                    }
                    .padding(.horizontal, 9)
                    .padding(.vertical, 6)
                    .background(.background, in: RoundedRectangle(cornerRadius: 8))
                    .overlay(RoundedRectangle(cornerRadius: 8).strokeBorder(.primary.opacity(0.12)))

                    ScrollView {
                        LazyVStack(spacing: 2) {
                            if displayedCities.isEmpty {
                                Text(opt.t(
                                    "شهری در فهرست پیش‌فرض پیدا نشد. می‌توانید به‌صورت آنلاین جستجو کنید.",
                                    "No matching city in the built-in list. Try searching online below."
                                ))
                                .font(vaz(12))
                                .foregroundStyle(.secondary)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.horizontal, 8)
                                .padding(.vertical, 10)
                            } else {
                                ForEach(displayedCities) { city in
                                    let selected = city.id == opt.weatherCity.id
                                    Button {
                                        opt.weatherCity = city
                                    } label: {
                                        HStack(spacing: 8) {
                                            Text(city.cityName(persian: opt.fa))
                                                .font(vaz(12.5, bold: selected))
                                                .lineLimit(1)
                                            if !city.countryName(persian: opt.fa).isEmpty {
                                                Text(city.countryName(persian: opt.fa))
                                                    .font(vaz(11.5))
                                                    .foregroundStyle(selected ? Color.white.opacity(0.85) : .secondary)
                                                    .lineLimit(1)
                                            }
                                            Spacer(minLength: 6)
                                            if selected {
                                                Image(systemName: "checkmark")
                                                    .font(.system(size: 10.5, weight: .bold))
                                            }
                                        }
                                        .foregroundStyle(selected ? Color.white : Color.primary)
                                        .padding(.horizontal, 9)
                                        .padding(.vertical, 6)
                                        .frame(maxWidth: .infinity, alignment: .leading)
                                        .background(selected ? Color.accentColor : .clear, in: RoundedRectangle(cornerRadius: 7))
                                        .contentShape(Rectangle())
                                    }
                                    .buttonStyle(.plain)
                                }
                            }
                        }
                        .padding(4)
                    }
                    .frame(height: 168)
                    .background(.background.opacity(0.55), in: RoundedRectangle(cornerRadius: 9))
                    .overlay(RoundedRectangle(cornerRadius: 9).strokeBorder(.primary.opacity(0.08)))

                    if trimmedQuery.count >= 2 && !opt.checkpoint {
                        HStack(spacing: 8) {
                            Button {
                                runOnlineCitySearch()
                            } label: {
                                HStack(spacing: 5) {
                                    Image(systemName: "globe")
                                        .font(.system(size: 11))
                                    Text(opt.t("جستجوی آنلاین شهرهای بیشتر…", "Search more cities online…"))
                                        .font(vaz(11.5, bold: true))
                                }
                            }
                            .buttonStyle(.link)
                            .disabled(searchingOnline)

                            if searchingOnline {
                                ProgressView().controlSize(.small)
                            } else if onlineError {
                                Text(opt.t("جستجوی آنلاین ناموفق بود.", "Online search failed."))
                                    .font(vaz(11))
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                        }
                    }
                }
            }
            .opacity(opt.weatherEnabled ? 1 : 0.55)
            .disabled(!opt.weatherEnabled)

            SettingsGroup(opt.t("منبع و به‌روزرسانی", "Source and refresh")) {
                LabeledContent(opt.t("منبع آب‌وهوا", "Weather source")) {
                    Picker(opt.t("منبع آب‌وهوا", "Weather source"), selection: $opt.weatherProvider) {
                        ForEach(WeatherProvider.allCases) { provider in
                            Text(provider.pickerTitle(persian: opt.fa)).tag(provider)
                        }
                    }
                    .labelsHidden()
                    .fixedSize()
                }

                if opt.weatherProvider.requiresAPIKey {
                    VStack(alignment: .leading, spacing: 8) {
                        HStack(spacing: 8) {
                            SecureField(opt.t("کلید API رایگان را وارد کنید", "Enter free API key"), text: $apiKeyInput)
                                .textFieldStyle(.roundedBorder)
                                .font(.system(size: 12))
                                .environment(\.layoutDirection, .leftToRight)
                            Button(opt.t("ذخیره", "Save")) {
                                WeatherAPIKeyStore.save(apiKeyInput, for: opt.weatherProvider)
                                keySaved = true
                                weather.handleAPIKeyUpdated()
                            }
                            .controlSize(.small)
                        }
                        HStack(spacing: 10) {
                            if let url = opt.weatherProvider.apiKeyURL {
                                Link(opt.t("دریافت کلید رایگان", "Get a free API key"), destination: url)
                                    .font(vaz(11.5))
                            }
                            if keySaved {
                                Text(opt.t("ذخیره شد", "Saved"))
                                    .font(vaz(11.5))
                                    .foregroundStyle(.green)
                            }
                            Spacer()
                        }
                        Text(opt.t(
                            "کلید API فقط روی همین مک نگهداری می‌شود و در فایل‌های پشتیبان ذخیره نمی‌شود.",
                            "API keys are stored privately on this Mac only and are never included in backups."
                        ))
                        .font(vaz(11))
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                    }
                }

                LabeledContent(opt.t("بازهٔ به‌روزرسانی", "Refresh interval")) {
                    Picker(opt.t("بازهٔ به‌روزرسانی", "Refresh interval"), selection: $opt.weatherRefreshMinutes) {
                        ForEach(WeatherRefreshInterval.allCases, id: \.self) { interval in
                            Text(interval.title(persian: opt.fa)).tag(interval)
                        }
                    }
                    .labelsHidden()
                    .fixedSize()
                }

                HStack(spacing: 10) {
                    if let snap = weather.snapshot, snap.cityID == opt.weatherCity.id {
                        VStack(spacing: -1.5) {
                            Image(systemName: snap.condition.symbolName)
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(snap.condition.color(in: colorScheme))
                            Text(opt.weatherUnit.shortTemperature(fromCelsius: snap.temperatureCelsius, persian: opt.fa))
                                .font(opt.fa ? vaz(9.5, bold: true) : .system(size: 9.5, weight: .bold))
                                .monospacedDigit()
                        }
                        .frame(width: 30, height: 28)

                        VStack(alignment: .leading, spacing: 2) {
                            let temp = opt.weatherUnit.fullTemperature(fromCelsius: snap.temperatureCelsius, persian: opt.fa)
                            let wind = Int(snap.windSpeedKmh.rounded())
                            let windText = opt.fa ? "باد \(digits(wind)) کیلومتر/ساعت" : "Wind \(wind) km/h"
                            Text("\(snap.condition.title(persian: opt.fa)) · \(temp) · \(windText)")
                                .font(vaz(12, bold: true))
                            let fmt = Date.FormatStyle(date: .omitted, time: .shortened, locale: Locale(identifier: opt.fa ? "fa_IR" : "en_US"))
                            Text(opt.t("آخرین دریافت", "Last updated") + "  " + snap.fetchedAt.formatted(fmt) + " · " + snap.provider.name)
                                .font(vaz(11))
                                .foregroundStyle(.secondary)
                        }
                    } else if let error = weather.lastError {
                        Text(error.message(persian: opt.fa))
                            .font(vaz(12))
                            .foregroundStyle(.secondary)
                            .fixedSize(horizontal: false, vertical: true)
                    } else {
                        Text(opt.weatherEnabled
                             ? opt.t("آمادهٔ دریافت وضعیت هوا.", "Ready to fetch weather.")
                             : opt.t("نمایش آب‌وهوا خاموش است.", "Weather display is off."))
                            .font(vaz(12))
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    if weather.isRefreshing {
                        ProgressView().controlSize(.small)
                    }
                    Button(opt.t("به‌روزرسانی", "Refresh")) {
                        weather.refreshManually(enforceCooldown: false)
                    }
                    .disabled(!opt.weatherEnabled || weather.isRefreshing || opt.checkpoint)
                }

                if let error = weather.lastError, weather.snapshot?.cityID == opt.weatherCity.id {
                    Text(error.message(persian: opt.fa))
                        .font(vaz(11.5))
                        .foregroundStyle(.orange)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
            .opacity(opt.weatherEnabled ? 1 : 0.55)
            .disabled(!opt.weatherEnabled)
        }
        .onAppear {
            apiKeyInput = WeatherAPIKeyStore.load(for: opt.weatherProvider)
            keySaved = false
        }
        .onChange(of: opt.weatherProvider) { _, next in
            apiKeyInput = WeatherAPIKeyStore.load(for: next)
            keySaved = false
        }
        .onChange(of: searchText) { _, _ in
            onlineError = false
            if trimmedQuery.isEmpty {
                onlineResults = []
            }
        }
        .onDisappear {
            onlineTask?.cancel()
        }
    }

    private func runOnlineCitySearch() {
        let query = trimmedQuery
        guard query.count >= 2 else { return }
        onlineTask?.cancel()
        searchingOnline = true
        onlineError = false
        let ua = weather.userAgent
        onlineTask = Task {
            do {
                let found = try await WeatherCityCatalog.searchOnline(query: query, userAgent: ua)
                guard !Task.isCancelled else { return }
                onlineResults = found
                searchingOnline = false
            } catch {
                guard !Task.isCancelled else { return }
                onlineError = true
                searchingOnline = false
            }
        }
    }
}

struct Preferences: View {
    @ObservedObject var opt: Options
    @ObservedObject var agenda: Agenda
    @AppStorage("skipMissing") private var skipMissing = false
    @State var tab: PreferenceTab = .general
    @ObservedObject private var services = SystemServices.shared
    let onSize: (CGSize, Bool) -> Void
    init(opt: Options,agenda: Agenda,tab: PreferenceTab = .general,onSize: @escaping (CGSize, Bool) -> Void) {
        self.opt = opt; self.agenda = agenda; _tab = State(initialValue:tab)
        self.onSize = onSize
    }
    var body: some View {
        FittedWindow(width:580,bodyLimit:429,scrollIdentity:tab,onSize:onSize) {
            HStack(spacing:6) {
                ForEach(PreferenceTab.allCases,id:\.self) { value in
                    Button { tab = value } label:{
                        VStack(spacing:4) {
                            Image(systemName:value.icon).font(.system(size:18,weight:.medium))
                            Text(value.title(opt)).font(vaz(11.5)).lineLimit(1)
                        }.frame(width:72,height:52)
                         .foregroundStyle(tab == value ? Color.accentColor : Color.secondary)
                         .background(tab == value ? Color.accentColor.opacity(0.085) : .clear,in:RoundedRectangle(cornerRadius:10))
                         .overlay {
                            RoundedRectangle(cornerRadius:10)
                                .strokeBorder(tab == value ? Color.accentColor.opacity(0.23) : .clear)
                         }
                         .contentShape(Rectangle())
                    }.buttonStyle(.plain).accessibilityAddTraits(value == tab ? .isSelected : [])
                }
            }.frame(maxWidth:.infinity).padding(.vertical,11).background(Color(nsColor:.windowBackgroundColor))
            Divider()
        } fields: {
            settingsContent
                .padding(.horizontal,32).padding(.vertical,26)
        } footer: {
            EmptyView()
        }
        .background(Color(nsColor:.windowBackgroundColor))
        .font(vaz(13))
         .environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
         .onReceive(NotificationCenter.default.publisher(for:NSApplication.didBecomeActiveNotification)) { _ in services.loginStatus = SMAppService.mainApp.status }
    }
    private func settingsPicker<Value: Hashable, Choices: View>(
        _ title: String, selection: Binding<Value>, @ViewBuilder choices: () -> Choices
    ) -> some View {
        LabeledContent(title) {
            Picker(title,selection:selection,content:choices)
                .labelsHidden()
                .fixedSize()
        }
    }

    var settingsContent: some View {
        VStack(alignment:.leading,spacing:24) {
        switch tab {
        case .general:
            SettingsGroup(opt.t("ظاهر و زبان","Appearance and language")) {
                settingsPicker(opt.t("زبان","Language"),selection:$opt.language) {
                    Text(opt.t("زبان مک","Follow Mac")).tag("system"); Text("فارسی").tag("fa"); Text("English").tag("en")
                }
                settingsPicker(opt.t("ظاهر","Appearance"),selection:$opt.appearance) {
                    Text(opt.t("ظاهر مک","Follow Mac")).tag("system")
                    Text(opt.t("روشن","Light")).tag("light"); Text(opt.t("تیره","Dark")).tag("dark")
                }
            }
            SettingsGroup(opt.t("پنجرهٔ تقویم","Calendar popup")) {
                Toggle(opt.t("باز ماندن پنجره هنگام کلیک در بیرون","Keep popup open when clicking outside"),isOn:$opt.keepPopupOpen)
                Text(opt.t("وقتی خاموش باشد، با کلیک در بیرون از تقویم پنجره بسته می‌شود. وقتی روشن باشد، با کلیک دوباره روی آیکون نوار منو یا کلید Esc بسته می‌شود.",
                           "When off, clicking outside the calendar closes the popup. When on, click the menu bar icon again or press Esc to close it."))
                    .font(vaz(12))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal:false,vertical:true)
                Toggle(opt.t("خط زدن روزهای گذشته","Cross out past days"),isOn:$opt.crossOutPastDays)
            }
            SettingsGroup(opt.t("راه‌اندازی","Startup")) {
                Toggle(opt.t("اجرا هنگام ورود به مک","Open DalCalendar at login"),isOn:Binding(
                    get:{ services.loginStatus == .enabled || services.loginStatus == .requiresApproval },set:services.login))
                if services.loginStatus == .requiresApproval {
                    Button(opt.t("تأیید در تنظیمات مک","Approve in Login Items")) { SMAppService.openSystemSettingsLoginItems() }
                }
                if let message = services.errorText { Text(message).foregroundStyle(.secondary) }
            }
        case .calendars:
            TimelineView(.periodic(from:.now,by:15)) { _ in
                let today = opt.today
                let primary = opt.primary
                let indicatorTitle = opt.t("نشان برنامهٔ امروز","Today’s agenda indicator")
                let sample = AgendaIndicatorSummary([AgendaItem(kind:.event,date:today),AgendaItem(date:today)])
                SettingsGroup(opt.t("نوار منو","Menu bar")) {
                    settingsPicker(opt.t("قالب تاریخ","Date format"),selection:$opt.menuBarDateFormat) {
                        let sampleDate = CivilDay(2026, 11, 20)
                        ForEach(MenuBarDateFormat.available(for: primary),id:\.self) { format in
                            Text(verbatim:format.display(sampleDate,primary:primary,persian:opt.fa)).tag(format)
                        }
                    }
                    Toggle(opt.t("نمایش ساعت در نوار منو","Show time in menu bar"),isOn:$opt.menuBarShowTime)
                    Toggle(opt.t("نمایش AM/PM در نوار منو","Show AM/PM in menu bar"),isOn:$opt.menuBarShowAMPM)
                        .disabled(!opt.menuBarShowTime)
                    Toggle(opt.t("نمایش ساعت ۲۴ ساعته","Use 24-hour time"),isOn:$opt.menuBarUse24HourTime)
                        .disabled(!opt.menuBarShowTime || opt.menuBarShowAMPM)
                    LabeledContent(indicatorTitle) {
                        MenuBarIndicatorPicker(title:indicatorTitle,persian:opt.fa,sample:sample,
                                               selection:$opt.menuBarAgendaIndicator)
                            .fixedSize()
                    }
                    Text(opt.t("در حالت نقطه‌های آبی و کهربایی، آبی یعنی امروز رویداد دارید و کهربایی یعنی هنوز کاری برای امروز باقی مانده است. با تکمیل همهٔ کارهای امروز، نقطهٔ کهربایی پنهان می‌شود و با برداشتن تیک یکی از آن‌ها برمی‌گردد.",
                               "With Blue and amber dots, blue marks today’s events and amber marks unfinished tasks for today. The amber dot disappears when you complete the last task and returns when you uncheck one."))
                        .font(vaz(12))
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal:false,vertical:true)
                    LabeledContent(opt.t("پیش‌نمایش","Preview")) {
                        HStack(spacing:5 + MenuBarAgendaIndicator.additionalDateSpacing) {
                            Text(verbatim:opt.menuBarDisplay())
                                .font(vaz(14,bold:true)).monospacedDigit()
                            if let icon = opt.menuBarAgendaIndicator.image(for:sample,persian:opt.fa) {
                                Image(nsImage:icon).accessibilityHidden(true)
                            }
                        }
                        .environment(\.layoutDirection,.leftToRight)
                    }
                }
            }
            SettingsGroup(opt.t("نمایش تاریخ","Date display")) {
                settingsPicker(opt.t("تقویم اصلی","Primary calendar"),selection:$opt.persianPrimary) {
                    Text(opt.t("شمسی","Persian")).tag(true); Text(opt.t("میلادی","Gregorian")).tag(false)
                }
                Toggle(opt.t("نمایش تقویم دوم","Show secondary calendar"),isOn:$opt.secondary)
                settingsPicker(opt.t("منطقهٔ زمانی","Time zone"),selection:$opt.timeZoneID) {
                    Text(opt.t("منطقهٔ زمانی مک","Follow Mac")).tag(StandardTimeZone.systemID)
                    Divider()
                    ForEach(StandardTimeZone.all) { entry in
                        Text(entry.label(persian:opt.fa)).tag(entry.id)
                    }
                    if opt.timeZoneID != StandardTimeZone.systemID,
                       !StandardTimeZone.all.contains(where:{ $0.id == opt.timeZoneID }),
                       let custom = TimeZone(identifier:opt.timeZoneID) {
                        Divider()
                        Text("\(opt.timeZoneID) (\(StandardTimeZone.offsetLabel(for:custom)))").tag(opt.timeZoneID)
                    }
                }
                .help(opt.t("تعیین می‌کند «امروز»، نوار منو، شمارش معکوس و ساعت رویدادها بر اساس کدام منطقهٔ زمانی نمایش داده شوند.",
                            "Controls which time zone is used for Today, the menu bar date, countdown, event times, and reminders."))
                let countdownTitle = opt.t("رنگ شمارش معکوس","Countdown color")
                LabeledContent(countdownTitle) {
                    CountdownColorPicker(title:countdownTitle,persian:opt.fa,selection:$opt.countdownColor)
                }
                Toggle(opt.t("پس‌زمینهٔ تیره برای شمارش معکوس","Dark countdown background"),isOn:$opt.darkCountdownCard)
                Toggle(opt.t("پس‌زمینهٔ تیره برای تقویم ماهانه","Dark month grid"),isOn:$opt.darkMonthGrid)
            }
            SettingsGroup(opt.t("تکرار در ماه‌های کوتاه","Shorter months")) {
                settingsPicker(opt.t("روز ناموجود","Missing date"),selection:$skipMissing) {
                    Text(opt.t("آخرین روز","Use the last day")).tag(false)
                    Text(opt.t("رد کردن","Skip the occurrence")).tag(true)
                }.onChange(of:skipMissing) { _,v in agenda.defaultSkip = v; agenda.objectWillChange.send(); agenda.didSave?() }
                Text(opt.t("۳۱ شهریور در مهر به ۳۰ مهر منتقل می‌شود یا رد می‌شود.","A bill on the 31st can move to 30 Mehr or skip Mehr.")).foregroundStyle(.secondary)
            }
            SettingsGroup(opt.t("مناسبت‌ها","Observances")) {
                Toggle(opt.t("نمایش نام مناسبت‌ها","Show occasion names"),isOn:$opt.names)
                Toggle(opt.t("ملی و فرهنگی","National and cultural"),isOn:$opt.cultural)
                    .disabled(!opt.names).opacity(opt.names ? 1 : 0.55)
                Toggle(opt.t("دینی و مذهبی","Religious and lunar"),isOn:$opt.religious)
                    .disabled(!opt.names).opacity(opt.names ? 1 : 0.55)
                Toggle(opt.t("اصناف، مشاغل و استان‌ها","Professions and provincial"),isOn:$opt.professions)
                    .disabled(!opt.names).opacity(opt.names ? 1 : 0.55)
                Toggle(opt.t("جهانی و میلادی","International"),isOn:$opt.international)
                    .disabled(!opt.names).opacity(opt.names ? 1 : 0.55)
            }
            SettingsGroup(opt.t("تعطیلات میلادی","Gregorian holiday regions")) {
                Toggle(opt.t("منطقهٔ مک","Follow Mac region"),isOn:$opt.followRegion)
                Toggle(opt.t("ایالات متحده","United States"),isOn:$opt.us); Toggle(opt.t("کانادا","Canada"),isOn:$opt.ca)
            }
        case .widgets:
            WidgetPreferences(opt:opt,agenda:agenda)
        case .weather:
            WeatherPreferences(opt:opt)
        case .data:
            if !opt.checkpoint { AppleCalendarPreferences(opt:opt) }
            SettingsGroup(opt.t("نسخهٔ پشتیبان","Backup")) {
                LabeledContent(opt.t("داده‌ها و تنظیمات","Agenda and settings")) { Button(opt.t("پشتیبان‌گیری…","Back Up…"),action:backup) }
                LabeledContent(opt.t("بازیابی نسخهٔ پشتیبان","Restore from a backup")) { Button(opt.t("انتخاب فایل…","Choose File…"),action:restore) }
                Text(opt.t("فقط شامل موارد محلی («روی این مک») و تنظیمات دال‌کلندر است و موارد تقویم و یادآورهای مک را تغییر نمی‌دهد.",
                           "Includes only local (“On this Mac”) items and DalCalendar settings. macOS Calendar and Reminders are unaffected."))
                    .font(vaz(12)).foregroundStyle(.secondary)
            }
            SettingsGroup(opt.t("خروجی","Export")) {
                LabeledContent(opt.t("کارها","Tasks")) { Button("CSV…",action:exportTasks) }
                LabeledContent(opt.t("رویدادها","Events")) { Button("ICS…",action:exportEvents) }
                Text(opt.t("فقط موارد محلی («روی این مک») خروجی گرفته می‌شوند.",
                           "Exports local (“On this Mac”) items only."))
                    .font(vaz(12)).foregroundStyle(.secondary)
            }
        case .updates:
            SettingsGroup(opt.t("وضعیت به‌روزرسانی","Update status")) {
                HStack(spacing:12) {
                    settingsIcon(45)
                    VStack(alignment:.leading,spacing:1) {
                        Text("DalCalendar").font(vaz(17,bold:true))
                        Text(opt.t("نسخهٔ نصب‌شده","Installed version") + "  " + services.version)
                            .font(vaz(12)).foregroundStyle(.secondary)
                    }
                    Spacer()
                    if case .available = services.updateStatus, !opt.checkpoint {
                        Button(services.sparkleActive
                               ? opt.t("نصب نسخهٔ جدید","Install Update")
                               : opt.t("دریافت نسخهٔ جدید","Download Update")) {
                            services.presentAvailableUpdateIfNeeded()
                        }
                        .buttonStyle(.borderedProminent)
                    }
                    Button(opt.t("بررسی","Check")) { services.check(manual:true) }
                        .disabled(services.updateStatus == .checking || opt.checkpoint)
                }
                VStack(alignment:.leading,spacing:4) {
                    HStack(spacing:7) {
                        if let dotColor = updateStatusDotColor {
                            Circle()
                                .fill(dotColor)
                                .frame(width:8,height:8)
                                .accessibilityHidden(true)
                        }
                        Text(updateStatusText)
                        if services.updateStatus == .checking {
                            ProgressView().controlSize(.small).accessibilityHidden(true)
                        }
                    }
                    if let detail = services.updateErrorKind?.detail(persian:opt.fa), !detail.isEmpty, services.updateStatus == .failed {
                        Text(detail).font(vaz(11)).foregroundStyle(.secondary).lineLimit(2)
                    }
                    if let lastCheck = services.lastUpdateCheck {
                        let format = Date.FormatStyle(date:.abbreviated,time:.standard,
                            locale:Locale(identifier:opt.fa ? "fa_IR" : "en_US"))
                        Text(opt.t("آخرین بررسی","Last check") + "  " + lastCheck.formatted(format))
                    }
                }.font(vaz(12)).foregroundStyle(.secondary)
                Link(opt.t("نسخه‌ها در گیت‌هاب","GitHub Releases"),destination:SystemServices.releasesURL)
            }
            SettingsGroup(opt.t("به‌روزرسانی‌ها","Update checks")) {
                Toggle(opt.t("بررسی به‌روزرسانی‌ها","Check for updates"),isOn:Binding(
                    get:{services.updatesEnabled},
                    set:{services.setUpdatesEnabled($0)}))
                    .disabled(opt.checkpoint)
                if services.sparkleActive {
                    Toggle(opt.t("دریافت خودکار به‌روزرسانی‌ها","Download updates automatically"),isOn:Binding(
                        get:{services.updatesEnabled && services.automaticDownloadsEnabled},
                        set:{services.setAutomaticDownloadsEnabled($0)}))
                        .disabled(!services.updatesEnabled || opt.checkpoint)
                        .opacity(services.updatesEnabled ? 1 : 0.55)
                }
                Text(services.sparkleActive
                     ? opt.t("هنگام اجرا و روزی یک بار نسخه‌های جدید بررسی می‌شوند و در صورت وجود، فقط فایل‌های تغییریافته دریافت و نصب می‌شوند.",
                             "Check for new releases at launch and once a day. Only changed app files are downloaded and installed in place.")
                     : opt.t("هنگام اجرا و روزی یک بار نسخه‌های گیت‌هاب بررسی می‌شوند. برای توقف بررسی‌ها این گزینه را خاموش کنید.",
                             "Check GitHub for new releases at launch and once a day. Turn this off to stop update checks."))
                    .font(vaz(12)).foregroundStyle(.secondary)
            }
        case .about:
            SettingsGroup {
                HStack(spacing:14) {
                    settingsIcon(64)
                    VStack(alignment:.leading,spacing:3) {
                        Text("DalCalendar").font(vaz(24,bold:true))
                        Text(services.version).foregroundStyle(.secondary)
                        Link(destination:SystemServices.repositoryURL) {
                            HStack(spacing:5) {
                                Image(systemName:"arrow.up.right.square")
                                    .font(.system(size:11,weight:.medium))
                                Text("github.com/mrkheradmand/DalCalendar")
                                    .font(vaz(12.5))
                                    .underline()
                            }
                        }
                        .padding(.top,2)
                    }
                    Spacer(minLength:0)
                }
                .environment(\.layoutDirection,.leftToRight)
                .padding(.vertical,8)
            }
            SettingsGroup(opt.t("سازنده","Credits")) {
                LabeledContent(opt.t("توسعه‌دهنده","Developer"),value:"J Kheradmand")
                Text("© 2026 J Kheradmand")
                    .foregroundStyle(.secondary)
                    .frame(maxWidth:.infinity,alignment:.leading)
                    .environment(\.layoutDirection,.leftToRight)
            }
            SettingsGroup(opt.t("پیشنهادات و بازخورد","Suggestions & Feedback")) {
                Text(opt.t("اگر پیشنهادی دارید، می‌توانید به آدرس زیر ایمیل بزنید:",
                           "If you have any suggestions, feel free to write to me by email:"))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal:false,vertical:true)
                LabeledContent(opt.t("ایمیل","Email")) {
                    Link(destination:SystemServices.feedbackMailtoURL) {
                        HStack(spacing:5) {
                            Image(systemName:"envelope")
                                .font(.system(size:12))
                            Text(SystemServices.feedbackEmail)
                                .underline()
                        }
                    }
                    .environment(\.layoutDirection,.leftToRight)
                }
            }
        }
        }
        .labeledContentStyle(SettingsLabelStyle())
        .toggleStyle(SettingsSwitchStyle())
    }
    private var updateStatusDotColor: Color? {
        guard !opt.checkpoint else { return nil }
        switch services.updateStatus {
        case .available: return .red
        case .current: return .green
        case .idle, .checking, .noRelease, .failed: return nil
        }
    }

    private var updateStatusText: String {
        if opt.checkpoint { return opt.t("بررسی به‌روزرسانی در پیش‌نمایش غیرفعال است.","Update checks are disabled in preview.") }
        switch services.updateStatus {
        case .idle:
            return services.updatesEnabled
                ? opt.t("آمادهٔ بررسی نسخه‌های گیت‌هاب.","Ready to check GitHub Releases.")
                : opt.t("بررسی خودکار به‌روزرسانی خاموش است.","Automatic update checks are off.")
        case .checking: return opt.t("در حال بررسی به‌روزرسانی…","Checking for updates…")
        case .available(let version):
            return services.sparkleActive
                ? opt.t("نسخهٔ \(version) آمادهٔ نصب است.","Version \(version) is ready to install.")
                : opt.t("نسخهٔ \(version) موجود است. آن را از گیت‌هاب دریافت کنید.",
                        "Version \(version) is available. Download it from GitHub Releases.")
        case .current: return opt.t("آخرین نسخه نصب است.","You’re up to date.")
        case .noRelease: return opt.t("نسخهٔ عمومی در گیت‌هاب یافت نشد.","No public release was found on GitHub.")
        case .failed: return opt.t("بررسی گیت‌هاب ممکن نبود. دوباره تلاش کنید.","Couldn’t check GitHub. Try again.")
        }
    }

    func settingsIcon(_ size: CGFloat) -> some View {
        let icon = Bundle.main.url(forResource:"DalCalendar",withExtension:"icns").flatMap(NSImage.init(contentsOf:))
        return Image(nsImage:icon ?? NSImage(named:NSImage.applicationIconName) ?? NSImage())
            .resizable().scaledToFit().frame(width:size,height:size).accessibilityHidden(true)
    }
    func save(_ content: String,_ name: String) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = name
        if panel.runModal() == .OK, let url = panel.url {
            do { try Data(content.utf8).write(to:url,options:.atomic) } catch { NSApp.presentError(error) }
        }
    }
    func backup() {
        do {
            let encoder = JSONEncoder()
            encoder.outputFormatting = [.prettyPrinted,.sortedKeys]
            let data = try encoder.encode(LocalBackup(items:agenda.items,options:opt))
            save(String(decoding:data,as:UTF8.self),"DalCalendar-backup.json")
        } catch { NSApp.presentError(error) }
    }
    func restore() {
        let picker = NSOpenPanel()
        picker.allowedContentTypes = [.json]
        guard picker.runModal() == .OK, let url = picker.url else { return }
        do {
            let backup = try JSONDecoder().decode(LocalBackup.self,from:Data(contentsOf:url))
            try backup.validate()
            let alert = NSAlert()
            alert.messageText = opt.t("بازیابی نسخهٔ پشتیبان؟","Restore this backup?")
            alert.informativeText = opt.t("برنامه و تنظیمات محلی با نسخهٔ پشتیبان جایگزین می‌شوند.","This replaces your local agenda and settings with the backup.")
            alert.addButton(withTitle:opt.t("انصراف","Cancel"))
            alert.addButton(withTitle:opt.t("بازیابی","Restore"))
            guard alert.runModal() == .alertSecondButtonReturn else { return }
            if agenda.commit(backup.items) { backup.apply(to:opt); if let value = backup.skipMissing { skipMissing = value; agenda.defaultSkip = value }; agenda.didSave?() }
            else if let message = agenda.problem {
                let failed = NSAlert(); failed.messageText = message; failed.runModal()
            }
        } catch { NSApp.presentError(error) }
    }
    func exportTasks() {
        let header = ["Title","Due date","Completed","Repeat","Repeat ends","Missing day","Completed occurrences"]
        let tasks = agenda.items.filter { $0.kind == .task }
        let fields = tasks.map { task in
            let rule = task.rule
            return [task.title,task.date.iso,task.done ? "true" : "false",
                    rule?.unit.rawValue ?? "",rule?.through?.iso ?? "",rule?.missing.rawValue ?? "",
                    rule?.completed.sorted().map(\.iso).joined(separator:" ") ?? ""]
        }
        let csv = ([header] + fields).map { row in
            row.map { "\"" + $0.replacingOccurrences(of:"\"",with:"\"\"") + "\"" }.joined(separator:",")
        }
        save("\u{feff}" + csv.joined(separator:"\r\n") + "\r\n","Tasks.csv")
    }
    func exportEvents() {
        save(CalendarExport.events(agenda.items),"Events.ics")
    }
}

enum CalendarExport {
    static func events(_ items: [AgendaItem]) -> String {
        let format = DateFormatter()
        format.locale = Locale(identifier:"en_US_POSIX"); format.timeZone = CivilDay.utc
        format.dateFormat = "yyyyMMdd'T'HHmmss'Z'"
        let stamp = format.string(from:Date())
        var lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//DalCalendar//EN","CALSCALE:GREGORIAN"]
        for item in items where item.kind == .event {
            let title = item.title.replacingOccurrences(of:"\\",with:"\\\\")
                .replacingOccurrences(of:"\r\n",with:"\n").replacingOccurrences(of:"\r",with:"\n")
                .replacingOccurrences(of:"\n",with:"\\n").replacingOccurrences(of:",",with:"\\,")
                .replacingOccurrences(of:";",with:"\\;")
            lines += ["BEGIN:VEVENT","UID:\(item.id)@local.persiancalendar","DTSTAMP:"+stamp]
            if let date = item.start { lines.append("DTSTART:"+format.string(from:date)) }
            else { lines.append("DTSTART;VALUE=DATE:"+item.date.iso.replacingOccurrences(of:"-",with:"")) }
            if let rule = item.rule {
                var parts = ["FREQ=" + rule.unit.rawValue.uppercased()]
                let skip = rule.missing == .skip || (rule.missing == .settings && UserDefaults.standard.bool(forKey:"skipMissing"))
                if rule.unit.usesDayOfMonth && rule.persian {
                    parts.append("RSCALE=PERSIAN")
                    parts.append("SKIP=" + (skip ? "OMIT" : "BACKWARD"))
                }
                if let last = rule.through {
                    if item.start == nil {
                        parts.append("UNTIL=" + last.iso.replacingOccurrences(of:"-",with:""))
                    } else {
                        let zone = TimeZone(identifier:rule.zoneID) ?? CivilDay.utc
                        let next = last.adding(1)
                        let calendar = CivilDay.calendar(.gregorian,zone)
                        if let midnight = calendar.date(from:DateComponents(year:next.year,month:next.month,day:next.day)) {
                            parts.append("UNTIL=" + format.string(from:midnight.addingTimeInterval(-1)))
                        }
                    }
                }
                lines.append("RRULE:"+parts.joined(separator:";"))
                var copy = item
                copy.rule?.excluded = []
                for day in rule.excluded.sorted() {
                    if let instant = copy.occurrence(on:day,defaultSkip:skip)?.start { lines.append("EXDATE:"+format.string(from:instant)) }
                    else if item.start == nil { lines.append("EXDATE;VALUE=DATE:"+day.iso.replacingOccurrences(of:"-",with:"")) }
                }
            }
            lines += ["SUMMARY:"+title,"END:VEVENT"]
        }
        lines.append("END:VCALENDAR")
        return lines.map { line in
            var result = "", bytes = 0
            for scalar in line.unicodeScalars {
                let n = scalar.utf8.count
                if bytes+n > 75 { result += "\r\n "; bytes = 1 }
                result.unicodeScalars.append(scalar); bytes += n
            }
            return result
        }.joined(separator:"\r\n") + "\r\n"
    }
}

struct UpdateAvailablePrompt: View {
    @ObservedObject var opt: Options
    @ObservedObject private var services = SystemServices.shared
    let availableVersion: String
    let installedVersion: String
    @State private var dontShowAgain: Bool
    let onSize: (CGSize, Bool) -> Void
    let onToggleSkip: (Bool) -> Void
    let onOpenReleaseNotes: () -> Void
    let onDownload: () -> Void
    let onLater: (Bool) -> Void

    init(
        opt: Options,
        availableVersion: String,
        installedVersion: String,
        initiallySkipped: Bool,
        onSize: @escaping (CGSize, Bool) -> Void,
        onToggleSkip: @escaping (Bool) -> Void,
        onOpenReleaseNotes: @escaping () -> Void,
        onDownload: @escaping () -> Void,
        onLater: @escaping (Bool) -> Void
    ) {
        self.opt = opt
        self.availableVersion = availableVersion
        self.installedVersion = installedVersion
        _dontShowAgain = State(initialValue:initiallySkipped)
        self.onSize = onSize
        self.onToggleSkip = onToggleSkip
        self.onOpenReleaseNotes = onOpenReleaseNotes
        self.onDownload = onDownload
        self.onLater = onLater
    }

    private var activeActivity: UpdateActivity {
        services.updateActivity ?? .available(
            version:availableVersion,
            infoOnly:!services.sparkleActive,
            alreadyDownloaded:false
        )
    }

    var body: some View {
        FittedWindow(width:400,bodyLimit:360,spacing:14,inset:20,onSize:onSize) {
            headerContent
        } fields: {
            bodyContent
                .frame(maxWidth:.infinity,alignment:.leading)
        } footer: {
            footerContent
        }
        .background(Color(nsColor:.windowBackgroundColor))
        .font(vaz(13))
        .environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
    }

    @ViewBuilder private var headerContent: some View {
        switch activeActivity {
        case .available(let version, let infoOnly, let alreadyDownloaded):
            HStack(spacing:12) {
                appIcon
                    .overlay(alignment:.topTrailing) {
                        Circle()
                            .fill(Color.red)
                            .frame(width:10,height:10)
                            .overlay(Circle().stroke(Color(nsColor:.windowBackgroundColor),lineWidth:1.8))
                            .offset(x:2,y:-2)
                    }
                VStack(alignment:.leading,spacing:2) {
                    Text(opt.t("نسخهٔ جدید موجود است","Update Available"))
                        .font(vaz(17,bold:true))
                    Text(alreadyDownloaded
                         ? opt.t("نسخهٔ \(version) دریافت شده و آمادهٔ نصب است","Version \(version) is downloaded and ready to install")
                         : (infoOnly
                            ? opt.t("نسخهٔ \(version) آمادهٔ دریافت است","Version \(version) is ready to download")
                            : opt.t("نسخهٔ \(version) آمادهٔ نصب است","Version \(version) is ready to install")))
                        .font(vaz(12)).foregroundStyle(.secondary)
                }
                Spacer(minLength:0)
            }
        case .downloading(let version, _, _):
            HStack(spacing:12) {
                appIcon
                VStack(alignment:.leading,spacing:2) {
                    Text(opt.t("در حال دریافت به‌روزرسانی","Downloading Update"))
                        .font(vaz(17,bold:true))
                    Text(opt.t("نسخهٔ \(version)","Version \(version)"))
                        .font(vaz(12)).foregroundStyle(.secondary)
                }
                Spacer(minLength:0)
            }
        case .extracting(let version, _):
            HStack(spacing:12) {
                appIcon
                VStack(alignment:.leading,spacing:2) {
                    Text(opt.t("در حال اعمال به‌روزرسانی","Applying Update"))
                        .font(vaz(17,bold:true))
                    Text(opt.t("نسخهٔ \(version)","Version \(version)"))
                        .font(vaz(12)).foregroundStyle(.secondary)
                }
                Spacer(minLength:0)
            }
        case .readyToInstall(let version):
            HStack(spacing:12) {
                appIcon
                VStack(alignment:.leading,spacing:2) {
                    Text(opt.t("آمادهٔ نصب و راه‌اندازی مجدد","Ready to Install & Relaunch"))
                        .font(vaz(17,bold:true))
                    Text(opt.t("نسخهٔ \(version)","Version \(version)"))
                        .font(vaz(12)).foregroundStyle(.secondary)
                }
                Spacer(minLength:0)
            }
        case .installing(let version):
            HStack(spacing:12) {
                appIcon
                VStack(alignment:.leading,spacing:2) {
                    Text(opt.t("در حال نصب به‌روزرسانی…","Installing Update…"))
                        .font(vaz(17,bold:true))
                    Text(opt.t("نسخهٔ \(version)","Version \(version)"))
                        .font(vaz(12)).foregroundStyle(.secondary)
                }
                Spacer(minLength:0)
            }
        }
    }

    @ViewBuilder private var bodyContent: some View {
        switch activeActivity {
        case .available(let version, _, let alreadyDownloaded):
            VStack(alignment:.leading,spacing:12) {
                VStack(alignment:.leading,spacing:8) {
                    Text(opt.t(
                        "نسخهٔ \(version) از DalCalendar منتشر شده است. نسخهٔ نصب‌شدهٔ شما \(installedVersion) است.",
                        "DalCalendar \(version) is now available. You currently have \(installedVersion) installed."
                    ))
                    .font(vaz(13))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal:false,vertical:true)
                    .frame(maxWidth:.infinity,alignment:.leading)

                    Button(action:onOpenReleaseNotes) {
                        HStack(spacing:5) {
                            Image(systemName:"doc.text")
                                .font(.system(size:11.5,weight:.semibold))
                            Text(opt.t("مشاهدهٔ یادداشت‌های انتشار","View Release Notes"))
                                .font(vaz(12.5,bold:true))
                            Image(systemName:"arrow.up.forward.square")
                                .font(.system(size:11,weight:.semibold))
                        }
                        .foregroundStyle(Color.accentColor)
                    }
                    .buttonStyle(.plain)
                    .onHover { hovering in
                        if hovering { NSCursor.pointingHand.push() } else { NSCursor.pop() }
                    }
                }

                if !alreadyDownloaded {
                    Divider().opacity(0.5)

                    Toggle(opt.t("تا نسخهٔ بعدی این پنجره را نشان نده","Don’t show again until the next update"),isOn:$dontShowAgain)
                        .toggleStyle(.checkbox)
                        .font(vaz(12))
                        .onChange(of:dontShowAgain) { _, skipped in onToggleSkip(skipped) }
                }
            }
        case .downloading(_, let received, let expected):
            VStack(alignment:.leading,spacing:8) {
                if expected > 0 {
                    ProgressView(value:min(Double(received) / Double(expected),1.0))
                        .progressViewStyle(.linear)
                    let got = UpdateReleaseNotesParser.formatBytes(received,persian:opt.fa)
                    let total = UpdateReleaseNotesParser.formatBytes(expected,persian:opt.fa)
                    Text(opt.t("\(got) از \(total)","\(got) of \(total)"))
                        .font(vaz(12)).foregroundStyle(.secondary).monospacedDigit()
                } else {
                    ProgressView().progressViewStyle(.linear)
                    Text(opt.t("در حال اتصال به سرور…","Connecting…"))
                        .font(vaz(12)).foregroundStyle(.secondary)
                }
            }
        case .extracting(_, let progress):
            VStack(alignment:.leading,spacing:8) {
                if progress > 0 {
                    ProgressView(value:min(max(progress,0),1)).progressViewStyle(.linear)
                } else {
                    ProgressView().progressViewStyle(.linear)
                }
                Text(opt.t("در حال اعمال فایل‌های تغییریافته و بررسی امضا…","Patching changed app files and verifying signature…"))
                    .font(vaz(12)).foregroundStyle(.secondary)
            }
        case .readyToInstall(let version):
            Text(opt.t(
                "نسخهٔ \(version) آمادهٔ نصب است. برای تکمیل به‌روزرسانی، DalCalendar بسته و دوباره باز می‌شود.",
                "Version \(version) is ready to install. DalCalendar will quit and reopen to finish updating."
            ))
            .font(vaz(13))
            .foregroundStyle(.secondary)
            .fixedSize(horizontal:false,vertical:true)
        case .installing:
            HStack(spacing:10) {
                ProgressView().controlSize(.small)
                Text(opt.t("DalCalendar تا لحظاتی دیگر دوباره باز می‌شود.","DalCalendar will relaunch shortly."))
                    .font(vaz(13)).foregroundStyle(.secondary)
            }
        }
    }

    @ViewBuilder private var footerContent: some View {
        switch activeActivity {
        case .available(_, let infoOnly, let alreadyDownloaded):
            HStack(spacing:8) {
                Spacer()
                Button(opt.t("بعداً","Later")) { onLater(dontShowAgain) }
                    .keyboardShortcut(.cancelAction)
                Button(alreadyDownloaded
                       ? opt.t("نصب و راه‌اندازی مجدد","Install & Relaunch")
                       : (infoOnly
                          ? opt.t("دریافت نسخهٔ جدید","Download Update")
                          : opt.t("نصب به‌روزرسانی","Install Update")),
                       action:onDownload)
                    .buttonStyle(.borderedProminent)
                    .keyboardShortcut(.defaultAction)
            }
        case .downloading:
            HStack(spacing:8) {
                Spacer()
                Button(opt.t("لغو","Cancel")) { services.cancelUpdateDownload() }
                    .keyboardShortcut(.cancelAction)
            }
        case .extracting, .installing:
            HStack(spacing:8) {
                Spacer()
                Text(opt.t("لطفاً صبر کنید…","Please wait…"))
                    .font(vaz(12)).foregroundStyle(.secondary)
            }
        case .readyToInstall:
            HStack(spacing:8) {
                Spacer()
                Button(opt.t("بعداً","Later")) { onLater(false) }
                    .keyboardShortcut(.cancelAction)
                Button(opt.t("نصب و راه‌اندازی مجدد","Install & Relaunch"),action:onDownload)
                    .buttonStyle(.borderedProminent)
                    .keyboardShortcut(.defaultAction)
            }
        }
    }

    private var appIcon: some View {
        let icon = Bundle.main.url(forResource:"DalCalendar",withExtension:"icns").flatMap(NSImage.init(contentsOf:))
        return Image(nsImage:icon ?? NSImage(named:NSImage.applicationIconName) ?? NSImage())
            .resizable().scaledToFit().frame(width:48,height:48).accessibilityHidden(true)
    }
}

struct ReleaseNotesWindow: View {
    @ObservedObject var opt: Options
    let version: String
    let notes: String
    let releaseURL: URL
    let onSize: (CGSize, Bool) -> Void
    let onClose: () -> Void

    private enum NoteLine: Identifiable {
        case title(Int, String)
        case heading(Int, String)
        case bullet(Int, String)
        case paragraph(Int, String)

        var id: Int {
            switch self {
            case .title(let i,_), .heading(let i,_), .bullet(let i,_), .paragraph(let i,_): return i
            }
        }
    }

    private var parsedLines: [NoteLine] {
        var result: [NoteLine] = []
        for (index, raw) in notes.components(separatedBy:.newlines).enumerated() {
            let trimmed = raw.trimmingCharacters(in:.whitespaces)
            guard !trimmed.isEmpty, trimmed != "---" else { continue }
            if trimmed.hasPrefix("### ") {
                result.append(.heading(index,String(trimmed.dropFirst(4))))
            } else if trimmed.hasPrefix("## ") {
                result.append(.title(index,String(trimmed.dropFirst(3))))
            } else if trimmed.hasPrefix("# ") {
                result.append(.title(index,String(trimmed.dropFirst(2))))
            } else if trimmed.hasPrefix("- ") || trimmed.hasPrefix("* ") {
                result.append(.bullet(index,String(trimmed.dropFirst(2))))
            } else {
                result.append(.paragraph(index,trimmed))
            }
        }
        return result
    }

    private func formatted(_ text: String) -> Text {
        if let attr = try? AttributedString(markdown:text,options:.init(interpretedSyntax:.inlineOnlyPreservingWhitespace)) {
            return Text(attr)
        }
        return Text(text)
    }

    var body: some View {
        FittedWindow(width:460,bodyLimit:420,spacing:14,inset:20,onSize:onSize) {
            HStack {
                Text(opt.t("یادداشت‌های انتشار · نسخهٔ \(version)","Release Notes · v\(version)"))
                    .font(vaz(16,bold:true))
                Spacer()
            }
        } fields: {
            VStack(alignment:.leading,spacing:10) {
                if parsedLines.isEmpty {
                    Text(opt.t("یادداشت انتشار برای این نسخه ثبت نشده است.",
                               "No release notes were provided for this release."))
                        .font(vaz(13)).foregroundStyle(.secondary)
                } else {
                    ForEach(parsedLines) { line in
                        switch line {
                        case .title(_, let text):
                            formatted(text)
                                .font(vaz(14.5,bold:true))
                                .padding(.top,2)
                        case .heading(_, let text):
                            formatted(text)
                                .font(vaz(13,bold:true))
                                .padding(.top,4)
                        case .bullet(_, let text):
                            HStack(alignment:.firstTextBaseline,spacing:6) {
                                Text("•").font(vaz(13,bold:true)).foregroundStyle(.secondary)
                                formatted(text)
                                    .font(vaz(12.5))
                                    .foregroundStyle(.secondary)
                                    .fixedSize(horizontal:false,vertical:true)
                            }
                        case .paragraph(_, let text):
                            formatted(text)
                                .font(vaz(12.5))
                                .foregroundStyle(.secondary)
                                .fixedSize(horizontal:false,vertical:true)
                        }
                    }
                }
            }
            .padding(14)
            .frame(maxWidth:.infinity,alignment:.leading)
            .background(.primary.opacity(0.045),in:RoundedRectangle(cornerRadius:12))
            .overlay { RoundedRectangle(cornerRadius:12).strokeBorder(.primary.opacity(0.06)) }
            .environment(\.layoutDirection,.leftToRight)
        } footer: {
            HStack {
                Button {
                    NSWorkspace.shared.open(releaseURL)
                } label: {
                    HStack(spacing:5) {
                        Text(opt.t("مشاهده در گیت‌هاب","Open on GitHub"))
                            .font(vaz(12.5,bold:true))
                        Image(systemName:"arrow.up.right.square")
                            .font(.system(size:11.5,weight:.semibold))
                    }
                    .foregroundStyle(Color.accentColor)
                }
                .buttonStyle(.plain)
                .onHover { hovering in
                    if hovering { NSCursor.pointingHand.push() } else { NSCursor.pop() }
                }
                Spacer()
                Button(opt.t("بستن","Close"),action:onClose)
                    .keyboardShortcut(.cancelAction)
            }
        }
        .background(Color(nsColor:.windowBackgroundColor))
        .font(vaz(13))
        .environment(\.layoutDirection,opt.fa ? .rightToLeft : .leftToRight)
    }
}
