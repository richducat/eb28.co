import XCTest
@MainActor final class RingUITests: XCTestCase {
    func capture(_ name: String) {
        let attachment = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
    func testAccountGate() {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.buttons["Sign In"].waitForExistence(timeout: 15))
        capture("Account")
    }
    func testEditor() {
        let app = XCUIApplication()
        app.launchArguments = ["-editor-fixture"]
        app.launch()
        let play = app.buttons["Play preview"]
        guard play.waitForExistence(timeout: 20) else { capture("Launch"); return XCTFail("Missing preview") }
        // The timeline is drawn by SwiftUI. Use the visible handle on iPhone 18 Pro.
        let handle = app.coordinate(withNormalizedOffset: CGVector(dx: 0.89, dy: 0.395))
        handle.press(forDuration: 0.25, thenDragTo: handle.withOffset(CGVector(dx: -110, dy: 0)))
        capture("Trim")
        XCTAssertTrue(app.staticTexts["5s clip"].exists)
        play.tap()
        XCTAssertTrue(app.buttons["Pause preview"].waitForExistence(timeout: 3))
        capture("Playback")
        app.buttons["Pause preview"].tap()
        app.buttons["Move clip later"].tap()
        app.buttons["Save"].tap()
        XCTAssertTrue(app.tabBars.buttons["Library"].waitForExistence(timeout: 5))
        app.tabBars.buttons["Library"].tap()
        capture("Library")
        XCTAssertTrue(app.staticTexts["neon-pulse"].firstMatch.exists)
        app.tabBars.buttons["Create"].tap()
        app.buttons["Open Editor"].tap()
        XCTAssertTrue(play.waitForExistence(timeout: 5))
        app.buttons["Export Ringtone"].firstMatch.tap()
        sleep(2)
        capture("Export")
        if app.buttons["Unlock Unlimited"].exists {
            XCTAssertTrue(app.buttons["Restore Purchases"].exists)
            XCTAssertTrue(app.staticTexts.containing(NSPredicate(format: "label CONTAINS '0.99'")).firstMatch.exists)
        } else {
            XCTAssertTrue(app.buttons["Share File"].exists)
            app.buttons["Save"].tap()
        }
    }
}
