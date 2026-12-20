import AppKit
import Carbon
import SwiftUI

/// All inputs use AppKit's global screen coordinates, including on secondary displays.
struct MenuPopupPlacement {
    let button: CGRect
    let visible: CGRect
    var scale: CGFloat = 1
    let pointerHeight: CGFloat = 9
    private let inset: CGFloat = 4
    private var top: CGFloat { floor(min(button.minY, visible.maxY) * scale) / scale }
    var availableHeight: CGFloat { max(1, top - visible.minY - inset) }
    func frame(for content: CGSize) -> CGRect {
        let w = min(ceil(content.width), visible.width - 2 * inset)
        let h = min(ceil(content.height) + pointerHeight, availableHeight)
        let x = min(max(round(button.midX - w / 2), visible.minX + inset), visible.maxX - w - inset)
        return CGRect(x:x,y:top - h,width:w,height:h)
    }
    func frame(_ target: CGRect, atHeight height: CGFloat) -> CGRect {
        let h = min((height * scale).rounded() / scale, availableHeight)
        return CGRect(x:target.minX,y:target.maxY-h,width:target.width,height:h)
    }

    func pointerX(in frame: CGRect) -> CGFloat {
        min(max(button.midX - frame.minX, 20), frame.width - 20)
    }

    static func shouldDismissOnClick(at point: CGPoint, popupFrame: CGRect, anchorFrame: CGRect?, keepOpen: Bool) -> Bool {
        guard !keepOpen else { return false }
        if popupFrame.contains(point) { return false }
        if let anchorFrame, anchorFrame.contains(point) { return false }
        return true
    }
}

final class PopupGlass: NSVisualEffectView {
    var pointerEdge: NSRectEdge = .maxY
    var pointerOffset: CGFloat = 0
    var pointerHeight: CGFloat = 9

    func updateShape() {
        let maskSize = bounds.size
        let body = CGRect(origin:.zero,size:maskSize).insetBy(dx:0.5,dy:0.5)
        guard body.width > pointerHeight, body.height > pointerHeight else { return }
        let path = NSBezierPath()
        let tip = NSBezierPath()
        switch (pointerHeight, pointerEdge) {
        case (0, _):
            path.appendRoundedRect(body,xRadius:17,yRadius:17)
        case (_, .maxX):
            let right = body.maxX - pointerHeight
            path.appendRoundedRect(NSRect(x:body.minX,y:body.minY,width:right-body.minX,height:body.height),xRadius:17,yRadius:17)
            tip.move(to:NSPoint(x:right-1,y:pointerOffset-10))
            tip.line(to:NSPoint(x:body.maxX,y:pointerOffset))
            tip.line(to:NSPoint(x:right-1,y:pointerOffset+10))
        case (_, .minX):
            let left = body.minX + pointerHeight
            path.appendRoundedRect(NSRect(x:left,y:body.minY,width:body.maxX-left,height:body.height),xRadius:17,yRadius:17)
            tip.move(to:NSPoint(x:left+1,y:pointerOffset-10))
            tip.line(to:NSPoint(x:body.minX,y:pointerOffset))
            tip.line(to:NSPoint(x:left+1,y:pointerOffset+10))
        case (_, .minY):
            let bottom = body.minY + pointerHeight
            path.appendRoundedRect(NSRect(x:body.minX,y:bottom,width:body.width,height:body.maxY-bottom),xRadius:17,yRadius:17)
            tip.move(to:NSPoint(x:pointerOffset-10,y:bottom+1))
            tip.line(to:NSPoint(x:pointerOffset,y:body.minY))
            tip.line(to:NSPoint(x:pointerOffset+10,y:bottom+1))
        default:
            let top = body.maxY - pointerHeight
            path.appendRoundedRect(NSRect(x:body.minX,y:body.minY,width:body.width,height:top-body.minY),xRadius:17,yRadius:17)
            tip.move(to:NSPoint(x:pointerOffset-10,y:top-1))
            tip.line(to:NSPoint(x:pointerOffset,y:body.maxY))
            tip.line(to:NSPoint(x:pointerOffset+10,y:top-1))
        }
        if pointerHeight > 0 { tip.close() }
        maskImage = NSImage(size:maskSize,flipped:false) { _ in
            NSColor.white.setFill()
            path.fill()
            tip.fill()
            return true
        }
        window?.invalidateShadow()
    }
}

private final class MenuPopupViewport: NSView {
    override var isFlipped: Bool { true }
}

