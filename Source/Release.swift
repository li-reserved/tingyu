import Foundation

struct Release: Decodable {
    struct Asset: Decodable { let name: String; let state: String; let size: Int; let digest: String? }
    let tag_name: String
    let draft, prerelease: Bool
    let assets: [Asset]

    static let project = "https://github.com/li-reserved/tingyu/releases"
    static let endpoint = URL(string:"https://api.github.com/repos/li-reserved/tingyu/releases/latest")!
    static let current = Bundle.main.object(forInfoDictionaryKey:"CFBundleShortVersionString") as? String ?? ""
    static func numbers(_ value: String) -> [Int]? {
        let parts = value.split(separator: ".", omittingEmptySubsequences:false)
        let nums = parts.compactMap { Int($0) }
        guard parts.count == 3, nums.count == 3, nums.allSatisfy({ (0...999999).contains($0) }),
              nums.map(String.init).joined(separator:".") == value else { return nil }
        return nums
    }
    enum Invalid: Error { case metadata }
    func update(from installed: String) throws -> UpdatePackage? {
        let version = String(tag_name.dropFirst())
        guard !draft, !prerelease, tag_name.first == "v",
              let latest = Self.numbers(version), let local = Self.numbers(installed)
        else { throw Invalid.metadata }
        guard local.lexicographicallyPrecedes(latest) else { return nil }
        let name = "Tingyu-\(version)-macOS-Universal.dmg"
        guard let asset = assets.first(where: { $0.name == name && $0.state == "uploaded" }),
              (1...536870912).contains(asset.size), let digest = asset.digest,
              digest.count == 71, digest.range(of:"^sha256:[0-9a-f]{64}$",options:.regularExpression) != nil,
              let url = URL(string:"\(Self.project)/download/\(tag_name)/\(name)") else { throw Invalid.metadata }
        return UpdatePackage(version:version, url:url, size:asset.size, sha256:String(digest.dropFirst(7)))
    }
}

struct UpdatePackage {
    let version: String
    let url: URL
    let size: Int
    let sha256: String
}
