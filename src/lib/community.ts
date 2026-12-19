export const MEDIA_RELEASE_VERSION = "DP0-MEDIA-RELEASE-v1.0" as const;

export const COMMUNITY_STORAGE_KEY = "dp0_community_state_v1";

export type CommunityPostKind = "progress" | "question";
export type CommunityFilter = "all" | CommunityPostKind;
export type QuestionTopic = "Nutrition" | "Training" | "Delivery" | "Beginner";

export interface MediaReleaseSignature {
  version: typeof MEDIA_RELEASE_VERSION;
  signerFullName: string;
  consentedToMarketingUse: boolean;
  confirmedAdultAndOwnership: boolean;
  signedAtIso: string;
}

export interface CommunityReply {
  id: string;
  authorHandle: string;
  body: string;
  createdAtIso: string;
}

export interface CommunityPost {
  id: string;
  kind: CommunityPostKind;
  authorHandle: string;
  createdAtIso: string;
  title?: string;
  body: string;
  weekNumber?: number;
  goalTag?: string;
  topic?: QuestionTopic;
  photoDataUrl?: string;
  photoAlt?: string;
  mediaRelease?: MediaReleaseSignature;
  upvotes: number;
  upvotedByMe?: boolean;
  replies: CommunityReply[];
}

export interface CreateCommunityPostInput {
  kind: CommunityPostKind;
  authorHandle?: string;
  title?: string;
  body: string;
  weekNumber?: number;
  goalTag?: string;
  topic?: QuestionTopic;
  photoDataUrl?: string;
  photoAlt?: string;
  mediaRelease?: MediaReleaseSignature | null;
  now?: Date;
}

export interface CommunityState {
  posts: CommunityPost[];
  mediaRelease: MediaReleaseSignature | null;
}

export const MEDIA_RELEASE_SUMMARY: string[] = [
  "You grant Diet Pilot 0 a non-exclusive, royalty-free, perpetual, worldwide license to use, edit, reproduce, and display your uploaded progress photos, captions, and testimonials.",
  "Approved channels include paid advertisements, social media, the Diet Pilot 0 website, app store listings, and promotional materials, without financial compensation.",
  "You keep ownership of your original photos and confirm you are at least 18 years old with full rights to share any photo you upload.",
  "Signing is only required when publishing a post that includes a photo — text-only progress updates and questions do not require a media release.",
];

export const MEDIA_RELEASE_FULL_TEXT = `DIET PILOT 0 — PHOTO & MARKETING MEDIA RELEASE AGREEMENT (${MEDIA_RELEASE_VERSION})

1. GRANT OF LICENSE
By typing my full legal name below and checking both consent boxes, I hereby grant Diet Pilot 0 ("Company"), its affiliates, licensees, and authorized marketing partners a non-exclusive, royalty-free, fully paid-up, perpetual, irrevocable, worldwide license to use, reproduce, edit, crop, resize, publish, distribute, and publicly display any photographs, images, progress updates, captions, and testimonials ("Submitted Media") that I upload to the Diet Pilot 0 Community.

2. PERMITTED ADVERTISING & PROMOTIONAL USES
I expressly authorize Company to use my Submitted Media in any and all media formats now known or hereafter devised, including without limitation: paid digital and social advertisements (Meta, TikTok, YouTube, X, Google), organic social media accounts, the Diet Pilot 0 website, Apple App Store and Google Play Store listings, email campaigns, landing pages, and other promotional or marketing materials.

3. NO COMPENSATION & WAIVER OF APPROVAL
I understand and agree that I will receive no monetary compensation, royalties, or other payment for Company's use of my Submitted Media, and I waive any right to inspect or approve the finished advertising copy, visual layout, or promotional material in which my Submitted Media appears.

4. REPRESENTATIONS OF AGE & OWNERSHIP
I represent and warrant that: (a) I am at least eighteen (18) years of age; (b) I am the sole owner of all rights in and to the Submitted Media, or I have obtained all necessary permissions from any identifiable person appearing in the photo; and (c) the Submitted Media does not infringe any third-party intellectual property, privacy, or publicity rights.

5. ELECTRONIC SIGNATURE
I agree that my typed full name, checked acknowledgments, and recorded timestamp constitute a legally binding electronic signature for Agreement Version ${MEDIA_RELEASE_VERSION}.`;

