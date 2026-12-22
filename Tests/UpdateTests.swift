import Foundation
import CryptoKit

@main struct UpdateTests {
    static func main() async throws {
        let asset = Release.Asset(name:"Tingyu-4.10.0-macOS-Universal.dmg",state:"uploaded",size:100,digest:"sha256:"+String(repeating:"a",count:64))
        let secret = Curve25519.Signing.PrivateKey()
        let key = secret.publicKey.rawRepresentation
        let text = ["tingyu-update-v1",asset.name,"100",String(repeating:"a",count:64)].joined(separator:"\n")
        let signature = try secret.signature(for:Data(text.utf8)).base64EncodedString()
        let body = "<!-- tingyu-ed25519:\(asset.name):\(signature) -->"
        let latest = Release(tag_name:"v4.10.0",draft:false,prerelease:false,assets:[asset],body:body)
        let newer = try latest.update(from:"4.9.0",key:key)
        precondition(newer?.url.absoluteString == "https://github.com/li-reserved/tingyu/releases/download/v4.10.0/"+asset.name)
        for current in ["4.10.0","5.0.0"] {
            let value = try latest.update(from:current)
            precondition(value == nil)
        }
        do { _ = try latest.update(from:"4.9.0");fatalError("untrusted signer") }
        catch Release.Invalid.metadata {}
        for item in [Release(tag_name:"v4.10.0",draft:false,prerelease:false,assets:[asset],body:nil),
                     Release(tag_name:"v4.10.0",draft:true,prerelease:false,assets:[asset],body:body),
                     Release(tag_name:"v4.10.0",draft:false,prerelease:true,assets:[asset],body:body),
                     Release(tag_name:"v4.10.0",draft:false,prerelease:false,assets:[],body:body),
                     Release(tag_name:"v4.10.0/../",draft:false,prerelease:false,assets:[asset],body:body)] {
            do { _ = try item.update(from:"4.9.0",key:key);fatalError("invalid release") }
            catch Release.Invalid.metadata {}
        }
        precondition(!PackageTransfer.trusted(URL(string:"https://github.com.example.org/")))
        precondition(!PackageTransfer.trusted(URL(string:"http://github.com")))
        if CommandLine.arguments.contains("--live") {
            var req = URLRequest(url:Release.endpoint,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:12)
            req.setValue("Tingyu",forHTTPHeaderField:"User-Agent")
            let (data,response) = try await URLSession.shared.data(for:req)
            precondition(response.url == Release.endpoint)
            let result = try JSONDecoder().decode(Release.self,from:data)
            let expected = try result.update(from:"0.0.0")
            precondition(expected != nil)
            print(expected!.url)
            if CommandLine.arguments.contains("--download") {
                let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
                try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:false)
                defer {try? FileManager.default.removeItem(at:folder)}
                let keep = folder.appendingPathComponent(expected!.url.lastPathComponent)
                try Data([1]).write(to:keep)
                let counter = Progress(totalUnitCount:Int64(expected!.size))
                let total = expected!.size
                let transfer = PackageTransfer(expected!) {if $0 < total {counter.completedUnitCount = $0}}
                let file = try await transfer.fetch(to:folder)
                print("received",counter.completedUnitCount,file.lastPathComponent)
                let old = try Data(contentsOf:keep)
                precondition(old == Data([1]) && file != keep && counter.completedUnitCount > 0)
                try transfer.verify(file)
                let props = try file.resourceValues(forKeys:[.quarantinePropertiesKey])
                precondition(props.quarantineProperties != nil)
                let fh = try FileHandle(forWritingTo:file)
                try fh.write(contentsOf:Data([255,254,253,252]))
                try fh.close()
                do { try transfer.verify(file);fatalError("tampering missed") }
                catch DownloadError.invalid {}
                let task = Task { try await transfer.fetch(to:folder) }
                try await Task.sleep(nanoseconds:200000000)
                task.cancel()
                do { _ = try await task.value;fatalError("cancellation missed") }
                catch { precondition(task.isCancelled) }
                let contents = try FileManager.default.contentsOfDirectory(atPath:folder.path)
                precondition(contents.count == 2)
                print("PASS download, progress, quarantine, no overwrite, tampering, cancel")
            }
        }
        print("PASS Mac release checks")
    }
}
