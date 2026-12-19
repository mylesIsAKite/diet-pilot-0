import type { LibraryExercise } from "./types";

export type MovementPattern =
  | "horizontal_push"
  | "vertical_push"
  | "horizontal_pull"
  | "vertical_pull"
  | "squat"
  | "hinge"
  | "hip_thrust"
  | "curl"
  | "tricep_extension"
  | "raise_fly"
  | "calf_raise"
  | "core"
  | "forearm";

export interface ExerciseFormGuide {
  exerciseId: string;
  pattern: MovementPattern;
  patternLabel: string;
  startLabel: string;
  finishLabel: string;
  setup: string;
  execution: string[];
  breathing: string;
  mistakes: string[];
}

export function classifyMovementPattern(exercise: LibraryExercise): MovementPattern {
  const id = exercise.id;
  const name = exercise.name.toLowerCase();

  if (exercise.muscleGroup === "chest") {
    if (name.includes("fly") || name.includes("pec deck")) return "raise_fly";
    return "horizontal_push";
  }
  if (exercise.muscleGroup === "shoulders") {
    if (name.includes("press")) return "vertical_push";
    return "raise_fly";
  }
  if (exercise.muscleGroup === "back") {
    if (name.includes("pulldown") || name.includes("pull-up")) return "vertical_pull";
    if (name.includes("extension")) return "hinge";
    return "horizontal_pull";
  }
  if (exercise.muscleGroup === "biceps") return "curl";
  if (exercise.muscleGroup === "triceps") {
    if (name.includes("bench press") || name.includes("dip")) return "horizontal_push";
    return "tricep_extension";
  }
  if (exercise.muscleGroup === "quads") return "squat";
  if (exercise.muscleGroup === "hamstrings") {
    if (name.includes("curl") || name.includes("glute-ham")) return "curl";
    return "hinge";
  }
  if (exercise.muscleGroup === "glutes") {
    if (name.includes("deadlift")) return "hinge";
    if (name.includes("step-up")) return "squat";
    return "hip_thrust";
  }
  if (exercise.muscleGroup === "calves") return "calf_raise";
  if (exercise.muscleGroup === "abs") return "core";
  if (exercise.muscleGroup === "forearms") return "forearm";
  if (id.includes("squat")) return "squat";
  return "horizontal_push";
}

interface PatternTemplate {
  patternLabel: string;
  startLabel: string;
  finishLabel: string;
  setup: (ex: LibraryExercise) => string;
  execution: (ex: LibraryExercise) => string[];
  breathing: string;
  mistakes: string[];
}

