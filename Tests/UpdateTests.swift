import Foundation

@main struct UpdateTests {
    static func main() async throws {
        let asset = Release.Asset(name:"Tingyu-4.10.0-macOS-Universal.dmg",state:"uploaded",size:100)
        let latest = Release(tag_name:"v4.10.0",draft:false,prerelease:false,assets:[asset])
        let newer = try latest.update(from:"4.9.0")
        precondition(newer?.1.absoluteString == "https://github.com/li-reserved/tingyu/releases/download/v4.10.0/"+asset.name)
        for current in ["4.10.0","5.0.0"] {
            let value = try latest.update(from:current)
            precondition(value == nil)
        }
        for item in [Release(tag_name:"v4.10.0",draft:true,prerelease:false,assets:[asset]),
                     Release(tag_name:"v4.10.0",draft:false,prerelease:true,assets:[asset]),
                     Release(tag_name:"v4.10.0",draft:false,prerelease:false,assets:[]),
                     Release(tag_name:"v4.10.0/../",draft:false,prerelease:false,assets:[asset])] {
            do { _ = try item.update(from:"4.9.0");fatalError("invalid release") }
            catch Release.Invalid.metadata {}
        }
        if CommandLine.arguments.contains("--live") {
            var req = URLRequest(url:Release.endpoint,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:12)
            req.setValue("Tingyu",forHTTPHeaderField:"User-Agent")
            let (data,response) = try await URLSession.shared.data(for:req)
            precondition(response.url == Release.endpoint)
            let result = try JSONDecoder().decode(Release.self,from:data)
            let expected = try result.update(from:"0.0.0")
            precondition(expected != nil)
            print(expected!.1)
        }
        print("PASS Mac release checks")
    }
}
