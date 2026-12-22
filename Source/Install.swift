import Cocoa
import Darwin

// The current copy stays alive until Launch Services has opened the new copy.
// RENAME_SWAP keeps the previous app on the same volume for an atomic rollback.
enum AppInstall {
    enum Failure: Error { case location, package, launch, rollback }
    private static let fm = FileManager.default

    static func run(_ command:String, _ args:[String]) throws {
        let task = Process()
        task.executableURL = URL(fileURLWithPath:command)
        task.arguments = args
        task.standardInput = FileHandle.nullDevice
        task.standardOutput = FileHandle.nullDevice
        try task.run()
        task.waitUntilExit()
        guard task.terminationStatus == 0 else {throw Failure.package}
    }

    static func validate(_ app:URL, version:String) throws {
        let values = try app.resourceValues(forKeys:[.isDirectoryKey,.isSymbolicLinkKey])
        guard values.isDirectory == true, values.isSymbolicLink != true,
              let info = NSDictionary(contentsOf:app.appendingPathComponent("Contents/Info.plist")),
              info["CFBundleIdentifier"] as? String == "local.heihei.tingyu",
              info["CFBundleShortVersionString"] as? String == version,
              info["CFBundleExecutable"] as? String == "Tingyu" else {throw Failure.package}
        try run("/usr/bin/codesign",["--verify","--deep","--strict","--all-architectures",app.path])
    }

    static func stage(_ file:URL, transfer:PackageTransfer, destination:URL) throws -> URL {
        let parent = destination.deletingLastPathComponent()
        guard destination.pathExtension == "app", !destination.path.contains("/AppTranslocation/"),
              fm.isWritableFile(atPath:parent.path),
              try destination.resourceValues(forKeys:[.isSymbolicLinkKey]).isSymbolicLink != true
        else {throw Failure.location}
        try transfer.verify(file)
        let work = parent.appendingPathComponent(".Tingyu-Update-"+UUID().uuidString)
        try fm.createDirectory(at:work,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
        let mount = fm.temporaryDirectory.appendingPathComponent("Tingyu-Mount-"+UUID().uuidString)
        let staged = work.appendingPathComponent("汀屿.app")
        do {
            try fm.createDirectory(at:mount,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
            defer { _ = rmdir(mount.path) }
            try run("/usr/bin/hdiutil",["attach","-readonly","-nobrowse","-noautoopen","-mountpoint",mount.path,file.path])
            defer {try? run("/usr/bin/hdiutil",["detach",mount.path])}
            let candidate = mount.appendingPathComponent("汀屿.app")
            try validate(candidate,version:transfer.package.version)
            try run("/usr/bin/ditto",[candidate.path,staged.path])
            if let origin = try file.resourceValues(forKeys:[.quarantinePropertiesKey]).quarantineProperties {
                try (staged as NSURL).setResourceValue(origin,forKey:.quarantinePropertiesKey)
            }
            try validate(staged,version:transfer.package.version)
            return staged
        } catch {
            try? fm.removeItem(at:work)
            throw error
        }
    }

    private static func swap(_ a:URL, _ b:URL) -> Bool {
        renamex_np(a.path,b.path,UInt32(RENAME_SWAP)) == 0
    }

    @MainActor static func launch(_ url:URL) async throws {
        let config = NSWorkspace.OpenConfiguration()
        config.createsNewApplicationInstance = true
        config.activates = true
        let next: NSRunningApplication = try await withCheckedThrowingContinuation { continuation in
            NSWorkspace.shared.openApplication(at:url,configuration:config) { app,error in
                if let app {continuation.resume(returning:app)}
                else {continuation.resume(throwing:error ?? Failure.launch)}
            }
        }
        guard next.processIdentifier != getpid() else {throw Failure.launch}
        for _ in 0..<120 {
            if next.isTerminated {throw Failure.launch}
            if next.isFinishedLaunching {return}
            try await Task.sleep(nanoseconds:100_000_000)
        }
        next.terminate()
        throw Failure.launch
    }

    @MainActor static func replace(_ app:URL, with staged:URL,
                                  open:(URL) async throws -> Void) async throws {
        let work = staged.deletingLastPathComponent()
        guard work.lastPathComponent.hasPrefix(".Tingyu-Update-"),
              work.deletingLastPathComponent().standardizedFileURL.path == app.deletingLastPathComponent().standardizedFileURL.path,
              staged.lastPathComponent == "汀屿.app" else {throw Failure.location}
        guard swap(app,staged) else {
            try? fm.removeItem(at:work)
            throw Failure.location
        }
        do {
            try await open(app)
        } catch {
            guard swap(app,staged) else {throw Failure.rollback}
            try? fm.removeItem(at:work)
            throw Failure.launch
        }
        try? fm.removeItem(at:work)
    }
}
