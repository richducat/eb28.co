import XCTest
import StoreKitTest
import AVFoundation
@testable import RingToneCreatorPro

@MainActor final class RingTests: XCTestCase {
    func testStoreKit() async throws {
        let session = try SKTestSession(configurationFileNamed: "Unlimited")
        session.resetToDefaultState()
        session.clearTransactions()
        session.disableDialogs = true
        defer { session.clearTransactions() }
        let manager = PurchaseManager()
        await manager.loadProducts()
        XCTAssertEqual(manager.products.first?.price, 0.99)
        print("StoreKit catalog loaded")
        let result = await manager.purchaseUnlimited()
        print("Purchase returned")
        XCTAssertEqual(result, .success)
        XCTAssertTrue(manager.hasUnlimited)
        let restored = PurchaseManager()
        await restored.restorePurchases()
        XCTAssertTrue(restored.hasUnlimited)
        XCTAssertEqual(restored.message, "Unlimited exports restored.")
    }

    func testImportTrimPreviewExportSave() async throws {
        let library = LibraryStore()
        await library.importStarterTone(library.starterTones[0])
        var project = try XCTUnwrap(library.activeProject)
        XCTAssertEqual(project.waveform.count, 96)
        XCTAssertEqual(project.waveform.max(), 1)
        project.trimStart = 1
        project.trimEnd = 3
        library.update(project)
        let url = try await AudioRenderService.export(project: project)
        let player = try AVAudioPlayer(contentsOf: url)
        XCTAssertTrue(player.play())
        XCTAssertEqual(player.duration, 2, accuracy: 0.1)
        XCTAssertEqual(url.pathExtension, "m4r")
        library.markExported(projectID: project.id, exportedURL: url)
        XCTAssertEqual(LibraryStore().projects.first(where: { $0.id == project.id })?.exportedURL, url)
    }

    func testShortAndInvalidTrim() async throws {
        let library = LibraryStore()
        await library.importStarterTone(library.starterTones[1])
        var project = try XCTUnwrap(library.activeProject)
        project.trimEnd = 0.4
        let url = try await AudioRenderService.export(project: project)
        XCTAssertEqual(try AVAudioPlayer(contentsOf: url).duration, 0.4, accuracy: 0.08)
        for end in [0, Double.infinity, Double.nan] {
            project.trimEnd = end
            do { _ = try await AudioRenderService.export(project: project); XCTFail("Invalid selection rendered") }
            catch ToneError.exportFailed {}
        }
    }

    func testFileImportAndLibraryActions() async throws {
        let library = LibraryStore()
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".wav")
        let format = try XCTUnwrap(AVAudioFormat(standardFormatWithSampleRate: 44100, channels: 1))
        let pcm = try XCTUnwrap(AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 44100 * 6))
        pcm.frameLength = pcm.frameCapacity
        let samples = try XCTUnwrap(pcm.floatChannelData)[0]
        for i in 0..<Int(pcm.frameLength) {
            samples[i] = Float(sin(Double(i) * 440 * 2 * .pi / 44100)) * (i < 132300 ? 0.1 : 0.8)
        }
        do {
            let file = try AVAudioFile(forWriting: url, settings: format.settings)
            try file.write(from: pcm)
        }
        await library.importURL(url, kind: .files)
        var tone = try XCTUnwrap(library.activeProject)
        XCTAssertEqual(tone.sourceKind, .files)
        XCTAssertEqual(tone.duration, 6, accuracy: 0.01)
        XCTAssertLessThan(tone.waveform[10], tone.waveform[80])
        tone.title = "Studio test"
        tone.trimStart = 1
        tone.trimEnd = 5
        library.update(tone)
        library.toggleFavorite(tone)
        XCTAssertTrue(library.favoriteProjects.contains { $0.id == tone.id })
        library.duplicate(tone)
        library.searchText = "Studio test"
        XCTAssertGreaterThanOrEqual(library.filteredProjects.count, 2)
        let player = try AVAudioPlayer(contentsOf: tone.sourceURL)
        player.currentTime = tone.trimStart
        XCTAssertTrue(player.play())
        let output = try await AudioRenderService.export(project: tone)
        player.stop()
        library.markExported(projectID: tone.id, exportedURL: output)
        let reopened = try XCTUnwrap(LibraryStore().projects.first { $0.id == tone.id })
        XCTAssertEqual(reopened.clipDuration, 4)
        XCTAssertEqual(try AVAudioPlayer(contentsOf: XCTUnwrap(reopened.exportedURL)).duration, 4, accuracy: 0.1)
    }

    func testNoAdsBeforeConsent() {
        let ads = AdMobManager()
        ads.startIfPossible()
        XCTAssertFalse(ads.canRequestAds)
    }
}
