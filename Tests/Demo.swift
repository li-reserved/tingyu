// From the project root: swiftc Tests/Demo.swift -o /tmp/ting-demo && /tmp/ting-demo
// Local, deterministic scene export. No screen recording, Finder or user data.
import Cocoa
import WebKit
import AVFoundation

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let project = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let source = project.appendingPathComponent("Source/Web")
let grove = CommandLine.arguments.contains("--forest")
let tour = CommandLine.arguments.contains("--tour")
let allScenes = CommandLine.arguments.contains("--all")
let program: String = "window.grove = " + String(grove) + ";window.allScenes = " + String(allScenes) + ";window.tour = " + String(tour) + ";\n" + (try String(contentsOf: project.appendingPathComponent("Tests/demo.js"), encoding: .utf8))
let output = project.appendingPathComponent(grove ? "林间生长.mp4" : allScenes ? "逐款桌面联动.mp4" : tour ? "壁纸切换演示.mp4" : "桌面生长演示.mp4")
let tmp = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".mp4")
let width = tour || grove ? 1920 : 1280, height = tour || grove ? 1080 : 720
let fps = grove ? 30 : allScenes ? 20 : tour ? 30 : 24
let clip = grove ? 240 : allScenes ? 120 : tour ? 120 : 156
let totalFrames = clip * (allScenes ? 25 : tour ? 5 : 2)
let web = WKWebView(frame: NSRect(x: 0,y: 0,width: width,height: height))
let win = NSWindow(contentRect: web.frame,styleMask: .borderless,backing: .buffered,defer: false)
win.contentView = web
win.alphaValue = 0.01
win.orderBack(nil)

let writer = try AVAssetWriter(outputURL: tmp, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video,outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: allScenes ? 4_000_000 : tour ? 19_000_000 : 10_000_000,
        AVVideoExpectedSourceFrameRateKey: fps, AVVideoMaxKeyFrameIntervalKey: fps,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel]
])
let buffer = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input,sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: width,kCVPixelBufferHeightKey as String: height,
    kCVPixelBufferCGImageCompatibilityKey as String: true,
    kCVPixelBufferCGBitmapContextCompatibilityKey as String: true
])
let rgb = CGColorSpaceCreateDeviceRGB()
func abortDemo(_ message: String) -> Never {
    print(message, writer.error?.localizedDescription ?? "")
    writer.cancelWriting()
    try? FileManager.default.removeItem(at: tmp)
    exit(2)
}

class Demo: NSObject,WKNavigationDelegate {
    var frame = 0
    func webView(_ webView: WKWebView,didFinish navigation: WKNavigation!) {
        web.evaluateJavaScript(program) { _,error in
            if let error { abortDemo(error.localizedDescription + " " + String(describing: error)) }
            DispatchQueue.main.asyncAfter(deadline: .now()+2) { self.next() }
        }
    }
    func next() {
        guard writer.status == .writing else { abortDemo("Video writer stopped") }
        guard input.isReadyForMoreMediaData else {
            DispatchQueue.main.asyncAfter(deadline: .now()+0.01) { self.next() }
            return
        }
        let expression = "demoFrame(\(frame),\(clip),\(fps))"
        web.evaluateJavaScript(expression) { value,error in
            if let error { abortDemo(String(describing: error)) }
            guard let encoded = value as? String,let data = Data(base64Encoded: encoded),
                let src = CGImageSourceCreateWithData(data as CFData,nil),
                let image = CGImageSourceCreateImageAtIndex(src,0,nil),
                image.width == width,image.height == height,let pool = buffer.pixelBufferPool else {
                abortDemo("Invalid canvas export")
            }
            var pixel: CVPixelBuffer?
            CVPixelBufferPoolCreatePixelBuffer(nil,pool,&pixel)
            guard let pixel else { abortDemo("Pixel buffer allocation failed") }
            CVPixelBufferLockBaseAddress(pixel,[])
            let ctx = CGContext(data: CVPixelBufferGetBaseAddress(pixel),width: width,height: height,
                bitsPerComponent: 8,bytesPerRow: CVPixelBufferGetBytesPerRow(pixel),space: rgb,
                bitmapInfo: CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue)
            ctx?.draw(image,in: web.bounds)
            CVPixelBufferUnlockBaseAddress(pixel,[])
            let time = CMTime(value: CMTimeValue(self.frame),timescale: Int32(fps))
            guard ctx != nil,buffer.append(pixel,withPresentationTime: time) else { abortDemo("Cannot append frame") }
            self.frame += 1
            if self.frame % fps == 0 { print("Frames \(self.frame)/\(totalFrames)") }
            if self.frame < totalFrames { self.next(); return }
            writer.endSession(atSourceTime: CMTime(value: CMTimeValue(self.frame), timescale: Int32(fps)))
            input.markAsFinished()
            writer.finishWriting {
                guard writer.status == .completed else { abortDemo("Encoding failed") }
                do {
                    if FileManager.default.fileExists(atPath: output.path) {
                        _ = try FileManager.default.replaceItemAt(output,withItemAt: tmp)
                    } else { try FileManager.default.moveItem(at: tmp,to: output) }
                    print(output.path)
                    exit(0)
                } catch { abortDemo(error.localizedDescription) }
            }
        }
    }
}
let delegate = Demo()
web.navigationDelegate = delegate
writer.shouldOptimizeForNetworkUse = true
writer.add(input)
guard writer.startWriting() else { abortDemo("Cannot start video writer") }
writer.startSession(atSourceTime: .zero)
web.loadFileURL(source.appendingPathComponent("index.html"),allowingReadAccessTo: source)
DispatchQueue.main.asyncAfter(deadline: .now()+600) { abortDemo("Export timed out") }
app.run()
