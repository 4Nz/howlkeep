import Cocoa
import WebKit

final class Game: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private var window: NSWindow!
    private var view: WKWebView!
    private var loaded = false
    func applicationDidFinishLaunching(_ notification: Notification) {
        let bar = NSMenu()
        let appMenu = NSMenuItem()
        bar.addItem(appMenu)
        let items = NSMenu()
        items.addItem(withTitle: "关闭窗口", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        items.addItem(withTitle: "最小化", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        items.addItem(.separator())
        items.addItem(withTitle: "退出 howlkeep", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appMenu.submenu = items
        NSApp.mainMenu = bar
        let area = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1440, height: 900)
        let width = min(1280, floor(area.width * 0.83), floor((area.height - 60) * 1.54))
        let frame = NSRect(x: 0, y: 0, width: width, height: floor(width * 0.625))
        window = NSWindow(contentRect: frame, styleMask: [.closable,.miniaturizable,.titled,.resizable], backing: .buffered, defer: false)
        window.title = "howlkeep"
        window.collectionBehavior = [.fullScreenNone]
        window.contentMinSize = NSSize(width: 740, height: 490)
        window.isReleasedWhenClosed = false
        let settings = WKWebViewConfiguration()
        settings.preferences.isElementFullscreenEnabled = false
        view = WKWebView(frame: frame, configuration: settings)
        view.navigationDelegate = self
        view.allowsMagnification = false
        window.contentView = view
        window.center()
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(view)
        NSApp.activate(ignoringOtherApps: true)
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html") else {
            let alert = NSAlert()
            alert.messageText = "没有找到游戏文件 index.html"
            alert.runModal()
            NSApp.terminate(nil)
            return
        }
        view.loadFileURL(page, allowingReadAccessTo: page)
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = true
        window.makeFirstResponder(webView)
        #if CHECK_GAME
        DispatchQueue.main.asyncAfter(deadline: .now()+3) { [self] in
            let js = """
            (() => {
               const v=document.querySelector('#view');
               const gl=v.getContext('webgl2');
               const report={ready:document.querySelector('#loading').hidden,
                 info:document.querySelector('#loadText').textContent,
                 width:v.width,height:v.height,error:gl?.getError(),gl:!!gl};
               dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}));
               report.map=!document.querySelector('#overlay').hidden;
               dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));
               report.resumed=document.querySelector('#overlay').hidden;
               return JSON.stringify(report)
            })()
            """
            view.evaluateJavaScript(js) { result, error in
                print("Window test", result ?? "nil", error as Any)
                self.view.takeSnapshot(with:nil) { image, error in
                    if let tiff = image?.tiffRepresentation,
                       let png = NSBitmapImageRep(data:tiff)?.representation(using:.png,properties:[:]) {
                        try? png.write(to: URL(fileURLWithPath: FileManager.default.currentDirectoryPath+"/output/playwright/mac.png"))
                    }
                    NSApp.terminate(nil)
                }
            }
        }
        #endif
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
    func applicationWillResignActive(_ notification: Notification) {
        guard loaded else {return}
        view.evaluateJavaScript("if(document.querySelector('#overlay').hidden)document.querySelector('#pause').click()")
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication) -> Bool { true }
}
let app = NSApplication.shared
let delegate = Game()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
