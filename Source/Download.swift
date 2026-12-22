import Foundation
import CryptoKit
import CoreServices

enum DownloadError: Error {
    case invalid, network
}

// Only the release URL we constructed and GitHub's HTTPS asset hosts are used.
final class PackageTransfer: NSObject, URLSessionTaskDelegate {
    let package: UpdatePackage
    private let progress: @Sendable (Int64) -> Void
    init(_ package: UpdatePackage, progress: @escaping @Sendable (Int64) -> Void) {
        self.package = package
        self.progress = progress
    }
    static func trusted(_ url: URL?) -> Bool {
        guard let url, url.scheme == "https", url.user == nil, url.password == nil,
              url.port == nil || url.port == 443, let host = url.host else {return false}
        return ["github.com","release-assets.githubusercontent.com","objects.githubusercontent.com"].contains(host)
    }
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(Self.trusted(request.url) ? request : nil)
    }
    func verify(_ file: URL) throws {
        let values = try file.resourceValues(forKeys:[.isRegularFileKey,.isSymbolicLinkKey,.fileSizeKey])
        guard values.isRegularFile == true, values.isSymbolicLink != true, values.fileSize == package.size else {
            throw DownloadError.invalid
        }
        let stream = try FileHandle(forReadingFrom:file)
        defer {try? stream.close()}
        var hash = SHA256()
        while let data = try stream.read(upToCount:524288), !data.isEmpty {
            try Task.checkCancellation()
            hash.update(data:data)
        }
        let digest = hash.finalize().map { String(format:"%02x", $0) }.joined()
        guard digest == package.sha256 else {throw DownloadError.invalid}
    }
    func fetch(to folder: URL) async throws -> URL {
        let fm = FileManager.default
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 30
        config.timeoutIntervalForResource = 1800
        let session = URLSession(configuration:config)
        defer {session.invalidateAndCancel()}
        var request = URLRequest(url:package.url)
        request.setValue("Tingyu",forHTTPHeaderField:"User-Agent")
        // Async URLSession.download does not issue didWriteData callbacks.
        // Poll only this transfer and stop observing as soon as it finishes.
        let monitor = Task {
            while !Task.isCancelled {
                for task in await session.allTasks {
                    let n = task.countOfBytesReceived
                    if n > package.size || task.countOfBytesExpectedToReceive > package.size {
                        task.cancel()
                    } else { progress(n) }
                }
                try await Task.sleep(nanoseconds:120_000_000)
            }
        }
        defer {monitor.cancel()}
        let (temp,response) = try await session.download(for:request,delegate:self)
        monitor.cancel()
        progress(Int64(package.size))
        defer {try? fm.removeItem(at:temp)}
        guard (response as? HTTPURLResponse)?.statusCode == 200, Self.trusted(response.url) else {throw DownloadError.network}
        try verify(temp)
        // Keep system download protections. Never replace a previous download.
        let origin = [kLSQuarantineTypeKey as String:kLSQuarantineTypeWebDownload as String,
                      kLSQuarantineDataURLKey as String:package.url.absoluteString]
        try (temp as NSURL).setResourceValue(origin, forKey:.quarantinePropertiesKey)
        let name = package.url.deletingPathExtension().lastPathComponent
        for index in 0..<100 {
            try Task.checkCancellation()
            let file = folder.appendingPathComponent(name + (index == 0 ? "" : " (\(index))") + ".dmg")
            do { try fm.moveItem(at:temp,to:file);return file }
            catch CocoaError.fileWriteFileExists {continue}
        }
        throw CocoaError(.fileWriteFileExists)
    }
}
