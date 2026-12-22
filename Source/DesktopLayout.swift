import Cocoa

/// Coordinates are in the Quartz desktop coordinate system (logical points
/// relative to the top left of the primary display). Negative values are valid.
struct DesktopItem: Equatable {
    let point: CGPoint
    let isFolder: Bool
    var iconSize: CGFloat = 64
    var gridSlot: Int? = nil
}

/// Notification Center draws each desktop widget in its own window just above
/// Finder's desktop layer. Ignore its normal windows, banners and side panels.
/// No window names, screenshots, widget content or Accessibility queries.
func desktopWidgets() -> [CGRect] {
    let hosts = Set(NSRunningApplication.runningApplications(
        withBundleIdentifier: "com.apple.notificationcenterui"
    ).map(\.processIdentifier))
    guard !hosts.isEmpty, let windows = CGWindowListCopyWindowInfo(
        .optionOnScreenOnly, kCGNullWindowID
    ) as? [NSDictionary] else { return [] }

    let icons = Int(CGWindowLevelForKey(.desktopIconWindow))
    var rects = [CGRect]()
    for window in windows {
        guard let pid = window[kCGWindowOwnerPID] as? pid_t, hosts.contains(pid),
              let level = window[kCGWindowLayer] as? Int, (icons ... icons + 16).contains(level),
              (window[kCGWindowAlpha] as? Double ?? 1) > 0.01,
              let bounds = window[kCGWindowBounds] as? [String: CGFloat],
              let frame = CGRect(dictionaryRepresentation: bounds as CFDictionary),
              frame.width >= 64, frame.height >= 64, frame.width <= 1024, frame.height <= 1024
        else { continue }
        let rect = frame.integral
        if !rects.contains(rect) { rects.append(rect) }
    }
    // Stable order avoids triggering a redraw when only the window order changes.
    return rects.sorted { ($0.minY,$0.minX,$0.width,$0.height) < ($1.minY,$1.minX,$1.width,$1.height) }
}

// Finder omits desktop positions for automatically arranged items. Keep the
// missing entries, including duplicates. Reduce type to one bit inside the
// script so a desktop scan never has to request paths, names or contents.
private let finderGeometryScript = """
with timeout of 4 seconds
    tell application "Finder"
        set itemPoints to desktop position of every item of desktop
        set itemKinds to class of every item of desktop
        set results to {}
        set i to 0
        repeat with pt in itemPoints
            set i to i + 1
            set folderFlag to 0
            try
                if (item i of itemKinds) is folder then set folderFlag to 1
            end try
            try
                set end of results to {(item 1 of pt) as integer, (item 2 of pt) as integer, folderFlag}
            on error
                set end of results to {-1, -1, folderFlag}
            end try
        end repeat
        return results
    end tell
end timeout
"""

struct FinderLayout {
    let items:[DesktopItem]
    let sorted:Bool
    let gap:CGFloat
    let font:CGFloat
    let bottomLabel:Bool

    // Quartz work area is expressed in logical points, from the top left.
    // Only the primary desktop gets inferred slots. Known free positions
    // (including on displays with negative origins) keep their own monitor.
    func resolve(screens:[CGRect],workArea:CGRect,widgets:[CGRect])->[DesktopItem] {
        guard let first=items.first,workArea.width>0,workArea.height>0 else{return []}
        func placed(_ p:CGPoint)->Bool {
            if p == .zero || p == CGPoint(x:-1,y:-1) || p.x == -32768 || p.y == -32768 {return false}
            return screens.contains{$0.contains(p)}
        }
        // With sorting enabled the few non-sentinel points may still belong
        // to the previous manual layout. Do not draw those as extra islands.
        let stale=sorted && items.contains{!placed($0.point)}
        var fixed=[DesktopItem](), pending=[DesktopItem]()
        for item in items {
            if stale || !placed(item.point){pending.append(item)}
            else if !fixed.contains(where:{$0.point==item.point}){fixed.append(item)}
        }
        guard !pending.isEmpty else{return fixed}
        let size=first.iconSize, stepX=size+gap+(bottomLabel ? 6:98)
        let stepY=ceil(size+(bottomLabel ? 2*font+24:24))
        let x0=workArea.maxX-stepX/2, y0=workArea.minY+size/2+7
        let rows=max(1,Int((workArea.height-4)/stepY))
        let columns=max(1,Int(workArea.width/stepX))
        let reserved=fixed.map{$0.point}
        var cursor=0
        for slot in 0..<(rows*columns) {
            if cursor>=pending.count{break}
            let p=CGPoint(x:x0-CGFloat(slot/rows)*stepX,y:y0+CGFloat(slot%rows)*stepY)
            let footprint=CGRect(x:p.x-size/2,y:p.y-size/2,width:size,height:size+font+5)
            if widgets.contains(where:{$0.intersects(footprint)}) {continue}
            if reserved.contains(where:{abs($0.x-p.x)<stepX*0.65 && abs($0.y-p.y)<stepY*0.65}){continue}
            fixed.append(DesktopItem(point:p,isFolder:pending[cursor].isFolder,iconSize:size,gridSlot:cursor))
            cursor+=1
        }
        return fixed
    }
}

// Only a denied Automation request should disable the preference. Finder
// can time out briefly while restarting or changing desktop Spaces.
enum FinderScan {
    case layout(FinderLayout), denied, unavailable
    static func failure(_ code:Int?) -> FinderScan {
        code == Int(errAEEventNotPermitted) ? .denied : .unavailable
    }
}
func desktopItems()->FinderScan {
    var error:NSDictionary?
    guard let script=NSAppleScript(source:finderGeometryScript) else{return .unavailable}
    let reply=script.executeAndReturnError(&error)
    guard error==nil,reply.descriptorType==typeAEList else{
        return .failure((error?[NSAppleScript.errorNumber] as? NSNumber)?.intValue)
    }
    let desktop=CFPreferencesCopyAppValue("DesktopViewSettings" as CFString,"com.apple.finder" as CFString) as? [String:Any]
    let prefs=desktop?["IconViewSettings"] as? [String:Any]
    func number(_ key:String,_ fallback:CGFloat,_ range:ClosedRange<CGFloat>)->CGFloat{
        let n=CGFloat((prefs?[key] as? NSNumber)?.doubleValue ?? Double(fallback))
        return max(range.lowerBound,min(n,range.upperBound))
    }
    let size=number("iconSize",64,16...128)
    let mode=(prefs?["arrangeBy"] as? String ?? "none").lowercased()
    let sorted = !["","none","narr","snaptogrid","snap to grid"].contains(mode)
    var items=[DesktopItem]()
    for i in 0..<reply.numberOfItems {
        guard let row=reply.atIndex(i+1),row.numberOfItems==3,
              let x=row.atIndex(1)?.int32Value,let y=row.atIndex(2)?.int32Value else{continue}
        items.append(DesktopItem(point:CGPoint(x:Int(x),y:Int(y)),isFolder:row.atIndex(3)?.int32Value==1,iconSize:size))
    }
    return .layout(FinderLayout(items:items,sorted:sorted,gap:number("gridSpacing",54,12...160),
                        font:number("textSize",12,9...20),bottomLabel:prefs?["labelOnBottom"] as? Bool ?? true))
}
