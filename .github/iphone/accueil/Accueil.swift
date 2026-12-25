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
      let seen = app.descendants(matching: .any).allElementsBoundByIndex.prefix(150).map { "\($0.label)#\($0.identifier)" }.filter { $0 != "#" }
      print("@VU \(Array(NSOrderedSet(array: seen)).prefix(60))")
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
    safari.activate(); sleep(8); shot("safari")
    tap(safari, ["Close"], 3)
    tap(safari, ["Set up my profile"]); shot("profil")
    tap(safari, ["Back"], 3)
    tap(safari, ["More", "MoreMenuButton", "MoreButton"], 4); shot("menu")
    tap(safari, ["Share", "ShareButton"], 5); shot("partage")
    if !tap(safari, ["Add to Home Screen"], 4) {
      tap(safari, ["View More", "More"], 3); safari.swipeUp(); sleep(1); shot("partage-suite"); tap(safari, ["Add to Home Screen"], 4)
    }
    shot("ajout"); tap(safari, ["Add"], 5)
    XCUIDevice.shared.press(.home); sleep(2); shot("ecran-accueil")
    let icon = home.icons["Dartly"].firstMatch
    guard icon.waitForExistence(timeout: 5) else { XCTFail("icône absente"); return }
    icon.tap(); usleep(700_000); shot("lancement"); sleep(9); shot("app")
    let app = XCUIApplication(bundleIdentifier: "com.apple.webapp")
    print("@APP \(app.state.rawValue)")
    tap(app, ["Set up my profile"]); shot("app-profil")
    tap(app, ["Save my data", "Back up my data"], 4); shot("app-sauvegarde"); tap(app, ["Close", "Cancel"], 3)
    tap(app, ["Back"], 4); shot("app-retour")
    tap(app, ["Throw"]); shot("app-lancer")
    tap(app, ["Play"]); shot("app-jouer")
    tap(app, ["301"]); shot("app-partie")
  }
}
