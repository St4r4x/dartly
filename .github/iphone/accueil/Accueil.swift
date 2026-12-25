import XCTest

final class Accueil: XCTestCase {
  var n = 0
  func shot(_ name: String) {
    n += 1
    try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: String(format: "/tmp/shots/%02d-%@.png", n, name)))
  }
  @discardableResult func tap(_ app: XCUIApplication, _ names: [String], _ wait: TimeInterval = 8) -> Bool {
    let found = app.descendants(matching: .any).matching(NSPredicate(format: "label IN %@ OR identifier IN %@", names, names)).firstMatch
    guard found.waitForExistence(timeout: wait) else {
      print("@ABSENT \(names)")
      let seen = app.debugDescription.split(separator: "\n").filter { $0.contains("label:") || $0.contains("identifier:") }.prefix(25)
      for line in seen { print("@VU \(line.trimmingCharacters(in: .whitespaces).prefix(140))") }
      return false
    }
    print("@APPUI \(names) \(found.frame)")
    if found.isHittable { found.tap() } else { found.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap() }
    sleep(2)
    return true
  }
  func testAccueil() {
    continueAfterFailure = true
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    safari.activate(); shot("safari")
    _ = safari.webViews.staticTexts["Set up my profile"].waitForExistence(timeout: 90); shot("page")
    tap(safari, ["Close"], 3)
    tap(safari, ["Set up my profile"]); shot("profil")
    tap(safari, ["Back"], 3)
    tap(safari, ["More", "MoreMenuButton", "MoreButton"], 4); shot("menu")
    tap(safari, ["Share", "ShareButton"], 5); shot("partage")
    if !tap(safari, ["Add to Home Screen"], 4) {
      tap(safari, ["View More", "More"], 3); safari.swipeUp(); sleep(1); shot("partage-suite"); tap(safari, ["Add to Home Screen"], 4)
    }
    sleep(4); shot("ajout"); tap(safari, ["Add"], 15); sleep(8); shot("ajoute")
    XCUIDevice.shared.press(.home); sleep(3); shot("ecran-accueil")
    let icon = home.icons["Dartly"].firstMatch
    guard icon.waitForExistence(timeout: 40) else { XCTFail("icône absente"); return }
    for _ in 0..<4 where !icon.isHittable { home.swipeLeft(); sleep(1) }
    shot("icone")
    let app = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    func start(_ text: String, _ name: String) {
      app.terminate(); sleep(1); XCUIDevice.shared.press(.home); sleep(1)
      for _ in 0..<4 where !icon.isHittable { home.swipeLeft(); sleep(1) }
      icon.tap(); usleep(900_000); shot(name + "-lancement")
      print("@OUVERT \(name) \(app.staticTexts[text].waitForExistence(timeout: 60)) état \(app.state.rawValue)"); sleep(1); shot(name)
    }
    start("Set up my profile", "app")
    tap(app, ["Set up my profile"]); tap(app, ["Beginner"]); shot("app-profil")
    app.swipeUp(); tap(app, ["All set"]); shot("app-apres-profil")
    tap(app, ["Throw"]); shot("app-lancer")
    tap(app, ["Play"]); tap(app, ["301"]); tap(app, ["Treble"]); tap(app, ["T20"]); shot("app-partie")
    try? "x".write(toFile: "/tmp/stop", atomically: true, encoding: .utf8); sleep(2)
    start("Today", "hors-ligne")
    tap(app, ["Play"]); shot("hors-ligne-jouer")
    tap(app, ["Today"]); tap(app, ["Profile"]); app.swipeUp(); tap(app, ["Back up my data"]); sleep(2); shot("sauvegarde")
  }
}