const PATTERN_TEMPLATES: Record<MovementPattern, PatternTemplate> = {
  horizontal_push: {
    patternLabel: "HORIZONTAL PUSH",
    startLabel: "START // LOADED AT CHEST",
    finishLabel: "FINISH // CONTROLLED LOCKOUT",
    setup: (ex) =>
      `Set your ${ex.equipment.toLowerCase()} station at mid-chest height. Plant both feet flat on the floor and gently pinch your shoulder blades together.`,
    execution: (ex) => [
      "Brace your core and unrack or position the weight stacked directly over your wrists and elbows.",
      "Lower smoothly for 2 seconds with elbows angled roughly 45° from your torso.",
      `${ex.formCue}`,
      "Press back to a strong, controlled top position without slamming your elbows.",
    ],
    breathing: "Inhale as you lower toward your chest; exhale steadily as you press away.",
    mistakes: [
      "Flaring elbows straight out to 90°, which puts unnecessary stress on your shoulders.",
      "Bouncing the weight off your chest instead of pausing with control.",
      "Letting wrists bend backward instead of keeping knuckles pointed toward the ceiling.",
    ],
  },
  vertical_push: {
    patternLabel: "VERTICAL PUSH",
    startLabel: "START // AT SHOULDER HEIGHT",
    finishLabel: "FINISH // STACKED OVERHEAD",
    setup: (ex) =>
      `Set your ${ex.equipment.toLowerCase()} grip just outside shoulder width. Stack your ribs directly over your hips and squeeze your glutes.`,
    execution: (ex) => [
      "Start with elbows tucked slightly in front of your shoulders, forearms vertical.",
      "Press straight overhead in a clean vertical line until biceps finish beside your ears.",
      `${ex.formCue}`,
      "Lower with a 2-second count back to shoulder height without leaning back.",
    ],
    breathing: "Inhale and brace before pressing; exhale through the top half of the press.",
    mistakes: [
      "Over-arching your lower back to push heavier weight.",
      "Letting elbows drift wide behind your shoulders.",
      "Cutting the bottom range of motion short.",
    ],
  },
  horizontal_pull: {
    patternLabel: "HORIZONTAL PULL",
    startLabel: "START // FULL ARM REACH",
    finishLabel: "FINISH // ELBOWS BACK & SQUEEZE",
    setup: (ex) =>
      `Grip the ${ex.equipment.toLowerCase()} handle with a tall chest and neutral spine. Start with shoulders relaxed forward into a light stretch.`,
    execution: (ex) => [
      "Initiate the pull by driving your elbows straight back toward your hips.",
      "Pause for 1 full second when your shoulder blades squeeze together.",
      `${ex.formCue}`,
      "Return smoothly to full arm extension under 2 seconds of control.",
    ],
    breathing: "Exhale as you pull toward your torso; inhale as you extend back to start.",
    mistakes: [
      "Shrugging shoulders up toward your ears instead of pulling down and back.",
      "Swinging your torso for momentum on every rep.",
      "Curling with your wrists instead of pulling through your elbows.",
    ],
  },
  vertical_pull: {
    patternLabel: "VERTICAL PULL",
    startLabel: "START // FULL OVERHEAD STRETCH",
    finishLabel: "FINISH // ELBOWS TO RIBS",
    setup: (ex) =>
      `Grip the ${ex.equipment.toLowerCase()} bar slightly wider than shoulder width and lock your body in a stable, tall posture.`,
    execution: (ex) => [
      "Pull your shoulder blades down first, then drive your elbows toward your ribcage.",
      "Bring the bar cleanly toward your upper chest / collarbone without leaning way back.",
      `${ex.formCue}`,
      "Extend arms smoothly all the way back to a controlled overhead stretch.",
    ],
    breathing: "Exhale as you pull down; inhale slowly as your arms reach back up.",
    mistakes: [
      "Pulling behind the neck, which strains the shoulder joint.",
      "Using body swing instead of controlled lat engagement.",
      "Stopping halfway up and missing the full lat stretch.",
    ],
  },
  squat: {
    patternLabel: "LOWER-BODY SQUAT",
    startLabel: "START // TALL & BRACED",
    finishLabel: "BOTTOM // PARALLEL DEPTH",
    setup: (ex) =>
      `Take a shoulder-width stance with toes turned slightly out (10–20°). Balance weight evenly across your whole foot for this ${ex.equipment.toLowerCase()} movement.`,
    execution: (ex) => [
      "Take a deep breath into your belly and brace your core before bending your knees.",
      "Sit smoothly between your hips while tracking your knees in line with your middle toes.",
      `${ex.formCue}`,
      "Drive evenly through your mid-foot and heel to stand tall without locking knees hard.",
    ],
    breathing: "Inhale and brace before descending; exhale as you drive through the sticking point.",
    mistakes: [
      "Letting knees collapse inward (valgus) on the way up.",
      "Lifting heels off the floor or sled.",
      "Rushing the descent and losing torso tightness at the bottom.",
    ],
  },
  hinge: {
    patternLabel: "HIP HINGE",
    startLabel: "START // TALL NEUTRAL SPINE",
    finishLabel: "HINGE // HIPS BACK & STRETCH",
    setup: (ex) =>
      `Stand tall with feet hip-width apart and knees softly unlocked. Keep your ${ex.equipment.toLowerCase()} load close to your thighs.`,
    execution: (ex) => [
      "Push your hips straight back toward the wall behind you while keeping your spine flat.",
      "Lower until you feel a strong stretch across your hamstrings (usually mid-shin).",
      `${ex.formCue}`,
      "Drive your hips forward and squeeze your glutes to finish standing tall.",
    ],
    breathing: "Inhale and brace before hinging back; exhale as you drive your hips forward.",
    mistakes: [
      "Rounding your lower back to chase extra depth.",
      "Letting the weight drift forward away from your legs.",
      "Hyperextending your lower back at the top lockout.",
    ],
  },
  hip_thrust: {
    patternLabel: "GLUTE EXTENSION / THRUST",
    startLabel: "START // HIPS LOWERED",
    finishLabel: "PEAK // FLAT TABLETOP SQUEEZE",
    setup: (ex) =>
      `Position your feet so shins are vertical at the top of the ${ex.equipment.toLowerCase()} movement, with chin gently tucked toward your chest.`,
    execution: (ex) => [
      "Brace your abs so your ribs stay down rather than flaring up.",
      "Drive through your heels to extend your hips to a straight line from knees to shoulders.",
      `${ex.formCue}`,
      "Hold a hard 1-second glute squeeze at the top, then lower under control.",
    ],
    breathing: "Inhale at the bottom; exhale strongly as you drive up and squeeze your glutes.",
    mistakes: [
      "Over-arching your lower back instead of tucking your pelvis.",
      "Placing feet too close (quads take over) or too far (hamstrings cramp).",
      "Rushing the top pause where glutes do the most work.",
    ],
  },
  curl: {
    patternLabel: "ISOLATION CURL",
    startLabel: "START // FULL STRETCH",
    finishLabel: "PEAK // CONTROLLED SQUEEZE",
    setup: (ex) =>
      `Lock your anchor joint in place for this ${ex.equipment.toLowerCase()} curl so only the target hinge moves.`,
    execution: (ex) => [
      "Start from a smooth, controlled stretch without jerking the load.",
      "Curl cleanly through the full range until you reach a strong peak contraction.",
      `${ex.formCue}`,
      "Lower slowly for a full 2–3 seconds to maximize muscle tension.",
    ],
    breathing: "Exhale as you curl toward peak squeeze; inhale as you lower slowly.",
    mistakes: [
      "Swinging your hips or shoulders to hoist heavier weight.",
      "Dropping the weight quickly on the lowering phase.",
      "Letting elbows drift forward or backward out of position.",
    ],
  },
  tricep_extension: {
    patternLabel: "TRICEP EXTENSION",
    startLabel: "START // ELBOWS BENT 90°+",
    finishLabel: "FINISH // CLEAN LOCKOUT",
    setup: (ex) =>
      `Pin your upper arms steadily in place for this ${ex.equipment.toLowerCase()} extension — your elbows act like a fixed door hinge.`,
    execution: (ex) => [
      "Begin with a comfortable stretch behind the elbow without flaring shoulders.",
      "Extend smoothly to full straightening and squeeze the back of your arm for 1 second.",
      `${ex.formCue}`,
      "Return slowly along the exact same arc with zero shoulder movement.",
    ],
    breathing: "Exhale as you extend to lockout; inhale as you bend back under control.",
    mistakes: [
      "Letting elbows flare wide or shift forward/back mid-rep.",
      "Using torso lean to press the cable down.",
      "Stopping short of a clean, controlled lockout.",
    ],
  },
  raise_fly: {
    patternLabel: "ARC RAISE / FLY",
    startLabel: "START // ARMS LONG & SOFT",
    finishLabel: "PEAK // CONTROLLED ARC",
    setup: (ex) =>
      `Keep a slight, fixed 10–15° bend in your elbows throughout this ${ex.equipment.toLowerCase()} arc so tension stays off the joint.`,
    execution: (ex) => [
      "Brace your torso tall with shoulders depressed away from your ears.",
      "Sweep your arms along a smooth, wide arc to peak tension without shrugging.",
      `${ex.formCue}`,
      "Lower slowly for 2–3 seconds — resist gravity all the way back.",
    ],
    breathing: "Exhale as you sweep into the peak squeeze; inhale slowly on the return.",
    mistakes: [
      "Going too heavy and turning the arc into a momentum swing.",
      "Shrugging traps up toward your ears.",
      "Bending and straightening elbows mid-rep like a press.",
    ],
  },
  calf_raise: {
    patternLabel: "ANKLE PLANTARFLEXION",
    startLabel: "START // DEEP HEEL STRETCH",
    finishLabel: "PEAK // TALL ON BIG TOES",
    setup: (ex) =>
      `Place the balls of your feet firmly on the edge of the ${ex.equipment.toLowerCase()} platform with heels free to drop.`,
    execution: (ex) => [
      "Drop your heels into a deep stretch and pause 1 full second at the bottom.",
      "Drive smoothly up as high as possible onto the balls of your feet / big toes.",
      `${ex.formCue}`,
      "Lower for a slow 3-second count back into the full stretch.",
    ],
    breathing: "Exhale as you press up onto your toes; inhale during the slow lowering stretch.",
    mistakes: [
      "Bouncing quickly out of the bottom using Achilles elasticity instead of muscle.",
      "Rolling ankles outward onto the pinky toes.",
      "Using tiny half-reps instead of full stretch-to-peak range.",
    ],
  },
  core: {
    patternLabel: "CORE BRACE / FLEXION",
    startLabel: "START // RIBS STACKED",
    finishLabel: "PEAK // BRACED CONTRACTION",
    setup: (ex) =>
      `Set your pelvis neutral and draw your ribs slightly down before starting this ${ex.equipment.toLowerCase()} core drill.`,
    execution: (ex) => [
      "Engage your abs as if bracing for a light tap before moving.",
      "Move slowly with zero momentum — keep lower back flat and protected.",
      `${ex.formCue}`,
      "Hold peak tension for 1 second before returning smoothly to start.",
    ],
    breathing: "Exhale fully through pursed lips during the hardest part of each rep or hold.",
    mistakes: [
      "Holding your breath until you get lightheaded.",
      "Pulling on your neck or letting your lower back arch off the pad/floor.",
      "Rushing reps with hip-flexor momentum instead of controlled ab tension.",
    ],
  },
  forearm: {
    patternLabel: "GRIP & WRIST STRENGTH",
    startLabel: "START // FULL WRIST EXTENSION",
    finishLabel: "FINISH // CONTROLLED GRIP PEAK",
    setup: (ex) =>
      `Stabilize your forearms and shoulders cleanly for this ${ex.equipment.toLowerCase()} grip movement.`,
    execution: (ex) => [
      "Grip firmly with balanced pressure across all fingers and thumb.",
      "Move slowly through full wrist/grip range without jerking your elbows.",
      `${ex.formCue}`,
      "Maintain steady posture and controlled breathing until the set finishes.",
    ],
    breathing: "Breathe steadily throughout — never hold your breath on carries or hangs.",
    mistakes: [
      "Shrugging shoulders up toward your ears during carries or hangs.",
      "Using jerky wrist bounces instead of slow, full-range reps.",
      "Letting torso lean side-to-side under heavy grip load.",
    ],
  },
};

export function getExerciseFormGuide(exercise: LibraryExercise): ExerciseFormGuide {
  const pattern = classifyMovementPattern(exercise);
  const tpl = PATTERN_TEMPLATES[pattern];
  return {
    exerciseId: exercise.id,
    pattern,
    patternLabel: tpl.patternLabel,
    startLabel: tpl.startLabel,
    finishLabel: tpl.finishLabel,
    setup: tpl.setup(exercise),
    execution: tpl.execution(exercise),
    breathing: tpl.breathing,
    mistakes: tpl.mistakes,
  };
}
