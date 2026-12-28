// Checks the site in Safari's own engine: do words and pictures stay apart? About half a minute.
//   swift tools/safari.swift [folder for pictures]
// It starts its own previews. The real sayings and a hundred samples, at five sizes, every card open.
import AppKit
import WebKit

let root = FileManager.default.currentDirectoryPath
let shots = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : NSTemporaryDirectory()
func text(_ p: String) -> String { try! String(contentsOfFile: root + "/" + p, encoding: .utf8) }
let key = text("private/key.txt").trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
let clash = text("tools/clash.js")
var servers: [Process] = []
func serve(_ port: Int) {
  let p = Process()
  p.executableURL = URL(fileURLWithPath: "/usr/bin/env")
  p.arguments = ["node", root + "/tools/serve.mjs"]
  p.environment = ProcessInfo.processInfo.environment.merging(["PORT": String(port)]) { $1 }
  p.standardOutput = FileHandle.nullDevice; p.standardError = FileHandle.nullDevice
  try! p.run(); servers.append(p)
}

@MainActor final class Visit {
  let view: WKWebView, window: NSWindow, name: String, base: String
  init(_ name: String, _ base: String, _ w: Int, _ h: Int) {
    self.name = name; self.base = base
    let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent()
    let box = NSRect(x: -9000, y: 0, width: w, height: h)
    view = WKWebView(frame: NSRect(x: 0, y: 0, width: w, height: h), configuration: c)
    window = NSWindow(contentRect: box, styleMask: .borderless, backing: .buffered, defer: false)
    window.contentView = view; window.orderBack(nil)
  }
  func js(_ code: String) async throws -> Any? { try await view.callAsyncJavaScript(code, arguments: [:], in: nil, contentWorld: .page) }
  func until(_ test: String) async -> Bool {
    for _ in 0..<150 { if (try? await js("return !!(\(test))")) as? Bool == true { return true }; try? await Task.sleep(nanoseconds: 80_000_000) }
    return false
  }
  func shot(_ what: String) async {
    guard let image = try? await view.takeSnapshot(configuration: nil), let tiff = image.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) else { return }
    try? png.write(to: URL(fileURLWithPath: "\(shots)/safari-\(name)-\(what).png"))
  }
  func run() async -> [String] {
    var out: [String] = []
    func check(_ what: String) async {
      let code = clash + """
        const wide = document.documentElement.scrollWidth > innerWidth + 1 ? ['spills sideways'] : [], a = clash();
        const s = document.createElement('style'); s.textContent = '* { white-space: nowrap !important }'; document.head.append(s); const b = clash(true).map((x) => x + ' (when lines will not wrap)'); s.remove();
        return [...wide, ...a, ...b].slice(0, 4).join(' | ');
        """
      let found = (try? await js(code)) as? String ?? "the check itself failed"
      out.append((found.isEmpty ? "pass  " : "FAIL  ") + "\(name) \(what) \(found)")
    }
    view.load(URLRequest(url: URL(string: base)!))
    guard await until("document.getElementById('door') && !document.getElementById('door').hidden") else { return ["FAIL  \(name) the door never appeared"] }
    _ = await until("[...document.fonts].some((f) => f.family.includes('Source Serif') && f.status === 'loaded')")
    await check("door"); await shot("door")
    view.load(URLRequest(url: URL(string: base + "?in#pass=" + key)!))
    guard await until("document.getElementById('rooms') && !document.getElementById('rooms').hidden") else { return out + ["FAIL  \(name) the rooms never opened"] }
    try? await Task.sleep(nanoseconds: 900_000_000)
    await check("regulations"); await shot("regulations")
    _ = try? await js("document.querySelectorAll('#board .more').forEach((b) => b.click()); await new Promise((r) => setTimeout(r, 700)); document.querySelector('#board').scrollIntoView(); return 1")
    let seen = (try? await js("return [...document.querySelectorAll('#board .outcome .main')].every((n) => n.checkVisibility({ visibilityProperty: true, opacityProperty: true }))")) as? Bool == true
    out.append((seen ? "pass  " : "FAIL  ") + "\(name) every consequence can be read")
    await check("every card open"); await shot("open")
    _ = try? await js("document.querySelector('nav a[href=\"#incident\"]').click(); await new Promise((r) => setTimeout(r, 200)); return 1")
    await check("incident desk"); await shot("incident")
    _ = try? await js("document.querySelector('#usual button').click(); await new Promise((r) => setTimeout(r, 1500)); return 1")
    let ruled = (try? await js("return document.querySelector('#ruling .verdict').checkVisibility({ opacityProperty: true })")) as? Bool == true
    out.append((ruled ? "pass  " : "FAIL  ") + "\(name) the ruling can be read")
    await check("ruling"); await shot("ruling")
    // The lizard vouches for some rulings, so ask until it does. It must be on screen when it calls.
    let place = (try? await js("""
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), all = (q) => [...document.querySelectorAll(q)]; Math.random = () => 0;
      const known = all('#usual button').length;
      for (let i = 0; i < known; i++) {
        all('#ruling button').find((b) => b.textContent === 'Report something else').click(); scrollTo({ top: 0, behavior: 'instant' });
        all('#usual button')[i].click(); await wait(1500);
        if (!document.querySelector('#ruling .stamp.green')) continue;
        const c = all('#incident .clerk').filter((n) => n.checkVisibility()), b = c[0].getBoundingClientRect(), top = document.querySelector('nav').getBoundingClientRect().bottom;
        return c.length === 1 && b.top >= top && b.bottom <= innerHeight ? '' : `${c.length} lizards, ${Math.round(b.top)} to ${Math.round(b.bottom)} of ${innerHeight}`;
      }
      return 'it never vouched';
      """)) as? String ?? "the check itself failed"
    if name.hasPrefix("real") { out.append((place.isEmpty ? "pass  " : "FAIL  ") + "\(name) the lizard is on screen when it calls \(place)"); await shot("lizard") }
    _ = try? await js("const p = document.querySelector('#ruling .primary'); p.click(); return 1")
    let made = await until("document.getElementById('notice-image').naturalWidth === 1080")
    out.append((made ? "pass  " : "FAIL  ") + "\(name) the notice is drawn")
    await check("notice"); await shot("notice")
    return out
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
serve(4291); serve(4292)
Task { @MainActor in
  for (port, n) in [(4291, "n=0"), (4292, "n=100&portraits")] {
    for _ in 0..<80 { if (try? await URLSession.shared.data(from: URL(string: "http://localhost:\(port)/__samples?\(n)")!)) != nil { break }; try? await Task.sleep(nanoseconds: 60_000_000) }
  }
  var visits: [Visit] = []
  for (w, h) in [(320, 568), (375, 812), (812, 375), (768, 1024), (1440, 900)] {
    visits.append(Visit("real-\(w)", "http://localhost:4291/", w, h))
    visits.append(Visit("hundred-\(w)", "http://localhost:4292/", w, h))
  }
  var all: [String] = []
  await withTaskGroup(of: [String].self) { g in
    for v in visits { g.addTask { await v.run() } }
    for await r in g { all += r }
  }
  let bad = all.filter { $0.hasPrefix("FAIL") }
  print(bad.joined(separator: "\n"))
  print("Safari's engine: \(all.count - bad.count) checks passed, \(bad.count) failed. Pictures: \(shots)")
  servers.forEach { $0.terminate() }
  exit(bad.isEmpty ? 0 : 1)
}
app.run()
