import type { MuscleGroupData } from "../lib/types";

export const MUSCLE_GROUPS: MuscleGroupData[] = [
  {
    id: "chest",
    label: "Chest",
    region: "Upper Push",
    beginnerNote:
      "Start with guided press machines to learn shoulder-blade stability without needing a spotter.",
    exercises: [
      {
        name: "Seated Chest Press Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Set seat so handles align with mid-chest.",
          "Press shoulder blades gently into the pad; exhale as you push.",
          "Control the return for 2 full seconds — don't let plates slam.",
        ],
        videoDuration: "0:38",
      },
      {
        name: "Incline Push-Up (Bench or Wall)",
        equipment: "Bodyweight / Calisthenics",
        setsReps: "3 × 8–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Higher hands = easier angle; lower as strength improves.",
          "Keep ribs tucked and elbows at ~45° from your torso.",
        ],
        videoDuration: "0:32",
      },
      {
        name: "Flat Dumbbell Bench Press",
        equipment: "Dumbbells + Bench",
        setsReps: "3 × 8–10",
        beginnerFriendly: false,
        mobilityFriendly: false,
        formCues: [
          "Plant feet flat; lower dumbbells with wrists stacked over elbows.",
          "Press smoothly until arms are straight without shrugging.",
        ],
        videoDuration: "0:45",
      },
    ],
  },
  {
    id: "back",
    label: "Back",
    region: "Upper Pull",
    beginnerNote:
      "Think 'drive elbows toward your pockets' rather than pulling with your hands.",
    exercises: [
      {
        name: "Chest-Supported Seated Row Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Keep chest glued to the pad so your lower back stays relaxed.",
          "Pause for 1 second when shoulder blades squeeze together.",
        ],
        videoDuration: "0:40",
      },
      {
        name: "Lat Pulldown (Neutral Grip)",
        equipment: "Cable Station",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Lean back just 10°; pull bar to upper collarbone.",
          "Let arms fully stretch overhead without losing shoulder control.",
        ],
        videoDuration: "0:42",
      },
      {
        name: "Single-Arm Dumbbell Row",
        equipment: "Dumbbell + Bench",
        setsReps: "3 × 10 / side",
        beginnerFriendly: false,
        mobilityFriendly: false,
        formCues: [
          "Brace one hand on the bench; keep spine flat.",
          "Pull dumbbell toward your hip, not your armpit.",
        ],
        videoDuration: "0:39",
      },
    ],
  },
  {
    id: "shoulders",
    label: "Shoulders",
    region: "Upper Push",
    beginnerNote:
      "Light weight with clean tempo builds round shoulders faster and protects the rotator cuff.",
    exercises: [
      {
        name: "Seated Machine Shoulder Press",
        equipment: "Guided Machine",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Use neutral (palms-facing) handles if overhead pressing feels tight.",
          "Stop just shy of locking elbows at the top.",
        ],
        videoDuration: "0:36",
      },
      {
        name: "Lateral Raise Machine / Light Dumbbells",
        equipment: "Machine or Dumbbells",
        setsReps: "3 × 12–15",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Lead with elbows out to the sides, stopping at shoulder height.",
          "Keep traps relaxed — no neck shrugging.",
        ],
        videoDuration: "0:34",
      },
    ],
  },
  {
    id: "biceps",
    label: "Biceps",
    region: "Upper Pull",
    beginnerNote:
      "Keep elbows pinned slightly in front of your ribs so your biceps do 100% of the work.",
    exercises: [
      {
        name: "Preacher Curl Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Rest upper arms flat on the pad so you can't swing.",
          "Lower slowly to almost full extension before curling back up.",
        ],
        videoDuration: "0:31",
      },
      {
        name: "Cable Rope Hammer Curl",
        equipment: "Cable Station",
        setsReps: "3 × 12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Thumbs point up throughout the rep.",
          "Squeeze for 1 second at the top.",
        ],
        videoDuration: "0:29",
      },
    ],
  },
  {
    id: "triceps",
    label: "Triceps",
    region: "Upper Push",
    beginnerNote:
      "Triceps make up two-thirds of arm size; cable pushdowns are zero-intimidation and joint-friendly.",
    exercises: [
      {
        name: "Cable Rope Triceps Pushdown",
        equipment: "Cable Station",
        setsReps: "3 × 12–15",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Pin elbows to your sides; spread the rope slightly at the bottom.",
          "Control the cable back up until forearms reach parallel.",
        ],
        videoDuration: "0:33",
      },
      {
        name: "Seated Triceps Dip Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: false,
        formCues: [
          "Keep shoulders down away from your ears.",
          "Press straight down smoothly without leaning forward.",
        ],
        videoDuration: "0:35",
      },
    ],
  },
  {
    id: "abs",
    label: "Abs & Core",
    region: "Core",
    beginnerNote:
      "Brace your core as if about to cough — quality breathing beats 100 rushed crunches.",
    exercises: [
      {
        name: "Dead Bug (Floor or Bench)",
        equipment: "Bodyweight / Mobility",
        setsReps: "3 × 8 / side",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Keep lower back gently pressed into the mat.",
          "Extend opposite arm and leg slowly while exhaling.",
        ],
        videoDuration: "0:41",
      },
      {
        name: "Seated Ab Crunch Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 12–15",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Curl ribs toward pelvis rather than pulling with your arms.",
          "Exhale sharply at the bottom of each rep.",
        ],
        videoDuration: "0:30",
      },
    ],
  },
  {
    id: "quads",
    label: "Quads",
    region: "Lower Body",
    beginnerNote:
      "Skip the crowded squat rack on Day 1 — leg press and leg extensions build huge quad strength safely.",
    exercises: [
      {
        name: "Seated Leg Press Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Place feet shoulder-width in the middle of the sled.",
          "Lower until knees reach ~90°, keeping hips glued to the seat.",
        ],
        videoDuration: "0:44",
      },
      {
        name: "Leg Extension Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 12–15",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Align knee joint with the machine's pivot dot.",
          "Pause for 1 second at full extension.",
        ],
        videoDuration: "0:34",
      },
      {
        name: "Goblet Squat",
        equipment: "Single Dumbbell",
        setsReps: "3 × 10",
        beginnerFriendly: false,
        mobilityFriendly: false,
        formCues: [
          "Hold dumbbell close to your sternum; sit between your heels.",
          "Drive knees gently outward as you stand.",
        ],
        videoDuration: "0:43",
      },
    ],
  },
  {
    id: "hamstrings",
    label: "Hamstrings",
    region: "Lower Body",
    beginnerNote:
      "Seated leg curls isolate hamstrings with zero lower-back strain.",
    exercises: [
      {
        name: "Seated Leg Curl Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 10–12",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Lock thigh pad snugly so hips don't lift.",
          "Pull heels under the seat smoothly and resist on the way up.",
        ],
        videoDuration: "0:37",
      },
      {
        name: "Dumbbell Romanian Deadlift (RDL)",
        equipment: "Dumbbells",
        setsReps: "3 × 10",
        beginnerFriendly: false,
        mobilityFriendly: false,
        formCues: [
          "Soft knees; hinge hips straight back as dumbbells skim thighs.",
          "Stop when you feel a crisp hamstring stretch, then squeeze glutes to stand.",
        ],
        videoDuration: "0:46",
      },
    ],
  },
  {
    id: "glutes",
    label: "Glutes",
    region: "Lower Body",
    beginnerNote:
      "Strong glutes protect your knees and lower back on every lift.",
    exercises: [
      {
        name: "Glute Bridge (Floor or Machine)",
        equipment: "Bodyweight / Machine",
        setsReps: "3 × 12–15",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Drive through heels and tuck pelvis slightly at the top.",
          "Hold the peak squeeze for 2 full seconds.",
        ],
        videoDuration: "0:35",
      },
      {
        name: "Seated Hip Abduction Machine",
        equipment: "Guided Machine",
        setsReps: "3 × 15",
        beginnerFriendly: true,
        mobilityFriendly: true,
        formCues: [
          "Sit tall and push knees outward with steady control.",
          "Pause briefly at the widest point before returning.",
        ],
        videoDuration: "0:28",
      },
    ],
  },
];