@MainActor final class MenuPopup: NSPanel {
    private let glass = PopupGlass()
    private let heightTransition = WindowHeightTransition()
    private var hostedController: NSViewController?
    private var searchPanel: CalendarSearchPanel?
    private weak var anchor: NSStatusBarButton?
    private var escapeHotKey: EventHotKeyRef?
    private var escapeHandler: EventHandlerRef?
    private var globalClickMonitor: Any?
    private var localClickMonitor: Any?
    private var localKeyMonitor: Any?
    var keepOpen = true {
        didSet { if isVisible { updateOutsideClickMonitors() } }
    }
    private static let escapeID = EventHotKeyID(signature:0x44414C43,id:1)
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }

    init() {
        super.init(contentRect:.zero,styleMask:[.borderless,.nonactivatingPanel],backing:.buffered,defer:true)
        isOpaque = false
        backgroundColor = .clear
        hasShadow = true
        hidesOnDeactivate = false
        level = .popUpMenu
        collectionBehavior = [.transient,.moveToActiveSpace,.fullScreenAuxiliary]
        isReleasedWhenClosed = false
        glass.material = .popover
        glass.blendingMode = .behindWindow
        glass.state = .active
        NotificationCenter.default.addObserver(self,selector:#selector(screenChanged),
            name:NSApplication.didChangeScreenParametersNotification,object:nil)
        NSWorkspace.shared.notificationCenter.addObserver(self,selector:#selector(screenChanged),
            name:NSWorkspace.activeSpaceDidChangeNotification,object:nil)
    }

    private var anchorBounds: CGRect? {
        guard let anchor, let window = anchor.window else { return nil }
        return window.convertToScreen(anchor.convert(anchor.bounds,to:nil))
    }

    private var anchorScreen: NSScreen? {
        guard let rect = anchorBounds else { return nil }
        return NSScreen.screens.first(where:{ $0.frame.contains(CGPoint(x:rect.midX,y:rect.midY)) }) ?? anchor?.window?.screen
    }

    private var placement: MenuPopupPlacement? {
        guard let rect = anchorBounds, let screen = anchorScreen else { return nil }
        return MenuPopupPlacement(button:rect,visible:screen.visibleFrame,scale:screen.backingScaleFactor)
    }

    func present(at button: NSStatusBarButton, keepOpen: Bool = true, content: (CGFloat) -> CalendarPanel) {
        self.keepOpen = keepOpen
        anchor = button
        guard let p = placement else { anchor = nil; return }
        let limit = p.availableHeight - p.pointerHeight
        // Measure the natural height before presentation, then pin the top on every resize.
        let calendar = content(limit).fixedSize(horizontal:false,vertical:true)
        let bounded = ViewThatFits(in:.vertical) {
            calendar
            ScrollView { calendar }.frame(height:limit)
        }.frame(maxHeight:limit).fixedSize(horizontal:false,vertical:true)
        let view = bounded.onGeometryChange(for:CGSize.self) { $0.size } action:{ [weak self] size in
            self?.resizeCalendar(to:size)
        }
        let host = NSHostingController(rootView:view)
        host.sizingOptions = []
        hostedController = host
        let initial = host.sizeThatFits(in:CGSize(width:358,height:limit))
        let frame = p.frame(for:initial)
        glass.frame = CGRect(origin:.zero,size:frame.size)
        contentView = glass
        setFrame(frame,display:false)
        glass.pointerOffset = p.pointerX(in:frame)
        glass.pointerHeight = p.pointerHeight
        glass.updateShape()

        let viewport = MenuPopupViewport(frame:glass.bounds)
        viewport.autoresizingMask = [.width,.height]
        viewport.clipsToBounds = true
        glass.addSubview(viewport)
        // A flipped parent pins the host's position to the top in every frame.
        host.view.autoresizingMask = []
        host.view.frame = CGRect(x:0,y:p.pointerHeight,width:frame.width,height:initial.height)
        viewport.addSubview(host.view)
        makeKeyAndOrderFront(nil)
        makeFirstResponder(nil)
        registerEscape()
        installKeyMonitor()
        updateOutsideClickMonitors()
    }

    private func resizeCalendar(to size: CGSize, animated: Bool = true) {
        guard isVisible, let p = placement, let hosted = hostedController?.view else { return }
        let target = p.frame(for:size)
        hosted.setFrameSize(CGSize(width:target.width,height:size.height))
        let apply: (CGFloat) -> Void = { [weak self] height in
            guard let self else { return }
            let frame = p.frame(target,atHeight:height)
            guard self.frame != frame else { return }
            self.setFrame(frame,display:false)
            self.glass.pointerOffset = p.pointerX(in:frame)
            self.glass.updateShape()
            self.searchPanel?.place(beside:frame,visible:p.visible)
        }
        if animated {
            heightTransition.resize(from:frame.height,to:target.height,apply:apply)
        } else {
            heightTransition.cancel()
            apply(target.height)
        }
    }

    func toggleSearch(options: Options, agenda: Agenda, selection: CalendarSelection) {
        if searchPanel != nil { closeSearch(); return }
        guard isVisible, let screen = anchorScreen else { return }
        let panel = CalendarSearchPanel(options:options,agenda:agenda,selection:selection) { [weak self] in
            self?.closeSearch()
        }
        searchPanel = panel
        updateOutsideClickMonitors()
        panel.place(beside:frame,visible:screen.visibleFrame)
        panel.makeKeyAndOrderFront(nil)
    }

    private func closeSearch() {
        guard let panel = searchPanel else { return }
        let wasKey = panel.isKeyWindow
        searchPanel = nil
        panel.close()
        if wasKey && isVisible {
            makeKey()
            makeFirstResponder(nil)
        }
        updateOutsideClickMonitors()
    }

    private func installKeyMonitor() {
        removeKeyMonitor()
        localKeyMonitor = NSEvent.addLocalMonitorForEvents(matching:.keyDown) { [weak self] event in
            guard let self, self.isVisible, self.isKeyWindow, event.window === self else { return event }
            guard event.modifierFlags.intersection([.command,.option,.control]).isEmpty else { return event }
            let key: CalendarGridKey
            switch Int(event.keyCode) {
            case kVK_UpArrow: key = .up
            case kVK_DownArrow: key = .down
            case kVK_LeftArrow: key = .left
            case kVK_RightArrow: key = .right
            case kVK_Return, kVK_ANSI_KeypadEnter: key = .enter
            default: return event
            }
            NotificationCenter.default.post(name:.dalCalendarGridKey,object:key)
            return nil
        }
    }

    private func removeKeyMonitor() {
        if let localKeyMonitor {
            NSEvent.removeMonitor(localKeyMonitor)
            self.localKeyMonitor = nil
        }
    }

    private func updateOutsideClickMonitors() {
        removeOutsideClickMonitors()
        guard isVisible, !keepOpen, searchPanel == nil else { return }
        let mask: NSEvent.EventTypeMask = [.leftMouseDown,.rightMouseDown,.otherMouseDown]
        globalClickMonitor = NSEvent.addGlobalMonitorForEvents(matching:mask) { [weak self] _ in
            MainActor.assumeIsolated {
                guard let self, self.isVisible else { return }
                if MenuPopupPlacement.shouldDismissOnClick(at:NSEvent.mouseLocation,
                                                           popupFrame:self.frame,
                                                           anchorFrame:self.anchorBounds,
                                                           keepOpen:self.keepOpen) {
                    self.dismiss()
                }
            }
        }
        localClickMonitor = NSEvent.addLocalMonitorForEvents(matching:mask) { [weak self] event in
            guard let self, self.isVisible else { return event }
            if event.window === self { return event }
            if let level = event.window?.level, level.rawValue >= NSWindow.Level.popUpMenu.rawValue { return event }
            if MenuPopupPlacement.shouldDismissOnClick(at:NSEvent.mouseLocation,
                                                       popupFrame:self.frame,
                                                       anchorFrame:self.anchorBounds,
                                                       keepOpen:self.keepOpen) {
                self.dismiss()
            }
            return event
        }
    }

    private func removeOutsideClickMonitors() {
        if let globalClickMonitor {
            NSEvent.removeMonitor(globalClickMonitor)
            self.globalClickMonitor = nil
        }
        if let localClickMonitor {
            NSEvent.removeMonitor(localClickMonitor)
            self.localClickMonitor = nil
        }
    }

    // The panel stays visible without keyboard focus, so use a scoped hot key.
    private func registerEscape() {
        let target = GetApplicationEventTarget()
        var type = EventTypeSpec(eventClass:OSType(kEventClassKeyboard),eventKind:UInt32(kEventHotKeyPressed))
        let installed = InstallEventHandler(target, { _, event, info in
            guard let event, let info else { return OSStatus(eventNotHandledErr) }
            var id = EventHotKeyID()
            let status = GetEventParameter(event,EventParamName(kEventParamDirectObject),
                                           EventParamType(typeEventHotKeyID),nil,
                                           MemoryLayout<EventHotKeyID>.size,nil,&id)
            return MainActor.assumeIsolated {
                guard status == noErr, id.signature == MenuPopup.escapeID.signature,
                      id.id == MenuPopup.escapeID.id else { return OSStatus(eventNotHandledErr) }
                Unmanaged<MenuPopup>.fromOpaque(info).takeUnretainedValue().escape()
                return noErr
            }
        },1,&type,Unmanaged.passUnretained(self).toOpaque(),&escapeHandler)
        guard installed == noErr else { return }
        if RegisterEventHotKey(UInt32(kVK_Escape),0,Self.escapeID,target,0,&escapeHotKey) != noErr {
            unregisterEscape()
        }
    }

    private func unregisterEscape() {
        if let escapeHotKey {
            UnregisterEventHotKey(escapeHotKey)
            self.escapeHotKey = nil
        }
        if let escapeHandler {
            RemoveEventHandler(escapeHandler)
            self.escapeHandler = nil
        }
    }

    @objc private func screenChanged() {
        guard isVisible else { return }
        guard let searchPanel else { dismiss(); return }
        guard let screen = anchorScreen, let size = hostedController?.view.frame.size else { return }
        resizeCalendar(to:size,animated:false)
        searchPanel.place(beside:frame,visible:screen.visibleFrame)
    }

    private func escape() {
        if searchPanel != nil { closeSearch() } else { dismiss() }
    }

    override func cancelOperation(_ sender: Any?) { escape() }
    func dismiss() {
        guard searchPanel == nil else { return }
        heightTransition.cancel()
        removeKeyMonitor()
        removeOutsideClickMonitors()
        unregisterEscape()
        anchor = nil
        orderOut(nil)
        hostedController?.view.superview?.removeFromSuperview()
        hostedController = nil
        contentView = nil
    }
}
