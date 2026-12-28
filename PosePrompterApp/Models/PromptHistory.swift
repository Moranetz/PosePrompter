import Foundation
import SwiftData

@Model
final class PromptHistory {
    var promptText: String
    var selectionsSnapshot: [String: Int]
    var timestamp: Date
    var isFavorited: Bool

    init(promptText: String, selectionsSnapshot: [String: Int], timestamp: Date = .now, isFavorited: Bool = false) {
        self.promptText = promptText
        self.selectionsSnapshot = selectionsSnapshot
        self.timestamp = timestamp
        self.isFavorited = isFavorited
    }
}

extension PromptHistory {
    /// Adds a copied prompt, unless it is the one copied last.
    static func add(_ text: String, snapshot: [String: Int], to context: ModelContext) {
        var newest = FetchDescriptor<PromptHistory>(sortBy: [SortDescriptor(\.timestamp, order: .reverse)])
        newest.fetchLimit = 1
        if let last = try? context.fetch(newest).first, last.promptText == text {
            last.timestamp = .now
            return
        }
        context.insert(PromptHistory(promptText: text, selectionsSnapshot: snapshot))
    }
}
