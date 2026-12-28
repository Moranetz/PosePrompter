import SwiftUI
import SwiftData

// MARK: - Seen Posts Tracker

final class SeenPostsTracker: ObservableObject {
    private let key = "PosePrompter_SeenPostIDs"
    @Published private(set) var seenIDs: Set<String>

    init() {
        let stored = UserDefaults.standard.stringArray(forKey: key) ?? []
        seenIDs = Set(stored)
    }

    func markSeen(_ postID: String) {
        guard seenIDs.insert(postID).inserted else { return }
        UserDefaults.standard.set(Array(seenIDs), forKey: key)
    }

    func hasSeen(_ postID: String) -> Bool {
        seenIDs.contains(postID)
    }

    var unseenCount: Int {
        DiscoverPost.samples.count - seenIDs.count
    }
}

// MARK: - Favorites

/// The prompts this person hearted, kept on this phone. Nobody else sees or adds to them.
final class LikesManager: ObservableObject {
    private let likesKey = "PosePrompter_UserLikes"
    @Published private(set) var likedIDs: Set<String>

    init() {
        likedIDs = Set(UserDefaults.standard.stringArray(forKey: likesKey) ?? [])
        // Earlier versions stored made-up like counts here.
        UserDefaults.standard.removeObject(forKey: "PosePrompter_LikeCounts")
    }

    func toggleLike(_ postID: String) {
        if likedIDs.remove(postID) == nil { likedIDs.insert(postID) }
        UserDefaults.standard.set(Array(likedIDs), forKey: likesKey)
    }

    func isLiked(_ postID: String) -> Bool { likedIDs.contains(postID) }
}

// MARK: - Prompt tile

/// Drawn, because no picture has been made from these prompts yet. The feed used to show random
/// stock photos beside them, which looked like results.
struct PromptTile: View {
    let title: String
    var size: CGFloat = 19

    private static let grounds: [(UInt32, UInt32)] = [
        (0xC1440E, 0x6E1F0A), (0x9C2F5B, 0x4A1233), (0x2A5A7A, 0x12303F), (0x1B6B4F, 0x0C3A2B),
        (0x7A3E9D, 0x371A52), (0xA8620B, 0x57300A), (0x34509E, 0x17244F), (0x8F2D2D, 0x431010),
    ]

    private static func color(_ hex: UInt32) -> Color {
        Color(red: Double(hex >> 16 & 0xFF) / 255, green: Double(hex >> 8 & 0xFF) / 255, blue: Double(hex & 0xFF) / 255)
    }

    var body: some View {
        // Same title, same colour, every time.
        let pick = Self.grounds[title.unicodeScalars.reduce(0) { $0 &+ Int($1.value) } % Self.grounds.count]
        ZStack(alignment: .topLeading) {
            LinearGradient(colors: [Self.color(pick.0), Self.color(pick.1)], startPoint: .topLeading, endPoint: .bottomTrailing)
            Text(title)
                .font(.system(size: size, weight: .semibold, design: .serif))
                .foregroundStyle(.white)
                .multilineTextAlignment(.leading)
                .minimumScaleFactor(0.7)
                .padding(14)
        }
    }
}

struct DiscoverView: View {
    @Environment(PromptState.self) private var state
    @Environment(\.modelContext) private var modelContext
    @StateObject private var seenTracker = SeenPostsTracker()
    @StateObject private var likesManager = LikesManager()
    @State private var selectedPost: DiscoverPost?
    @State private var copiedPostId: String?
    @State private var searchText = ""
    @State private var selectedTag: String?

    private var allTags: [String] {
        var seen = Set<String>()
        var result: [String] = []
        for post in DiscoverPost.samples {
            for tag in post.tags {
                if seen.insert(tag).inserted {
                    result.append(tag)
                }
            }
        }
        return result
    }

    private var filteredPosts: [DiscoverPost] {
        var posts = DiscoverPost.samples
        if let tag = selectedTag {
            posts = posts.filter { $0.tags.contains(tag) }
        }
        if !searchText.isEmpty {
            let query = searchText.lowercased()
            posts = posts.filter {
                $0.title.lowercased().contains(query) ||
                $0.prompt.lowercased().contains(query) ||
                $0.tags.contains(where: { $0.lowercased().contains(query) })
            }
        }
        // Hearted first when looking for something, unseen first when browsing.
        let isSearching = !searchText.isEmpty || selectedTag != nil
        let first: (DiscoverPost) -> Bool = isSearching
            ? { self.likesManager.isLiked($0.id) }
            : { !self.seenTracker.hasSeen($0.id) }
        posts = posts.filter(first) + posts.filter { !first($0) }
        return posts
    }

