import {
  ArrowUp,
  Camera,
  Check,
  FileCheck2,
  HelpCircle,
  MessageSquare,
  Send,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  addPostReply,
  createCommunityPost,
  filterCommunityPosts,
  loadCommunityState,
  MEDIA_RELEASE_FULL_TEXT,
  MEDIA_RELEASE_SUMMARY,
  MEDIA_RELEASE_VERSION,
  saveCommunityState,
  signMediaRelease,
  togglePostUpvote,
  validateMediaRelease,
  type CommunityFilter,
  type CommunityPost,
  type CommunityPostKind,
  type MediaReleaseSignature,
  type QuestionTopic,
} from "../lib/community";

const QUESTION_TOPICS: QuestionTopic[] = [
  "Nutrition",
  "Training",
  "Delivery",
  "Beginner",
];

const GOAL_TAGS = ["Lean", "Athletic", "Muscular", "Strength", "Beginner"];

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export interface CommunityPrefillDraft {
  body: string;
  photoDataUrl?: string;
  photoFileName?: string;
}

interface CommunityViewProps {
  prefillDraft?: CommunityPrefillDraft | null;
  onConsumePrefill?: () => void;
}

export function CommunityView({
  prefillDraft,
  onConsumePrefill,
}: CommunityViewProps = {}) {
  const [initial] = useState(() => loadCommunityState());
  const [posts, setPosts] = useState<CommunityPost[]>(initial.posts);
  const [mediaRelease, setMediaRelease] = useState<MediaReleaseSignature | null>(
    initial.mediaRelease
  );

  // Feed filter
  const [filter, setFilter] = useState<CommunityFilter>("all");

  // Composer state
  const [composerKind, setComposerKind] = useState<CommunityPostKind>("progress");
  const [handleInput, setHandleInput] = useState("@myles_pilot");
  const [questionTitle, setQuestionTitle] = useState("");
  const [questionTopic, setQuestionTopic] = useState<QuestionTopic>("Nutrition");
  const [bodyInput, setBodyInput] = useState("");
  const [weekNumberInput, setWeekNumberInput] = useState("4");
  const [goalTagInput, setGoalTagInput] = useState("Lean");
  const [photoDataUrl, setPhotoDataUrl] = useState<string>("");
  const [photoFileName, setPhotoFileName] = useState<string>("");
  const [composerError, setComposerError] = useState<string | null>(null);
  const [composerSuccess, setComposerSuccess] = useState<string | null>(null);

  // Inline replies
  const [openReplyPostId, setOpenReplyPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!prefillDraft) return;
    setComposerKind("progress");
    setBodyInput(prefillDraft.body);
    if (prefillDraft.photoDataUrl) {
      setPhotoDataUrl(prefillDraft.photoDataUrl);
      setPhotoFileName(prefillDraft.photoFileName || "progress-photo.jpg");
    }
    setComposerError(null);
    setComposerSuccess(
      prefillDraft.photoDataUrl
        ? "Milestone loaded from Progress Tracker. Sign the Media Release Agreement if needed before publishing."
        : "Milestone loaded from Progress Tracker."
    );
    onConsumePrefill?.();
  }, [prefillDraft, onConsumePrefill]);

  // Media Release Agreement Modal state
  const [showReleaseModal, setShowReleaseModal] = useState(false);
  const [signerName, setSignerName] = useState(
    initial.mediaRelease?.signerFullName ?? ""
  );
  const [consentMarketing, setConsentMarketing] = useState(
    initial.mediaRelease?.consentedToMarketingUse ?? false
  );
  const [confirmAdultOwner, setConfirmAdultOwner] = useState(
    initial.mediaRelease?.confirmedAdultAndOwnership ?? false
  );
  const [releaseError, setReleaseError] = useState<string | null>(null);

  useEffect(() => {
    saveCommunityState({ posts, mediaRelease });
  }, [posts, mediaRelease]);

  const releaseStatus = useMemo(
    () => validateMediaRelease(mediaRelease),
    [mediaRelease]
  );

  const filteredPosts = useMemo(
    () => filterCommunityPosts(posts, filter),
    [posts, filter]
  );

  const hasPhotoAttached = photoDataUrl.length > 0;
  const photoBlockedByRelease =
    composerKind === "progress" && hasPhotoAttached && !releaseStatus.valid;

  const handlePhotoSelect = (e: ChangeEvent<HTMLInputElement>) => {
    setComposerError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setComposerError("Please select an image file (PNG, JPG, WEBP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoDataUrl(reader.result);
        setPhotoFileName(file.name);
        if (!releaseStatus.valid) {
          setShowReleaseModal(true);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSignRelease = (e: FormEvent) => {
    e.preventDefault();
    setReleaseError(null);
    try {
      const signed = signMediaRelease({
        signerFullName: signerName,
        consentedToMarketingUse: consentMarketing,
        confirmedAdultAndOwnership: confirmAdultOwner,
      });
      setMediaRelease(signed);
      setShowReleaseModal(false);
      setComposerError(null);
    } catch (err) {
      setReleaseError(
        err instanceof Error ? err.message : "Could not sign release agreement."
      );
    }
  };

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    setComposerError(null);
    setComposerSuccess(null);

    if (photoBlockedByRelease) {
      setShowReleaseModal(true);
      setComposerError(
        `Sign the Photo & Marketing Media Release Agreement (${MEDIA_RELEASE_VERSION}) to publish a post with a photo.`
      );
      return;
    }

    try {
      const created = createCommunityPost({
        kind: composerKind,
        authorHandle: handleInput,
        title: composerKind === "question" ? questionTitle : undefined,
        body: bodyInput,
        weekNumber:
          composerKind === "progress" && weekNumberInput
            ? Number(weekNumberInput)
            : undefined,
        goalTag: composerKind === "progress" ? goalTagInput : undefined,
        topic: composerKind === "question" ? questionTopic : undefined,
        photoDataUrl:
          composerKind === "progress" && hasPhotoAttached
            ? photoDataUrl
            : undefined,
        photoAlt:
          composerKind === "progress" && hasPhotoAttached
            ? `Progress photo (${photoFileName || "upload"})`
            : undefined,
        mediaRelease: hasPhotoAttached ? mediaRelease : null,
      });

      setPosts((prev) => [created, ...prev]);
      setBodyInput("");
      setQuestionTitle("");
      setPhotoDataUrl("");
      setPhotoFileName("");
      setComposerSuccess(
        created.photoDataUrl
          ? "Progress update published with signed Media Release metadata attached."
          : composerKind === "progress"
          ? "Progress update published to the Community feed."
          : "Question posted to the Community feed."
      );
    } catch (err) {
      setComposerError(
        err instanceof Error ? err.message : "Unable to publish post."
      );
    }
  };

  const handleReplySubmit = (postId: string, e: FormEvent) => {
    e.preventDefault();
    const draft = replyDrafts[postId] ?? "";
    if (draft.trim().length < 2) return;
    setPosts((prev) =>
      addPostReply(prev, postId, {
        authorHandle: handleInput,
        body: draft,
      })
    );
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
  };

  return (
    <div className="panel community-panel">
      {/* Community Header & Media Release Status */}
      <div className="panel-header">
        <div className="panel-title">
          <Users size={16} />
          <span>Diet Pilot 0 Community · Progress &amp; Q&amp;A</span>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {releaseStatus.valid && mediaRelease ? (
            <button
              type="button"
              className="media-release-pill signed"
              onClick={() => setShowReleaseModal(true)}
            >
              <FileCheck2 size={13} />
              <span>
                Media Release Signed · {mediaRelease.signerFullName} (
                {formatShortDate(mediaRelease.signedAtIso)})
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowReleaseModal(true)}
            >
              <ShieldCheck size={13} />
              Media Release Status: Unsigned
            </button>
          )}
        </div>
      </div>

      {/* Post Composer */}
      <form className="community-composer" onSubmit={handlePublish}>
        <div className="community-composer-top">
          <div className="community-mode-tabs" role="tablist" aria-label="Post type">
            <button
              type="button"
              role="tab"
              aria-selected={composerKind === "progress"}
              className={`community-mode-btn ${composerKind === "progress" ? "active" : ""}`}
              onClick={() => {
                setComposerKind("progress");
                setComposerError(null);
              }}
            >
              <TrendingUp size={13} />
              Progress Update
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={composerKind === "question"}
              className={`community-mode-btn ${composerKind === "question" ? "active" : ""}`}
              onClick={() => {
                setComposerKind("question");
                setComposerError(null);
              }}
            >
              <HelpCircle size={13} />
              Ask a Question
            </button>
          </div>

          <label className="community-handle-field">
            <span className="mono">Handle</span>
            <input
              type="text"
              className="input community-handle-input"
              value={handleInput}
              onChange={(e) => setHandleInput(e.target.value)}
              placeholder="@your_handle"
            />
          </label>
        </div>

        {composerKind === "progress" ? (
          <>
            <div className="community-meta-row">
              <label className="community-inline-field">
                <span className="mono">Week # (Optional)</span>
                <input
                  type="number"
                  min={1}
                  max={260}
                  className="input"
                  value={weekNumberInput}
                  onChange={(e) => setWeekNumberInput(e.target.value)}
                />
              </label>
              <div className="community-inline-field" style={{ flex: 2 }}>
                <span className="mono">Goal Tag</span>
                <div className="community-tag-row">
                  {GOAL_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`chip ${goalTagInput === tag ? "selected" : ""}`}
                      onClick={() => setGoalTagInput(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <textarea
              className="input community-textarea"
              rows={3}
              placeholder="Share a win, weight milestone, favorite Eating System combo, or weekly consistency update..."
              value={bodyInput}
              onChange={(e) => setBodyInput(e.target.value)}
            />

            {/* Client-Side Photo Upload + Mandatory Media Release Gate */}
            <div className="community-photo-bar">
              <label className="btn btn-secondary btn-sm community-upload-label">
                <Camera size={14} />
                <span>{hasPhotoAttached ? "Change Progress Photo" : "Upload Progress Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  style={{ display: "none" }}
                />
              </label>

              {hasPhotoAttached && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setPhotoDataUrl("");
                    setPhotoFileName("");
                    setComposerError(null);
                  }}
                >
                  <Trash2 size={13} />
                  Remove Photo
                </button>
              )}

              <span className="mono" style={{ fontSize: "0.68rem", color: "#3A3A3A" }}>
                Photo Posts Require Signed Media Release ({MEDIA_RELEASE_VERSION})
              </span>
            </div>

            {hasPhotoAttached && (
              <div className="community-photo-preview-card">
                <img
                  src={photoDataUrl}
                  alt="Progress upload preview"
                  className="community-photo-preview"
                />
                <div className="community-photo-preview-info">
                  <div className="mono" style={{ fontSize: "0.74rem", color: "#000000" }}>
                    Attached: {photoFileName || "progress-photo.jpg"}
                  </div>
                  {releaseStatus.valid && mediaRelease ? (
                    <div className="media-release-pill signed" style={{ alignSelf: "flex-start" }}>
                      <Check size={12} />
                      <span>
                        Media Release Signed by {mediaRelease.signerFullName}
                      </span>
                    </div>
                  ) : (
                    <div className="community-release-gate">
                      <p>
                        <strong>Signature Required:</strong> Before publishing a progress photo, sign our Photo &amp; Marketing Media Release Agreement allowing Diet Pilot Ø to feature your photo in ads &amp; marketing.
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setShowReleaseModal(true)}
                      >
                        <ShieldCheck size={14} />
                        Review &amp; sign media release
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="community-inline-field">
              <span className="mono">Topic</span>
              <div className="community-tag-row">
                {QUESTION_TOPICS.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    className={`chip ${questionTopic === topic ? "selected" : ""}`}
                    onClick={() => setQuestionTopic(topic)}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              className="input"
              placeholder="Question title (e.g., Best high-protein sauce combo for keto bowls?)"
              value={questionTitle}
              onChange={(e) => setQuestionTitle(e.target.value)}
            />

            <textarea
              className="input community-textarea"
              rows={3}
              placeholder="Add details about your goal, pace, workout schedule, or Instacart/DoorDash order..."
              value={bodyInput}
              onChange={(e) => setBodyInput(e.target.value)}
            />
          </>
        )}

        {composerError && (
          <div className="community-alert error" role="alert">
            {composerError}
          </div>
        )}
        {composerSuccess && (
          <div className="community-alert success" role="status">
            {composerSuccess}
          </div>
        )}

        <div className="community-composer-footer">
          <span className="mono" style={{ fontSize: "0.7rem", color: "#3A3A3A" }}>
            {photoBlockedByRelease
              ? "Publishing Locked Until Media Release Is Signed"
              : "Posts, Replies & Release Status Save Locally"}
          </span>

          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={photoBlockedByRelease}
          >
            <Send size={13} />
            {composerKind === "progress" ? "Publish Progress" : "Post Question"}
          </button>
        </div>
      </form>

      {/* Feed Filters */}
      <div className="community-filter-bar">
        {(
          [
            { id: "all", label: `All (${posts.length})` },
            {
              id: "progress",
              label: `Progress (${posts.filter((p) => p.kind === "progress").length})`,
            },
            {
              id: "question",
              label: `Questions (${posts.filter((p) => p.kind === "question").length})`,
            },
          ] as { id: CommunityFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tier-pill ${filter === tab.id ? "active" : ""}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Community Feed */}
      <div className="community-feed">
        {filteredPosts.map((post) => {
          const repliesOpen = openReplyPostId === post.id;
          return (
            <article key={post.id} className="community-post-card">
              <div className="community-post-header">
                <div className="community-post-badges">
                  <span className="badge badge-solid">
                    {post.kind === "progress" ? "Progress" : "Question"}
                  </span>
                  {post.weekNumber && (
                    <span className="badge">Week {post.weekNumber}</span>
                  )}
                  {post.goalTag && (
                    <span className="badge">{post.goalTag}</span>
                  )}
                  {post.topic && (
                    <span className="badge">{post.topic}</span>
                  )}
                </div>

                <span className="mono community-post-meta">
                  {post.authorHandle} · {formatShortDate(post.createdAtIso)}
                </span>
              </div>

              {post.title && (
                <h3 className="display community-post-title">{post.title}</h3>
              )}

              <p className="community-post-body">{post.body}</p>

              {post.photoDataUrl && (
                <div className="community-post-media">
                  <img
                    src={post.photoDataUrl}
                    alt={post.photoAlt || "Member progress photo"}
                    className="community-post-photo"
                  />
                  {post.mediaRelease && (
                    <div className="community-post-release-stamp mono">
                      <FileCheck2 size={12} />
                      <span>
                        Media Release Signed ({post.mediaRelease.version}) ·{" "}
                        {post.mediaRelease.signerFullName} ·{" "}
                        {formatDateTime(post.mediaRelease.signedAtIso)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="community-post-actions">
                <button
                  type="button"
                  className={`community-action-btn ${post.upvotedByMe ? "active" : ""}`}
                  onClick={() => setPosts((prev) => togglePostUpvote(prev, post.id))}
                >
                  <ArrowUp size={13} />
                  <span>Support ({post.upvotes})</span>
                </button>

                <button
                  type="button"
                  className={`community-action-btn ${repliesOpen ? "active" : ""}`}
                  onClick={() =>
                    setOpenReplyPostId(repliesOpen ? null : post.id)
                  }
                >
                  <MessageSquare size={13} />
                  <span>Replies ({post.replies.length})</span>
                </button>
              </div>

              {(repliesOpen || post.replies.length > 0) && (
                <div className="community-replies">
                  {post.replies.map((reply) => (
                    <div key={reply.id} className="community-reply-item">
                      <div className="mono community-reply-meta">
                        <strong>{reply.authorHandle}</strong> ·{" "}
                        {formatShortDate(reply.createdAtIso)}
                      </div>
                      <p className="community-reply-body">{reply.body}</p>
                    </div>
                  ))}

                  {repliesOpen && (
                    <form
                      className="community-reply-form"
                      onSubmit={(e) => handleReplySubmit(post.id, e)}
                    >
                      <input
                        type="text"
                        className="input"
                        placeholder="Write an encouraging reply or answer..."
                        value={replyDrafts[post.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                      />
                      <button type="submit" className="btn btn-primary btn-sm">
                        Reply
                      </button>
                    </form>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Mandatory Photo & Marketing Media Release Agreement Modal */}
      {showReleaseModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="media-release-title"
        >
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <div className="mono" style={{ fontSize: "0.68rem", color: "#3A3A3A" }}>
                  Agreement // {MEDIA_RELEASE_VERSION}
                </div>
                <h2 id="media-release-title" className="display" style={{ fontSize: "1.2rem", marginTop: 4 }}>
                  Photo &amp; marketing media release agreement
                </h2>
              </div>
              <button
                type="button"
                className="quiz-icon-btn"
                onClick={() => setShowReleaseModal(false)}
                aria-label="Close modal"
              >
                <X size={15} />
              </button>
            </div>

            {releaseStatus.valid && mediaRelease && (
              <div className="community-alert success" style={{ marginBottom: 14 }}>
                <FileCheck2 size={14} style={{ flexShrink: 0 }} />
                <span>
                  Signed by <strong>{mediaRelease.signerFullName}</strong> On{" "}
                  {formatDateTime(mediaRelease.signedAtIso)} ({mediaRelease.version})
                </span>
              </div>
            )}

            <div className="release-summary-box">
              <div className="mono" style={{ fontSize: "0.7rem", color: "#000000", marginBottom: 6 }}>
                Plain-language Summary
              </div>
              <ul>
                {MEDIA_RELEASE_SUMMARY.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="release-full-scroll" tabIndex={0}>
              <pre>{MEDIA_RELEASE_FULL_TEXT}</pre>
            </div>

            <form className="release-form" onSubmit={handleSignRelease}>
              <label className="release-checkbox-row">
                <input
                  type="checkbox"
                  checked={consentMarketing}
                  onChange={(e) => setConsentMarketing(e.target.checked)}
                />
                <span>
                  I have read and explicitly consent to the{" "}
                  <strong>Photo &amp; Marketing Media Release Agreement ({MEDIA_RELEASE_VERSION})</strong>,
                  granting Diet Pilot Ø permission to use my uploaded progress photos, captions, and testimonials in paid ads, social media, website, app store listings, and promotional materials without compensation.
                </span>
              </label>

              <label className="release-checkbox-row">
                <input
                  type="checkbox"
                  checked={confirmAdultOwner}
                  onChange={(e) => setConfirmAdultOwner(e.target.checked)}
                />
                <span>
                  I confirm that I am at least <strong>18 years old</strong> and own all rights to any photo(s) I upload.
                </span>
              </label>

              <label className="quiz-number-field">
                <span>Typed Full Legal Name (E-signature)</span>
                <input
                  type="text"
                  placeholder="Type your full name to sign..."
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  required
                />
              </label>

              {releaseError && (
                <div className="community-alert error" role="alert">
                  {releaseError}
                </div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowReleaseModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={
                    !consentMarketing ||
                    !confirmAdultOwner ||
                    signerName.trim().length < 2
                  }
                >
                  <ShieldCheck size={14} />
                  {releaseStatus.valid ? "Update E-signature" : "Sign Media Release"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
