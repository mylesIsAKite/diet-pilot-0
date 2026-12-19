import { describe, expect, it } from "vitest";
import {
  addPostReply,
  createCommunityPost,
  filterCommunityPosts,
  getSeedCommunityPosts,
  MEDIA_RELEASE_VERSION,
  signMediaRelease,
  togglePostUpvote,
  validateMediaRelease,
  type MediaReleaseSignature,
} from "../community";

const SAMPLE_PHOTO = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("Photo & Marketing Media Release Agreement enforcement", () => {
  it("rejects signing when full name is missing/too short or either consent checkbox is unchecked", () => {
    expect(() =>
      signMediaRelease({
        signerFullName: "A",
        consentedToMarketingUse: true,
        confirmedAdultAndOwnership: true,
      })
    ).toThrow(/at least 2 characters/i);

    expect(() =>
      signMediaRelease({
        signerFullName: "Myles Hoersch",
        consentedToMarketingUse: false,
        confirmedAdultAndOwnership: true,
      })
    ).toThrow(/consent/i);

    expect(() =>
      signMediaRelease({
        signerFullName: "Myles Hoersch",
        consentedToMarketingUse: true,
        confirmedAdultAndOwnership: false,
      })
    ).toThrow(/18+/i);
  });

  it("blocks photo posts when mediaRelease is missing or invalid", () => {
    expect(() =>
      createCommunityPost({
        kind: "progress",
        body: "Week 4 check-in with progress photo!",
        photoDataUrl: SAMPLE_PHOTO,
        mediaRelease: null,
      })
    ).toThrow(MEDIA_RELEASE_VERSION);

    const invalidRelease: MediaReleaseSignature = {
      version: MEDIA_RELEASE_VERSION,
      signerFullName: "Myles Hoersch",
      consentedToMarketingUse: false,
      confirmedAdultAndOwnership: true,
      signedAtIso: "2026-12-19T20:00:00.000Z",
    };
    expect(validateMediaRelease(invalidRelease).valid).toBe(false);

    expect(() =>
      createCommunityPost({
        kind: "progress",
        body: "Trying to upload without consent",
        photoDataUrl: SAMPLE_PHOTO,
        mediaRelease: invalidRelease,
      })
    ).toThrow(/Media Release Agreement/i);
  });

  it("records a valid signed media release and attaches it to published photo posts", () => {
    const fixedDate = new Date("2026-12-19T20:30:00.000Z");
    const signed = signMediaRelease({
      signerFullName: "  Jordan Rivera  ",
      consentedToMarketingUse: true,
      confirmedAdultAndOwnership: true,
      now: fixedDate,
    });

    expect(signed.version).toBe(MEDIA_RELEASE_VERSION);
    expect(signed.signerFullName).toBe("Jordan Rivera");
    expect(signed.signedAtIso).toBe("2026-12-19T20:30:00.000Z");
    expect(validateMediaRelease(signed).valid).toBe(true);

    const post = createCommunityPost({
      kind: "progress",
      authorHandle: "jordan_r",
      weekNumber: 8,
      goalTag: "Lean",
      body: "Down 10 lbs with automatic weekly Instacart delivery!",
      photoDataUrl: SAMPLE_PHOTO,
      mediaRelease: signed,
      now: fixedDate,
    });

    expect(post.authorHandle).toBe("@jordan_r");
    expect(post.photoDataUrl).toBe(SAMPLE_PHOTO);
    expect(post.mediaRelease).toEqual(signed);
    expect(post.weekNumber).toBe(8);
  });
});

describe("Community posts, filtering, upvotes, and replies", () => {
  it("allows text-only progress updates and questions without a media release", () => {
    const question = createCommunityPost({
      kind: "question",
      authorHandle: "@alex_b",
      topic: "Nutrition",
      title: "Best high-protein sauce for chicken bowls?",
      body: "Looking for low-cal sauce ideas that work with Beginner prep.",
    });

    expect(question.kind).toBe("question");
    expect(question.topic).toBe("Nutrition");
    expect(question.mediaRelease).toBeUndefined();
  });

  it("filters by all, progress, and question accurately", () => {
    const seeds = getSeedCommunityPosts();
    const all = filterCommunityPosts(seeds, "all");
    const progress = filterCommunityPosts(seeds, "progress");
    const questions = filterCommunityPosts(seeds, "question");

    expect(all.length).toBe(seeds.length);
    expect(progress.every((p) => p.kind === "progress")).toBe(true);
    expect(questions.every((p) => p.kind === "question")).toBe(true);
    expect(progress.length + questions.length).toBe(all.length);
  });

  it("toggles upvotes and appends inline replies cleanly", () => {
    const seeds = getSeedCommunityPosts();
    const targetId = seeds[0].id;
    const initialVotes = seeds[0].upvotes;

    const upvoted = togglePostUpvote(seeds, targetId);
    expect(upvoted[0].upvotes).toBe(initialVotes + 1);
    expect(upvoted[0].upvotedByMe).toBe(true);

    const toggledBack = togglePostUpvote(upvoted, targetId);
    expect(toggledBack[0].upvotes).toBe(initialVotes);
    expect(toggledBack[0].upvotedByMe).toBe(false);

    const withReply = addPostReply(toggledBack, targetId, {
      authorHandle: "coach_m",
      body: "Awesome consistency — keep rolling!",
    });
    expect(withReply[0].replies.length).toBe(seeds[0].replies.length + 1);
    expect(withReply[0].replies[withReply[0].replies.length - 1].authorHandle).toBe(
      "@coach_m"
    );
  });
});