    private var leftColumnPosts: [DiscoverPost] {
        filteredPosts.enumerated().compactMap { $0.offset % 2 == 0 ? $0.element : nil }
    }

    private var rightColumnPosts: [DiscoverPost] {
        filteredPosts.enumerated().compactMap { $0.offset % 2 == 1 ? $0.element : nil }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                Theme.backgroundGradient.ignoresSafeArea()

                ScrollView {
                    VStack(spacing: 16) {
                        tagFilterBar
                        masonryGrid
                    }
                    .padding(.horizontal, 10)
                    .padding(.bottom, 40)
                }
            }
            .navigationTitle("Discover")
            .navigationBarTitleDisplayMode(.large)
            .toolbarColorScheme(.dark, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    if seenTracker.unseenCount > 0 {
                        Text("\(seenTracker.unseenCount) new")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Theme.selectedAccent)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 3)
                            .background(Theme.selectedAccent.opacity(0.15), in: Capsule())
                    }
                }
            }
            .searchable(text: $searchText, prompt: "Search prompts...")
            .sheet(item: $selectedPost) { post in
                DiscoverDetailSheet(post: post, likesManager: likesManager)
                    .environment(state)
            }
        }
    }

    // MARK: - Tag Filter Bar

    private var tagFilterBar: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                tagChip(nil, label: "All")
                ForEach(allTags, id: \.self) { tag in
                    tagChip(tag, label: tag)
                }
            }
            .padding(.horizontal, 6)
        }
    }

    private func tagChip(_ tag: String?, label: String) -> some View {
        let isActive = selectedTag == tag
        return Button {
            withAnimation(.spring(response: 0.25, dampingFraction: 0.8)) {
                selectedTag = tag
            }
            HapticManager.light()
        } label: {
            Text(label)
                .font(.caption.weight(isActive ? .semibold : .regular))
                .foregroundStyle(isActive ? .white : .white.opacity(0.55))
                .padding(.horizontal, 14)
                .padding(.vertical, 8)
                .background(
                    Capsule()
                        .fill(isActive ? Theme.selectedAccent.opacity(0.3) : Color.white.opacity(0.06))
                )
                .overlay(
                    Capsule()
                        .stroke(isActive ? Theme.selectedAccent.opacity(0.5) : Color.white.opacity(0.08), lineWidth: 1)
                )
        }
        .buttonStyle(.plain)
    }

    // MARK: - Masonry Grid

    private var masonryGrid: some View {
        HStack(alignment: .top, spacing: 10) {
            LazyVStack(spacing: 10) {
                ForEach(leftColumnPosts) { post in
                    DiscoverCard(
                        post: post,
                        isCopied: copiedPostId == post.id,
                        isSeen: seenTracker.hasSeen(post.id),
                        isLiked: likesManager.isLiked(post.id),
                        onTap: {
                            seenTracker.markSeen(post.id)
                            selectedPost = post
                        },
                        onCopy: { copyPrompt(post) },
                        onLike: {
                            likesManager.toggleLike(post.id)
                            HapticManager.light()
                        }
                    )
                }
            }
            LazyVStack(spacing: 10) {
                ForEach(rightColumnPosts) { post in
                    DiscoverCard(
                        post: post,
                        isCopied: copiedPostId == post.id,
                        isSeen: seenTracker.hasSeen(post.id),
                        isLiked: likesManager.isLiked(post.id),
                        onTap: {
                            seenTracker.markSeen(post.id)
                            selectedPost = post
                        },
                        onCopy: { copyPrompt(post) },
                        onLike: {
                            likesManager.toggleLike(post.id)
                            HapticManager.light()
                        }
                    )
                }
            }
        }
    }

    private func copyPrompt(_ post: DiscoverPost) {
        UIPasteboard.general.string = post.prompt
        copiedPostId = post.id
        HapticManager.success()

        let entry = PromptHistory(
            promptText: post.prompt,
            selectionsSnapshot: [:]
        )
        modelContext.insert(entry)

        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            if copiedPostId == post.id { copiedPostId = nil }
        }
    }
}

// MARK: - Discover Card

