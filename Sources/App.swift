import SwiftUI
import AppKit
import Combine
import CoreText

@main
@MainActor final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate {
    let checkpoint = CommandLine.arguments.contains("--checkpoint")
    private var status: NSStatusItem!
    private let popover = MenuPopup()
    private var settingsWindow: NSWindow?
    private var updateWindow: NSWindow?
    private var releaseNotesWindow: NSWindow?
    private var releaseNotesVersion: String?
    private var converter: NSWindow?
    private var editor: NSWindow?
    private let reminders = AgendaReminders.shared
    private var reminderDay: CivilDay?
    private var reminderZone: String?
    private var clock: Timer?
    private var lastIndicator: (style: MenuBarAgendaIndicator, summary: AgendaIndicatorSummary, persian: Bool)?
    private var statusPreferences: AnyCancellable?
    private var popupPreference: AnyCancellable?
    private var widgetSyncCancellables = Set<AnyCancellable>()
    private var widgetMutationObserver: NSObjectProtocol?
    private var widgetSyncWorkItem: DispatchWorkItem?
    private var nextSelection: CivilDay?
    private lazy var options = Options(checkpoint:checkpoint)
    private lazy var agenda: Agenda = {
        guard !checkpoint else { return Agenda(file:nil) }
        let base = FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0]
        return Agenda(file:base.appendingPathComponent("local.jey.DalCalendar/agenda.json"),
                      migratingFrom:base.appendingPathComponent("local.jey.PersianCalendar/agenda.json"))
    }()
    static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.setActivationPolicy(.accessory)
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        for name in ["Vazirmatn-Regular","Vazirmatn-Bold"] {
            if let url = Bundle.main.url(forResource:name,withExtension:"ttf",subdirectory:"Fonts") {
                CTFontManagerRegisterFontsForURL(url as CFURL,.process,nil)
            }
        }
        options.applyAppearance()
        installMainMenu()
        if !checkpoint {
            reminders.install { [weak self] day in
                guard let self else { return }
                self.nextSelection = day
                if self.popover.isVisible { self.popover.dismiss() }
                self.toggle()
            }
            SystemServices.shared.onUpdateAvailable = { [weak self] version in
                self?.showUpdateAvailable(version)
            }
            SystemServices.shared.onDismissUpdateWindow = { [weak self] in
                self?.closeUpdateWindow(notifyService:false)
            }
            SystemServices.shared.onFocusUpdateWindow = { [weak self] in
                if let window = self?.updateWindow, window.isVisible {
                    self?.show(window)
                }
            }
            SystemServices.shared.start(); AppleCalendarSync.shared.start(agenda); WeatherService.shared.start(options:options)
        }
        status = NSStatusBar.system.statusItem(withLength:NSStatusItem.variableLength)
        status.button?.target = self
        status.button?.action = #selector(statusClicked(_:))
        status.button?.sendAction(on:[.leftMouseUp,.rightMouseUp])
        agenda.didSave = { [weak self] in
            guard let self else { return }
            self.refreshStatus()
            self.reminders.refresh(self.agenda,options:self.options)
            self.scheduleWidgetSync()
        }
        refreshStatus()
        if !checkpoint {
            options.objectWillChange
                .sink { [weak self] _ in
                    DispatchQueue.main.async { self?.scheduleWidgetSync() }
                }
                .store(in: &widgetSyncCancellables)
            WeatherService.shared.$snapshot
                .dropFirst()
                .sink { [weak self] _ in
                    DispatchQueue.main.async { self?.scheduleWidgetSync() }
                }
                .store(in: &widgetSyncCancellables)
            widgetMutationObserver = DistributedNotificationCenter.default().addObserver(
                forName: WidgetConstants.mutationNotification,
                object: nil,
                queue: .main
            ) { [weak self] _ in
                Task { @MainActor [weak self] in
                    self?.processWidgetPendingActions()
                }
            }
            processWidgetPendingActions()
            WidgetSnapshotSync.reconcileExtensionAfterLaunch(
                options: options,
                agenda: agenda,
                weatherSnapshot: WeatherService.shared.snapshot
            )
        }
        statusPreferences = options.$menuBarDateFormat.combineLatest(options.$persianPrimary,options.$timeZoneID,options.$menuBarAgendaIndicator)
            .combineLatest(options.$language,options.$menuBarShowTime,options.$menuBarShowAMPM)
            .dropFirst()
            .sink { [weak self] _ in
                // Published properties emit before assignment.
                DispatchQueue.main.async {
                    self?.refreshStatus()
                    self?.refreshWindowTitles()
                }
            }
        popover.keepOpen = options.keepPopupOpen
        popupPreference = options.$keepPopupOpen.dropFirst().sink { [weak self] keep in
            DispatchQueue.main.async { self?.popover.keepOpen = keep }
        }
        clock = Timer.scheduledTimer(withTimeInterval:15,repeats:true) { [weak self] _ in
            MainActor.assumeIsolated {
                self?.processWidgetPendingActions()
                self?.refreshStatus()
            }
        }
        if checkpoint || CommandLine.arguments.contains("--open") { DispatchQueue.main.async { self.toggle() } }
    }

    func application(_ application: NSApplication, open urls: [URL]) {
        for url in urls {
            guard let link = WidgetDeepLink.parse(url) else { continue }
            handleWidgetDeepLink(link)
        }
    }

    private func handleWidgetDeepLink(_ link: WidgetDeepLink) {
        switch link {
        case .today:
            nextSelection = options.today
            if popover.isVisible { popover.dismiss() }
            toggle()
        case .day(let day):
            nextSelection = day
            if popover.isVisible { popover.dismiss() }
            toggle()
        case .newItem(let kind, let day):
            var draft = AgendaItem(date: day ?? options.today)
            draft.kind = kind == .event ? .event : .task
            openEditor(draft)
        case .convert(let day):
            openConverter(day ?? options.today)
        }
    }

    private func processWidgetPendingActions() {
        guard !checkpoint else { return }
        if WidgetSnapshotSync.applyPendingActions(to: agenda, options: options) > 0 {
            scheduleWidgetSync(immediate: true)
        }
    }

    private func scheduleWidgetSync(immediate: Bool = false) {
        guard !checkpoint else { return }
        widgetSyncWorkItem?.cancel()
        let work = DispatchWorkItem { [weak self] in
            MainActor.assumeIsolated {
                guard let self else { return }
                WidgetSnapshotSync.publish(
                    options: self.options,
                    agenda: self.agenda,
                    weatherSnapshot: WeatherService.shared.snapshot
                )
            }
        }
        widgetSyncWorkItem = work
        if immediate {
            work.perform()
        } else {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.15, execute: work)
        }
    }
    func refreshStatus() {
        if reminderDay != options.today || reminderZone != options.zone.identifier {
            reminderDay = options.today; reminderZone = options.zone.identifier; reminders.refresh(agenda,options:options); scheduleWidgetSync()
        }
        guard let button = status.button else { return }
        let value = options.menuBarDisplay()
        if button.attributedTitle.string != value {
            button.attributedTitle = NSAttributedString(string:value,attributes:[.font:NSFont(name:"Vazirmatn-Bold",size:15) ?? NSFont.menuBarFont(ofSize:15)])
        }
        let style = options.menuBarAgendaIndicator
        let summary = AgendaIndicatorSummary(style == .off ? [] : agenda.instances(options.today,options.zone))
        let persian = options.fa
        if lastIndicator?.style != style || lastIndicator?.summary != summary || lastIndicator?.persian != persian {
            button.imagePosition = .imageRight
            button.image = style.statusImage(for:summary,persian:persian)
            lastIndicator = (style,summary,persian)
        }
        let tasks = style.taskCount(for:summary)
        let count = options.t("\(digits(summary.events)) رویداد، \(digits(tasks)) کار",
                              "\(summary.events) events, \(tasks) tasks")
        let detail = summary.events + tasks > 0 ? ", " + count : ""
        button.setAccessibilityLabel("DalCalendar " + value + detail)
    }
    @objc private func statusClicked(_ button: NSStatusBarButton) {
        let event = NSApp.currentEvent
        let controlClick = event?.type == .leftMouseUp && event?.modifierFlags.contains(.control) == true
        guard event?.type == .rightMouseUp || controlClick else {
            toggle()
            return
        }

        popover.dismiss()
        let menu = NSMenu()
        menu.autoenablesItems = false
        func add(_ title: String, _ action: Selector, enabled: Bool = true, key: String = "", image: NSImage? = nil) {
            let item = menu.addItem(withTitle:title,action:action,keyEquivalent:key)
            item.target = self
            item.isEnabled = enabled
            item.image = image
        }
        add(options.t("کار یا رویداد جدید","New Task or Event"),#selector(newAgendaItem))
        add(options.t("تبدیل تاریخ","Convert Date"),#selector(convertToday))
        menu.addItem(.separator())
        add(options.t("تنظیمات","Settings"),#selector(showSettings),key:",")
        let updates = SystemServices.shared
        let updateAvailable: Bool
        if case .available = updates.updateStatus {
            updateAvailable = true
        } else {
            updateAvailable = false
        }
        let updateTitle = updateAvailable
            ? options.t("نسخهٔ جدید موجود است","Update Available")
            : options.t("بررسی به‌روزرسانی","Check for Updates")
        let updateDot: NSImage? = updateAvailable ? Self.menuAmberDot() : nil
        add(updateTitle,#selector(checkUpdates),enabled:!checkpoint,image:updateDot)
        add(options.t("درباره","About"),#selector(showAbout))
        menu.addItem(.separator())
        add(options.t("خروج","Quit"),#selector(quit),key:"q")

        let bottom = button.isFlipped ? button.bounds.maxY : button.bounds.minY
        menu.popUp(positioning:nil,at:NSPoint(x:button.bounds.minX,y:bottom),in:button)
    }

    @objc private func newAgendaItem() { openEditor(AgendaItem(date:options.today)) }

    private func installMainMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle:"Close Window",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        appMenu.addItem(withTitle:"Quit DalCalendar",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        appItem.submenu = appMenu
        main.addItem(appItem)

        let editItem = NSMenuItem()
        let editMenu = NSMenu(title:"Edit")
        editMenu.addItem(withTitle:"Undo",action:Selector(("undo:")),keyEquivalent:"z")
        let redo = editMenu.addItem(withTitle:"Redo",action:Selector(("redo:")),keyEquivalent:"z")
        redo.keyEquivalentModifierMask = [.command,.shift]
        editMenu.addItem(.separator())
        editMenu.addItem(withTitle:"Cut",action:#selector(NSText.cut(_:)),keyEquivalent:"x")
        editMenu.addItem(withTitle:"Copy",action:#selector(NSText.copy(_:)),keyEquivalent:"c")
        editMenu.addItem(withTitle:"Paste",action:#selector(NSText.paste(_:)),keyEquivalent:"v")
        editMenu.addItem(withTitle:"Select All",action:#selector(NSText.selectAll(_:)),keyEquivalent:"a")
        editItem.submenu = editMenu
        main.addItem(editItem)

        NSApp.mainMenu = main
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
    @objc private func convertToday() { openConverter(options.today) }
    @objc private func showAbout() { openSettings(.about) }
    @objc private func showSettings() { openSettings(.general) }
    @objc private func checkUpdates() {
        openSettings(.updates)
        SystemServices.shared.check(manual:true)
    }
    @objc private func quit() { NSApp.terminate(nil) }

    @objc func toggle() {
        if popover.isVisible { popover.dismiss(); return }
        guard let button = status.button else { return }
        popover.present(at:button,keepOpen:options.keepPopupOpen) { limit in
            CalendarPanel(options,agenda,limit:limit,initialDay:nextSelection,about:{ self.openSettings(.about) },updates:{
                if case .available = SystemServices.shared.updateStatus {
                    self.popover.dismiss()
                    SystemServices.shared.presentAvailableUpdateIfNeeded()
                } else {
                    self.openSettings(.updates)
                }
            },convert:openConverter,prefs:{ self.openSettings(.general) },edit:openEditor)
        }
        if !checkpoint { WeatherService.shared.refreshIfNeeded() }
        nextSelection = nil
    }
    func openSettings(_ tab: PreferenceTab) {
        popover.dismiss()
        settingsWindow?.close()
        let window = fittedWindow(title:options.t("تنظیمات DalCalendar","DalCalendar Settings"),width:580)
        settingsWindow = window
        let view = Preferences(opt:options,agenda:agenda,tab:tab,onSize:sizeHandler(for:window))
        host(view,in:window)
    }

    func showUpdateAvailable(_ version: String) {
        guard !checkpoint else { return }
        if let existing = updateWindow, existing.isVisible {
            show(existing)
            return
        }
        let window = fittedWindow(title:options.t("به‌روزرسانی DalCalendar","DalCalendar Update"),width:400)
        window.level = .floating
        window.delegate = self
        updateWindow = window
        let services = SystemServices.shared
        let view = UpdateAvailablePrompt(
            opt:options,
            availableVersion:version,
            installedVersion:services.shortVersion,
            initiallySkipped:services.skippedPromptVersion == version,
            onSize:sizeHandler(for:window,centerOnActiveScreen:true),
            onToggleSkip:{ skipped in
                SystemServices.shared.setPromptSkipped(skipped,for:version)
            },
            onOpenReleaseNotes:{ [weak self] in
                let targetVersion = SystemServices.shared.updateActivity?.version ?? version
                self?.showReleaseNotes(version:targetVersion)
            },
            onDownload:{
                SystemServices.shared.installOrDownloadUpdate()
            },
            onLater:{ skipped in
                SystemServices.shared.deferUpdate(skipVersion:skipped)
            }
        )
        host(view,in:window)
    }

    private func closeUpdateWindow(notifyService: Bool) {
        guard let window = updateWindow else { return }
        updateWindow = nil
        if !notifyService { window.delegate = nil }
        window.close()
    }

    func windowWillClose(_ notification: Notification) {
        guard let window = notification.object as? NSWindow, window === updateWindow else { return }
        updateWindow = nil
        SystemServices.shared.handleUpdateWindowClosed()
    }

    func showReleaseNotes(version: String) {
        guard !checkpoint else { return }
        releaseNotesWindow?.close()
        releaseNotesVersion = version
        let window = fittedWindow(title:options.t("یادداشت‌های انتشار · \(version)","Release Notes · v\(version)"),width:460)
        window.level = .floating
        releaseNotesWindow = window
        let services = SystemServices.shared
        let view = ReleaseNotesWindow(
            opt:options,
            version:version,
            notes:services.latestReleaseNotes,
            releaseURL:services.latestReleaseURL,
            onSize:sizeHandler(for:window,centerOnActiveScreen:true),
            onClose:{ [weak self] in
                self?.releaseNotesWindow?.close()
                self?.releaseNotesWindow = nil
                self?.releaseNotesVersion = nil
            }
        )
        host(view,in:window)
    }

    private func refreshWindowTitles() {
        settingsWindow?.title = options.t("تنظیمات DalCalendar","DalCalendar Settings")
        updateWindow?.title = options.t("به‌روزرسانی DalCalendar","DalCalendar Update")
        if let version = releaseNotesVersion {
            releaseNotesWindow?.title = options.t("یادداشت‌های انتشار · \(version)","Release Notes · v\(version)")
        }
        converter?.title = options.t("تبدیل تاریخ","Convert Date")
        editor?.title = options.t("کار و رویداد","Task or event")
    }

    func openConverter(_ day: CivilDay) {
        popover.dismiss()
        converter?.close()
        let window = fittedWindow(title:options.t("تبدیل تاریخ","Convert Date"),width:DateConverter.width)
        converter = window
        let view = DateConverter(opt:options,day:day,onSize:sizeHandler(for:window))
        host(view,in:window)
    }

    func openEditor(_ item: AgendaItem) {
        popover.dismiss()
        editor?.close()
        let window = fittedWindow(title:options.t("کار و رویداد","Task or event"),width:500)
        window.styleMask.insert(.fullSizeContentView)
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        editor = window
        let view = ItemEditor(item:item,opt:options,agenda:agenda,onSize:sizeHandler(for:window)) { [weak self] in
            guard let self else { return }; self.editor?.close(); self.editor = nil
            self.nextSelection = (self.agenda.items + self.agenda.externalItems).first(where:{ $0.id == item.id })?.displayedDay(self.options.zone) ?? item.date
            self.toggle()
        }
        host(view,in:window)
    }

    private func fittedWindow(title: String, width: CGFloat) -> NSWindow {
        let window = NSWindow(contentRect:NSRect(x:0,y:0,width:width,height:400),
                              styleMask:[.titled,.closable],backing:.buffered,defer:false)
        window.title = title
        window.isReleasedWhenClosed = false
        return window
    }

    private func sizeHandler(for window: NSWindow, centerOnActiveScreen: Bool = false) -> (CGSize, Bool) -> Void {
        let transition = WindowHeightTransition()
        return { [weak self, weak window] size, initial in
            guard let self, let window, window.isVisible else { return }
            let desired = window.frameRect(forContentRect:CGRect(origin:.zero,size:size)).height
            if initial {
                let activeScreen = centerOnActiveScreen
                    ? (NSScreen.screens.first(where:{ $0.frame.contains(NSEvent.mouseLocation) }) ?? NSScreen.main)
                    : (window.screen ?? NSScreen.main)
                let visible = activeScreen?.visibleFrame
                let limit = visible?.height ?? desired
                let fittedHeight = min(ceil(desired),limit)
                if centerOnActiveScreen, let visible {
                    let x = round(visible.midX - size.width / 2)
                    let y = round(visible.midY - fittedHeight / 2)
                    window.setFrame(NSRect(x:x,y:y,width:size.width,height:fittedHeight),display:false)
                } else {
                    window.setFrame(NSRect(origin:window.frame.origin,
                                           size:CGSize(width:size.width,height:fittedHeight)),display:false)
                    window.center()
                }
                window.alphaValue = 1
                self.show(window)
            } else {
                let bottom = (window.screen ?? NSScreen.main)?.visibleFrame.minY ?? (window.frame.maxY - desired)
                let target = min(ceil(desired),max(1,window.frame.maxY - bottom))
                transition.resize(from:window.frame.height,to:target) { [weak window] height in
                    guard let window, window.isVisible else { return }
                    var frame = window.frame
                    frame.origin.y = frame.maxY - height
                    frame.size.height = height
                    window.setFrame(frame,display:true)
                }
            }
        }
    }

    private func host<Content: View>(_ view: Content, in window: NSWindow) {
        let host = NSHostingController(rootView:view)
        host.sizingOptions = []
        window.contentViewController = host
        window.alphaValue = 0
        window.orderFront(nil)
    }

    func show(_ window: NSWindow) { NSApp.activate(ignoringOtherApps:true); window.makeKeyAndOrderFront(nil) }
}
