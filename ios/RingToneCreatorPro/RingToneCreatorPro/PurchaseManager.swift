import Foundation
import StoreKit

enum PurchaseResultState: Equatable {
    case success
    case cancelled
    case pending
    case failed(String)
}

@MainActor
@Observable
final class PurchaseManager {
    var products: [Product] = []
    var entitledProductIDs: Set<String> = []
    var isLoading = false
    private(set) var isTransacting = false
    private var generation = 0
    var message: String?

    @ObservationIgnored private var updatesTask: Task<Void, Never>?

    var hasUnlimited: Bool {
        entitledProductIDs.contains(AppConfig.unlimitedProductID)
    }

    var displayPrice: String {
        products.first(where: { $0.id == AppConfig.unlimitedProductID })?.displayPrice ?? "$0.99"
    }

    func configure() async {
        if updatesTask == nil {
            updatesTask = Task { [weak self] in
                for await result in Transaction.updates {
                    await self?.handle(transactionResult: result)
                }
            }
        }

        await loadProducts()
        await refreshEntitlements()
    }

    func loadProducts() async {
        guard !isLoading else { return }
        isLoading = true
        defer { isLoading = false }

        do {
            products = try await Product.products(for: [AppConfig.unlimitedProductID])
            if products.isEmpty {
                message = "The unlimited subscription is not available yet. Confirm the product ID in App Store Connect."
            }
        } catch {
            message = "Unable to load subscription products."
        }
    }

    func purchaseUnlimited() async -> PurchaseResultState {
        guard !isTransacting else { return .pending }
        isTransacting = true
        defer { isTransacting = false }
        if products.isEmpty {
            await loadProducts()
        }

        guard let product = products.first(where: { $0.id == AppConfig.unlimitedProductID }) else {
            let text = "The unlimited subscription is not available yet."
            message = text
            return .failed(text)
        }

        do {
            let result = try await product.purchase()
            switch result {
            case .success(let verification):
                let transaction = try checkVerified(verification)
                await transaction.finish()
                await refreshEntitlements()
                guard hasUnlimited else {
                    message = "Waiting for subscription confirmation."
                    return .pending
                }
                message = "Unlimited exports are active."
                return .success
            case .userCancelled:
                message = nil
                return .cancelled
            case .pending:
                message = "Purchase approval is pending."
                return .pending
            @unknown default:
                let text = "Purchase could not be completed."
                message = text
                return .failed(text)
            }
        } catch {
            let text = error.localizedDescription
            message = text
            return .failed(text)
        }
    }

    func restorePurchases() async {
        guard !isTransacting else { return }
        isTransacting = true
        defer { isTransacting = false }
        do {
            await refreshEntitlements()
            if !hasUnlimited {
                try await AppStore.sync()
                await refreshEntitlements()
            }
            message = hasUnlimited ? "Unlimited exports restored." : "No active unlimited subscription was found."
        } catch {
            message = "Restore failed. Please try again."
        }
    }

    func refreshEntitlements() async {
        generation += 1
        let snapshot = generation
        var activeIDs = Set<String>()
        for await result in Transaction.currentEntitlements {
            guard let transaction = try? checkVerified(result) else { continue }
            activeIDs.insert(transaction.productID)
        }
        guard snapshot == generation else { return }
        entitledProductIDs = activeIDs
    }

    private func handle(transactionResult: VerificationResult<Transaction>) async {
        guard let transaction = try? checkVerified(transactionResult) else {
            message = "The App Store could not verify that transaction."
            return
        }
        await refreshEntitlements()
        if transaction.productID == AppConfig.unlimitedProductID {
            message = hasUnlimited ? "Unlimited exports are active." : "Unlimited is no longer active."
        }
        await transaction.finish()
    }

    private func checkVerified<T>(_ result: VerificationResult<T>) throws -> T {
        switch result {
        case .verified(let value):
            return value
        case .unverified:
            throw StoreKitError.notAvailableInStorefront
        }
    }
}