struct DiscoverCard: View {
    let post: DiscoverPost
    let isCopied: Bool
    let isSeen: Bool
    let isLiked: Bool
    let onTap: () -> Void
    let onCopy: () -> Void
    let onLike: () -> Void

    var body: some View {
        Button {
            onTap()
        } label: {
            VStack(alignment: .leading, spacing: 0) {
                ZStack(alignment: .bottomLeading) {
                    PromptTile(title: post.title)
                        .aspectRatio(1 / max(0.8, post.aspectRatio * 0.7), contentMode: .fit)
                        .opacity(isSeen ? 0.7 : 1.0)

                    HStack(spacing: 4) {
                        ForEach(post.tags.prefix(2), id: \.self) { tag in
                            Text(tag)
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundStyle(.white.opacity(0.9))
                                .padding(.horizontal, 6)
                                .padding(.vertical, 3)
                                .background(.ultraThinMaterial.opacity(0.7), in: Capsule())
                        }
                    }
                    .padding(10)
                }
                .clipShape(UnevenRoundedRectangle(topLeadingRadius: 14, bottomLeadingRadius: 0, bottomTrailingRadius: 0, topTrailingRadius: 14))

                VStack(alignment: .leading, spacing: 6) {
                    Text(post.prompt)
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.7))
                        .lineLimit(3)
                        .multilineTextAlignment(.leading)

                    HStack(spacing: 6) {
                        Button {
                            onLike()
                        } label: {
                            Image(systemName: isLiked ? "heart.fill" : "heart")
                                .font(.caption)
                                .foregroundStyle(isLiked ? .red : .white.opacity(0.6))
                                .frame(width: 28, height: 28)
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(isLiked ? "Remove from favorites" : "Add to favorites")

                        Spacer()

                        Button {
                            onCopy()
                        } label: {
                            Image(systemName: isCopied ? "checkmark" : "doc.on.doc")
                                .font(.caption2)
                                .foregroundStyle(isCopied ? .green : .white.opacity(0.4))
                                .frame(width: 28, height: 28)
                                .background(Color.white.opacity(0.06), in: Circle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(isCopied ? "Copied" : "Copy prompt")
                    }
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 10)
            }
            .background(
                RoundedRectangle(cornerRadius: 14)
                    .fill(Theme.cardBackground)
                    .overlay(
                        RoundedRectangle(cornerRadius: 14)
                            .stroke(Theme.cardBorder, lineWidth: 0.5)
                    )
            )
        }
        .buttonStyle(CardPressStyle())
    }

}

struct CardPressStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.7), value: configuration.isPressed)
    }
}

// MARK: - Detail Sheet

struct DiscoverDetailSheet: View {
    let post: DiscoverPost
    @ObservedObject var likesManager: LikesManager
    @Environment(PromptState.self) private var state
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss
    @State private var copiedFeedback = false
    @State private var heartScale: CGFloat = 1.0