export function validateMediaRelease(
  release: MediaReleaseSignature | null | undefined
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!release) {
    return {
      valid: false,
      errors: ["Media Release Agreement has not been signed."],
    };
  }
  if (release.version !== MEDIA_RELEASE_VERSION) {
    errors.push(`Agreement version must be ${MEDIA_RELEASE_VERSION}.`);
  }
  if (!release.signerFullName || release.signerFullName.trim().length < 2) {
    errors.push("Full legal name e-signature must be at least 2 characters.");
  }
  if (!release.consentedToMarketingUse) {
    errors.push("You must consent to the Photo & Marketing Media Release Agreement.");
  }
  if (!release.confirmedAdultAndOwnership) {
    errors.push("You must confirm you are 18+ and own the rights to the photo(s).");
  }
  if (!release.signedAtIso || Number.isNaN(Date.parse(release.signedAtIso))) {
    errors.push("A valid signature timestamp is required.");
  }

  return { valid: errors.length === 0, errors };
}

export function signMediaRelease(input: {
  signerFullName: string;
  consentedToMarketingUse: boolean;
  confirmedAdultAndOwnership: boolean;
  now?: Date;
}): MediaReleaseSignature {
  const candidate: MediaReleaseSignature = {
    version: MEDIA_RELEASE_VERSION,
    signerFullName: input.signerFullName.trim(),
    consentedToMarketingUse: Boolean(input.consentedToMarketingUse),
    confirmedAdultAndOwnership: Boolean(input.confirmedAdultAndOwnership),
    signedAtIso: (input.now ?? new Date()).toISOString(),
  };

  const check = validateMediaRelease(candidate);
  if (!check.valid) {
    throw new Error(check.errors.join(" "));
  }

  return candidate;
}

export function normalizeHandle(raw?: string): string {
  const cleaned = (raw ?? "")
    .trim()
    .replace(/^@+/, "")
    .replace(/[^a-zA-Z0-9_.-]/g, "");
  return cleaned.length > 0 ? `@${cleaned}` : "@pilot_member";
}

