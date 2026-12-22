import Cocoa
@preconcurrency import WebKit

// macOS samples the system desktop picture for the menu bar. Save its
// original URL and display options before installing any Tingyu frame.
final class MenuBackdrop {
    private let workspace = NSWorkspace.shared
    private let folder: URL
    private var claimed = Set<String>()
    private var overridden = Set<String>()
    private var generations = [String:Int]()
    var failure: ((String)->Void)?

    init(folder: URL) {
        self.folder = folder.standardizedFileURL
    }

    private struct Original: Codable {
        let url: URL
        let scaling: Int?
        let clipping: Bool?
        let fill: Data?
        init(_ url: URL, _ options: [NSWorkspace.DesktopImageOptionKey:Any]) throws {
            self.url = url
            scaling = (options[.imageScaling] as? NSNumber)?.intValue
            clipping = (options[.allowClipping] as? NSNumber)?.boolValue
            fill = try (options[.fillColor] as? NSColor).map {
                try NSKeyedArchiver.archivedData(withRootObject:$0,requiringSecureCoding:true)
            }
        }
        func options() throws -> [NSWorkspace.DesktopImageOptionKey:Any] {
            var values:[NSWorkspace.DesktopImageOptionKey:Any] = [:]
            values[.imageScaling] = scaling
            values[.allowClipping] = clipping
            if let fill { values[.fillColor] = try NSKeyedUnarchiver.unarchivedObject(ofClass:NSColor.self,from:fill) }
            return values
        }
    }

    // Use the folder of the currently installed image to find its backup,
    // even when macOS has renumbered the monitors since the previous launch.
    private func managed(_ url: URL) -> URL? {
        let dir = url.deletingLastPathComponent().standardizedFileURL
        guard dir.deletingLastPathComponent().path == folder.path,
              UUID(uuidString:dir.lastPathComponent) != nil,
              ["0.jpg","1.jpg"].contains(url.lastPathComponent) else {return nil}
        return dir
    }

    func install(_ data: Data, screen: NSScreen) throws {
        let key = screenKey(screen)
        guard !overridden.contains(key),
              let current = workspace.desktopImageURL(for:screen)?.standardizedFileURL,
              current.isFileURL else {return}
        let dir: URL
        if let existing = managed(current) {
            dir = existing
        } else {
            // A change made in System Settings takes priority until re-enabled.
            if claimed.contains(key) {overridden.insert(key);return}
            guard FileManager.default.isReadableFile(atPath:current.path),
                  let options = workspace.desktopImageOptions(for:screen) else {return}
            let saved = try Original(current,options)
            let uuid=CGDirectDisplayID(key).flatMap{CGDisplayCreateUUIDFromDisplayID($0)?.takeRetainedValue()}
            let name=uuid.map{CFUUIDCreateString(nil,$0) as String} ?? UUID().uuidString
            dir = folder.appendingPathComponent(name,isDirectory:true)
            try FileManager.default.createDirectory(at:dir,withIntermediateDirectories:true)
            try JSONEncoder().encode(saved).write(to:dir.appendingPathComponent("original.json"),options:.atomic)
        }
        guard FileManager.default.fileExists(atPath:dir.appendingPathComponent("original.json").path) else {return}
        let target = dir.appendingPathComponent(current.lastPathComponent=="0.jpg" ? "1.jpg":"0.jpg")
        try data.write(to:target,options:.atomic)
        try workspace.setDesktopImageURL(target,for:screen,options:[:])
        claimed.insert(key)
    }

    func restore(except enabled: Set<String> = []) {
        #if !TESTING
        for screen in NSScreen.screens {
            let key = screenKey(screen)
            guard !enabled.contains(key) else {continue}
            generations[key,default:0] += 1
            claimed.remove(key)
            overridden.remove(key)
            guard let current = workspace.desktopImageURL(for:screen),let dir = managed(current) else {continue}
            do {
                let data = try Data(contentsOf:dir.appendingPathComponent("original.json"))
                let saved = try JSONDecoder().decode(Original.self,from:data)
                try workspace.setDesktopImageURL(saved.url,for:screen,options:saved.options())
                // WallpaperAgent publishes its new URL asynchronously.
                DispatchQueue.main.asyncAfter(deadline:.now()+2){[weak self] in
                    guard let self,!self.claimed.contains(key),
                          self.workspace.desktopImageURL(for:screen)?.standardizedFileURL.path == saved.url.standardizedFileURL.path,
                          !NSScreen.screens.contains(where:{self.workspace.desktopImageURL(for:$0)?.deletingLastPathComponent().standardizedFileURL.path==dir.path}) else{return}
                    for name in ["0.jpg","1.jpg","original.json"] {
                        try? FileManager.default.removeItem(at:dir.appendingPathComponent(name))
                    }
                    try? FileManager.default.removeItem(at:dir)
                }
            } catch {failure?("未能恢复系统壁纸，已保留原图记录。")}
        }
        #endif
    }

    func sync(_ wall: Wallpaper, dim: Double) {
        #if !TESTING
        let key = wall.displayKey
        guard !overridden.contains(key),wall.kind=="builtIn",let view=wall.web else {return}
        generations[key,default:0] += 1
        let generation = generations[key]
        let config = WKSnapshotConfiguration()
        config.snapshotWidth = NSNumber(value:min(view.bounds.width,1600/wall.screenScale))
        view.takeSnapshot(with:config){[weak self,weak wall,weak view] image,_ in
            guard let self,let wall,let view,wall.web===view,wall.ready,wall.window.isVisible,
                  self.generations[key]==generation,
                  let screen=NSScreen.screens.first(where:{screenKey($0)==key}) else{return}
            guard let image else {self.failure?("未能获取菜单栏底图。");return}
            if dim>0 {
                image.lockFocus()
                NSColor.black.withAlphaComponent(dim).setFill()
                NSRect(origin:.zero,size:image.size).fill(using:.sourceOver)
                image.unlockFocus()
            }
            guard let cg=image.cgImage(forProposedRect:nil,context:nil,hints:nil),
                  let data=NSBitmapImageRep(cgImage:cg).representation(using:.jpeg,properties:[.compressionFactor:0.86]) else {return}
            wall.window.refreshMenuMaterial()
            do {try self.install(data,screen:screen)}
            catch {self.failure?("菜单栏底图同步失败，原图记录已保留。")}
        }
        #endif
    }
}