    var body: some View {
        NavigationStack {
            ZStack {
                Theme.backgroundGradient.ignoresSafeArea()

                ScrollView {
                    VStack(spacing: 20) {
                        heroImage
                        VStack(alignment: .leading, spacing: 16) {
                            actionButtons
                            promptSection
                            tagsSection
                            statsSection
                        }
                        .padding(.horizontal)
                    }
                    .padding(.bottom, 40)
                }
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbarColorScheme(.dark, for: .navigationBar)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Close") { dismiss() }
                        .foregroundStyle(.white.opacity(0.7))
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        copyPrompt()
                    } label: {
                        Image(systemName: copiedFeedback ? "checkmark.circle.fill" : "doc.on.doc")
                            .foregroundStyle(copiedFeedback ? .green : .white.opacity(0.7))
                    }
                }
            }
        }
        .presentationDetents([.large])
        .presentationDragIndicator(.visible)
        .presentationCornerRadius(24)
    }

    private var heroImage: some View {
        PromptTile(title: post.title, size: 32)
            .frame(maxWidth: .infinity)
            .frame(height: 200)
            .clipShape(RoundedRectangle(cornerRadius: 20))
            .padding(.horizontal)
            .padding(.top, 8)
    }

    private var actionButtons: some View {
        HStack(spacing: 10) {
            // Use as Template — primary action
            Button {
                state.loadFromPreset(entryIDs: post.entryIDs)
                // Find preset index
                if let idx = DiscoverPost.samples.firstIndex(where: { $0.id == post.id }) {
                    state.currentPresetIndex = idx
                }
                state.navigateToBuilder = true
                dismiss()
                HapticManager.medium()
            } label: {
                Label("Use as Template", systemImage: "wand.and.stars")
                    .font(.subheadline.weight(.semibold))
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .tint(Theme.selectedAccent)
            .controlSize(.regular)

            // Copy
            Button {
                copyPrompt()
            } label: {
                Label(
                    copiedFeedback ? "Copied!" : "Copy",
                    systemImage: copiedFeedback ? "checkmark" : "doc.on.doc"
                )
                .font(.subheadline.weight(.medium))
            }
            .buttonStyle(.bordered)
            .tint(copiedFeedback ? .green : .white.opacity(0.6))
            .controlSize(.regular)

            ShareLink(item: post.prompt) {
                Image(systemName: "square.and.arrow.up")
                    .font(.subheadline.weight(.medium))
                    .frame(width: 44, height: 36)
            }
            .buttonStyle(.bordered)
            .tint(.white.opacity(0.6))
        }
    }

    private var promptSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Image(systemName: "text.quote")
                    .foregroundStyle(Theme.selectedAccent)
                Text("Full Prompt")
                    .font(.headline.weight(.bold))
                    .foregroundStyle(.white)
                Spacer()
                Text("\(post.prompt.split(whereSeparator: \.isWhitespace).count) words")
                    .font(.caption)
                    .foregroundStyle(.white.opacity(0.35))
            }

            Text(post.prompt)
                .font(.callout)
                .foregroundStyle(.white.opacity(0.8))
                .textSelection(.enabled)
                .lineSpacing(4)
        }
        .padding(16)
        .glassCard(cornerRadius: 16)
    }

    private var tagsSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Tags")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.white.opacity(0.6))

            FlowLayout(spacing: 8) {
                ForEach(post.tags, id: \.self) { tag in
                    Text(tag)
                        .font(.caption.weight(.medium))
                        .foregroundStyle(.white.opacity(0.7))
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(Color.white.opacity(0.06), in: Capsule())
                        .overlay(
                            Capsule()
                                .stroke(Color.white.opacity(0.08), lineWidth: 0.5)
                        )
                }
            }
        }
    }

    private var statsSection: some View {
        HStack(spacing: 20) {
            // Tappable like button
            Button {
                withAnimation(.spring(response: 0.3, dampingFraction: 0.5)) {
                    likesManager.toggleLike(post.id)
                    heartScale = 1.3
                }
                HapticManager.light()
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) {
                    withAnimation(.spring(response: 0.2)) {
                        heartScale = 1.0
                    }
                }
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: likesManager.isLiked(post.id) ? "heart.fill" : "heart")
                        .font(.body)
                        .foregroundStyle(likesManager.isLiked(post.id) ? .red : .white.opacity(0.5))
                        .scaleEffect(heartScale)
                    Text(likesManager.isLiked(post.id) ? "In your favorites" : "Add to favorites")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(likesManager.isLiked(post.id) ? .red.opacity(0.8) : .white.opacity(0.5))
                }
            }
            .buttonStyle(.plain)

            Spacer()
        }
        .padding(.horizontal, 4)
    }

    private func copyPrompt() {
        UIPasteboard.general.string = post.prompt
        copiedFeedback = true
        HapticManager.success()

        let entry = PromptHistory(promptText: post.prompt, selectionsSnapshot: [:])
        modelContext.insert(entry)

        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            copiedFeedback = false
        }
    }

}

// MARK: - Flow Layout

struct FlowLayout: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        layout(proposal: proposal, subviews: subviews).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let result = layout(proposal: proposal, subviews: subviews)
        for (index, position) in result.positions.enumerated() {
            subviews[index].place(
                at: CGPoint(x: bounds.minX + position.x, y: bounds.minY + position.y),
                proposal: .unspecified
            )
        }
    }

    private func layout(proposal: ProposedViewSize, subviews: Subviews) -> (size: CGSize, positions: [CGPoint]) {
        let maxWidth = proposal.width ?? .infinity
        var positions: [CGPoint] = []
        var x: CGFloat = 0
        var y: CGFloat = 0
        var rowHeight: CGFloat = 0

        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if x + size.width > maxWidth, x > 0 {
                x = 0
                y += rowHeight + spacing
                rowHeight = 0
            }
            positions.append(CGPoint(x: x, y: y))
            rowHeight = max(rowHeight, size.height)
            x += size.width + spacing
        }

        return (CGSize(width: maxWidth, height: y + rowHeight), positions)
    }
}