export function createCommunityPost(
  input: CreateCommunityPostInput
): CommunityPost {
  const body = input.body.trim();
  if (body.length < 3) {
    throw new Error("Post body must be at least 3 characters.");
  }

  const title = input.title?.trim();
  if (input.kind === "question" && (!title || title.length < 3)) {
    throw new Error("Questions must include a title of at least 3 characters.");
  }

  const hasPhoto = Boolean(input.photoDataUrl && input.photoDataUrl.trim().length > 0);
  let verifiedRelease: MediaReleaseSignature | undefined;

  if (hasPhoto) {
    const check = validateMediaRelease(input.mediaRelease);
    if (!check.valid || !input.mediaRelease) {
      throw new Error(
        `A signed Photo & Marketing Media Release Agreement (${MEDIA_RELEASE_VERSION}) is required before publishing any post with a photo. ${check.errors.join(" ")}`
      );
    }
    verifiedRelease = { ...input.mediaRelease };
  }

  const nowIso = (input.now ?? new Date()).toISOString();
  const id = `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    kind: input.kind,
    authorHandle: normalizeHandle(input.authorHandle),
    createdAtIso: nowIso,
    title: input.kind === "question" ? title : undefined,
    body,
    weekNumber:
      input.kind === "progress" && input.weekNumber && input.weekNumber > 0
        ? Math.min(260, Math.round(input.weekNumber))
        : undefined,
    goalTag: input.kind === "progress" ? input.goalTag?.trim() || undefined : undefined,
    topic: input.kind === "question" ? input.topic ?? "Nutrition" : undefined,
    photoDataUrl: hasPhoto ? input.photoDataUrl!.trim() : undefined,
    photoAlt: hasPhoto
      ? input.photoAlt?.trim() || "Member progress update photo"
      : undefined,
    mediaRelease: verifiedRelease,
    upvotes: 1,
    upvotedByMe: true,
    replies: [],
  };
}

export function filterCommunityPosts(
  posts: CommunityPost[],
  filter: CommunityFilter
): CommunityPost[] {
  if (filter === "all") return posts;
  return posts.filter((p) => p.kind === filter);
}

export function togglePostUpvote(
  posts: CommunityPost[],
  postId: string
): CommunityPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const nextUpvoted = !post.upvotedByMe;
    return {
      ...post,
      upvotedByMe: nextUpvoted,
      upvotes: Math.max(0, post.upvotes + (nextUpvoted ? 1 : -1)),
    };
  });
}

export function addPostReply(
  posts: CommunityPost[],
  postId: string,
  replyInput: { authorHandle?: string; body: string; now?: Date }
): CommunityPost[] {
  const body = replyInput.body.trim();
  if (body.length < 2) {
    throw new Error("Reply must be at least 2 characters.");
  }
  const reply: CommunityReply = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    authorHandle: normalizeHandle(replyInput.authorHandle),
    body,
    createdAtIso: (replyInput.now ?? new Date()).toISOString(),
  };

  return posts.map((post) =>
    post.id === postId
      ? { ...post, replies: [...post.replies, reply] }
      : post
  );
}

export function getSeedCommunityPosts(): CommunityPost[] {
  return [
    {
      id: "seed_progress_1",
      kind: "progress",
      authorHandle: "@marcus_k",
      createdAtIso: "2026-12-17T16:20:00.000Z",
      weekNumber: 6,
      goalTag: "Lean",
      body: "Down 7.5 lbs in 6 weeks on Steady pace without touching a macro spreadsheet once. Automatic weekly Instacart delivery + Smart Budget Basket kept my grocery bill under $85/wk and the Greek Yogurt Protein Cheesecake cup killed my late-night cravings.",
      upvotes: 24,
      upvotedByMe: false,
      replies: [
        {
          id: "seed_rep_1",
          authorHandle: "@elena_r",
          body: "Huge win! Switching to the 1 bulk protein + 3 sauces basket saved me at least $30 a week too.",
          createdAtIso: "2026-12-17T18:05:00.000Z",
        },
      ],
    },
    {
      id: "seed_question_1",
      kind: "question",
      authorHandle: "@elena_r",
      createdAtIso: "2026-12-18T14:10:00.000Z",
      topic: "Beginner",
      title: "First week back in the gym — should I keep Beginner mode ON for all 4 weeks?",
      body: "Just finished my onboarding quiz and started the 3×/wk 30-min track. The machine-first muscle map made Day 1 way less intimidating. When did everyone else switch Beginner mode off?",
      upvotes: 18,
      upvotedByMe: false,
      replies: [
        {
          id: "seed_rep_2",
          authorHandle: "@devon_t",
          body: "I kept Beginner ON for my first 6 weeks until every form cue felt automatic. Zero rush — consistency beats heavy weight early on.",
          createdAtIso: "2026-12-18T15:42:00.000Z",
        },
      ],
    },
    {
      id: "seed_progress_2",
      kind: "progress",
      authorHandle: "@devon_t",
      createdAtIso: "2026-12-18T21:30:00.000Z",
      weekNumber: 12,
      goalTag: "Muscular",
      body: "Hit Week 12 on the Bulk Deal (18 meals/wk via automatic DoorDash delivery). Up 6 lbs of lean mass, hitting 185g protein daily, and the Shuffle Meal slot swapper keeps bowls from ever feeling repetitive.",
      upvotes: 31,
      upvotedByMe: false,
      replies: [],
    },
    {
      id: "seed_question_2",
      kind: "question",
      authorHandle: "@sara_m",
      createdAtIso: "2026-12-19T09:15:00.000Z",
      topic: "Delivery",
      title: "Can I pause On-the-Go Snacks for one week if I still have protein bars left?",
      body: "Loved the no-bake protein balls and jerky packs last week, just have a few extras in the pantry. Do I just flip the On-the-Go Snacks toggle OFF before Sunday?",
      upvotes: 11,
      upvotedByMe: false,
      replies: [
        {
          id: "seed_rep_3",
          authorHandle: "@marcus_k",
          body: "Yep! Flip On-the-Go Snacks OFF in Customization or Meal Planner and it drops them right out of your next automatic weekly order.",
          createdAtIso: "2026-12-19T10:02:00.000Z",
        },
      ],
    },
  ];
}

export function loadCommunityState(): CommunityState {
  if (typeof window === "undefined" || !window.localStorage) {
    return { posts: getSeedCommunityPosts(), mediaRelease: null };
  }
  try {
    const raw = window.localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) {
      return { posts: getSeedCommunityPosts(), mediaRelease: null };
    }
    const parsed = JSON.parse(raw) as Partial<CommunityState>;
    const posts =
      Array.isArray(parsed.posts) && parsed.posts.length > 0
        ? parsed.posts
        : getSeedCommunityPosts();
    const releaseCheck = validateMediaRelease(parsed.mediaRelease);
    return {
      posts,
      mediaRelease: releaseCheck.valid ? parsed.mediaRelease ?? null : null,
    };
  } catch {
    return { posts: getSeedCommunityPosts(), mediaRelease: null };
  }
}

export function saveCommunityState(state: CommunityState): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in constrained storage environments
  }
}
