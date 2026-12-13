/* How the exercise library is organised: body region → muscle → exercises.
 *
 * Muscles are the library's own "primary muscle" values. COMMON is a
 * hand-picked list per muscle of the standard gym exercises, in the order
 * people usually reach for them, so a leg day is squat → leg press → leg curl
 * → calf raise without scrolling through 150 squat variations. Everything
 * else in the library is still listed underneath. */

export type Region = { key: string; label: string; muscles: string[] };

export const REGIONS: Region[] = [
  { key: "legs",      label: "Legs",      muscles: ["quadriceps", "hamstrings", "glutes", "calves", "adductors", "abductors"] },
  { key: "chest",     label: "Chest",     muscles: ["chest"] },
  { key: "back",      label: "Back",      muscles: ["lats", "middle back", "lower back", "traps"] },
  { key: "shoulders", label: "Shoulders", muscles: ["shoulders"] },
  { key: "arms",      label: "Arms",      muscles: ["biceps", "triceps", "forearms"] },
  { key: "core",      label: "Core",      muscles: ["abdominals"] },
  { key: "neck",      label: "Neck",      muscles: ["neck"] },
];

export const MUSCLE_LABEL: Record<string, string> = {
  quadriceps: "Quads (front thigh)", hamstrings: "Hamstrings (back thigh)", glutes: "Glutes",
  calves: "Calves", adductors: "Inner thigh", abductors: "Outer thigh",
  chest: "Chest", lats: "Lats (width)", "middle back": "Upper / mid back", "lower back": "Lower back",
  traps: "Traps", shoulders: "Shoulders", biceps: "Biceps", triceps: "Triceps", forearms: "Forearms",
  abdominals: "Abs", neck: "Neck",
};

/** Short name for chips and session rows. */
export const muscleShort = (m: string) => MUSCLE_LABEL[m]?.replace(/ \(.*\)$/, "") ?? m;

export const regionOf = (muscle: string) => REGIONS.find(r => r.muscles.includes(muscle));

/** Weight-room exercises. Stretches, foam rolling and jumps are hidden
 *  unless asked for — they're not what a lifting session is built from. */
export const LIFTING_CATEGORIES = ["strength", "powerlifting", "olympic weightlifting", "strongman"];

export const COMMON: Record<string, string[]> = {
  "quadriceps": [
    "Barbell_Squat",
    "Dumbbell_Squat",
    "Goblet_Squat",
    "Leg_Press",
    "Hack_Squat",
    "Leg_Extensions",
    "Dumbbell_Lunges",
    "Split_Squat_with_Dumbbells",
    "Smith_Machine_Squat",
    "Front_Barbell_Squat",
    "Dumbbell_Step_Ups",
    "Barbell_Walking_Lunge",
  ],
  "hamstrings": [
    "Lying_Leg_Curls",
    "Seated_Leg_Curl",
    "Standing_Leg_Curl",
    "Romanian_Deadlift",
    "Stiff-Legged_Dumbbell_Deadlift",
    "Stiff-Legged_Barbell_Deadlift",
    "Good_Morning",
  ],
  "glutes": [
    "Barbell_Hip_Thrust",
    "Barbell_Glute_Bridge",
    "One-Legged_Cable_Kickback",
    "Glute_Kickback",
    "Single_Leg_Glute_Bridge",
  ],
  "calves": [
    "Standing_Calf_Raises",
    "Seated_Calf_Raise",
    "Calf_Press_On_The_Leg_Press_Machine",
    "Standing_Dumbbell_Calf_Raise",
    "Smith_Machine_Calf_Raise",
    "Donkey_Calf_Raises",
  ],
  "adductors": [
    "Thigh_Adductor",
  ],
  "abductors": [
    "Thigh_Abductor",
  ],
  "chest": [
    "Barbell_Bench_Press_-_Medium_Grip",
    "Dumbbell_Bench_Press",
    "Barbell_Incline_Bench_Press_-_Medium_Grip",
    "Incline_Dumbbell_Press",
    "Decline_Barbell_Bench_Press",
    "Machine_Bench_Press",
    "Leverage_Chest_Press",
    "Butterfly",
    "Cable_Crossover",
    "Dumbbell_Flyes",
    "Incline_Dumbbell_Flyes",
    "Pushups",
    "Dips_-_Chest_Version",
  ],
  "lats": [
    "Wide-Grip_Lat_Pulldown",
    "Close-Grip_Front_Lat_Pulldown",
    "V-Bar_Pulldown",
    "Pullups",
    "Chin-Up",
    "Straight-Arm_Pulldown",
    "Band_Assisted_Pull-Up",
  ],
  "middle back": [
    "Seated_Cable_Rows",
    "Bent_Over_Barbell_Row",
    "One-Arm_Dumbbell_Row",
    "T-Bar_Row_with_Handle",
    "Lying_T-Bar_Row",
    "Leverage_High_Row",
    "Bent_Over_Two-Dumbbell_Row",
  ],
  "lower back": [
    "Barbell_Deadlift",
    "Hyperextensions_Back_Extensions",
  ],
  "traps": [
    "Dumbbell_Shrug",
    "Barbell_Shrug",
    "Standing_Dumbbell_Upright_Row",
    "Upright_Cable_Row",
  ],
  "shoulders": [
    "Dumbbell_Shoulder_Press",
    "Barbell_Shoulder_Press",
    "Machine_Shoulder_Military_Press",
    "Arnold_Dumbbell_Press",
    "Standing_Military_Press",
    "Side_Lateral_Raise",
    "Cable_Seated_Lateral_Raise",
    "Front_Dumbbell_Raise",
    "Front_Plate_Raise",
    "Reverse_Flyes",
    "Face_Pull",
    "Reverse_Machine_Flyes",
  ],
  "biceps": [
    "Barbell_Curl",
    "Dumbbell_Bicep_Curl",
    "Hammer_Curls",
    "EZ-Bar_Curl",
    "Preacher_Curl",
    "Machine_Preacher_Curls",
    "Incline_Dumbbell_Curl",
    "Concentration_Curls",
    "Standing_Biceps_Cable_Curl",
    "Cable_Hammer_Curls_-_Rope_Attachment",
  ],
  "triceps": [
    "Triceps_Pushdown",
    "Triceps_Pushdown_-_Rope_Attachment",
    "Triceps_Overhead_Extension_with_Rope",
    "EZ-Bar_Skullcrusher",
    "Dips_-_Triceps_Version",
    "Bench_Dips",
    "Close-Grip_Barbell_Bench_Press",
    "Standing_Dumbbell_Triceps_Extension",
    "Tricep_Dumbbell_Kickback",
    "Machine_Triceps_Extension",
  ],
  "forearms": [
    "Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench",
    "Palms-Down_Dumbbell_Wrist_Curl_Over_A_Bench",
    "Wrist_Roller",
    "Farmers_Walk",
    "Reverse_Barbell_Curl",
  ],
  "abdominals": [
    "Crunches",
    "Cable_Crunch",
    "Plank",
    "Hanging_Leg_Raise",
    "Flat_Bench_Lying_Leg_Raise",
    "Ab_Roller",
    "Russian_Twist",
    "Reverse_Crunch",
    "Ab_Crunch_Machine",
    "Sit-Up",
    "Oblique_Crunches_-_On_The_Floor",
  ],
  "neck": [
  ],
};
