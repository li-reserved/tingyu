import Cocoa

// Test an actual DMG against a disposable copy. Never open or modify the user's app.
@main struct InstallTests {
    enum Simulated: Error {case launch}
    @MainActor static func main() async throws {
        let args=CommandLine.arguments, fm=FileManager.default
        let root=fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try fm.createDirectory(at:root,withIntermediateDirectories:false)
        defer {try? fm.removeItem(at:root)}
        let app=root.appendingPathComponent("汀屿.app")
        try fm.createDirectory(at:app,withIntermediateDirectories:false)
        let marker=app.appendingPathComponent("old")
        try Data("previous".utf8).write(to:marker)
        let url=URL(fileURLWithPath:args[1])
        let item=UpdatePackage(version:args[2],url:url,size:Int(args[3])!,sha256:args[4])
        let transfer=PackageTransfer(item){_ in}
        func stage() throws -> URL {try AppInstall.stage(url,transfer:transfer,destination:app)}
        do {
            try await AppInstall.replace(app,with:stage()){ new in
                try AppInstall.validate(new,version:item.version)
                throw Simulated.launch
            }
            fatalError("launch failure missed")
        } catch AppInstall.Failure.launch {}
        precondition(fm.fileExists(atPath:marker.path))
        try await AppInstall.replace(app,with:stage()){ new in
            try AppInstall.validate(new,version:item.version)
        }
        precondition(!fm.fileExists(atPath:marker.path))
        let entries=try fm.contentsOfDirectory(atPath:root.path)
        precondition(entries.count==1)
        print("PASS: DMG mount, copy, codesign, swap, startup failure rollback, success, cleanup")
    }
}
