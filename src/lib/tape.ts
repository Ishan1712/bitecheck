/* Tape measurements beyond waist and neck: what a lean-physique goal is
 * judged by. Fat loss shows on the waist; keeping (or growing) the chest,
 * shoulders, arms and legs while the waist drops is the sign that the weight
 * lost is fat, not muscle.
 *
 * All in inches, all one side (the right), measured the same way every time.
 * Shared by the weigh-in form, the API and the page. No server-only imports. */

export type TapeKey = "chestIn" | "shouldersIn" | "shoulderIn" | "bicepsIn" | "forearmIn" | "wristIn" | "thighIn" | "calfIn";

export const TAPE: { key: TapeKey; label: string; how: string; lo: number; hi: number }[] = [
  { key: "chestIn",    label: "Chest",    lo: 25, hi: 70, how: "around the nipples, arms down, after a normal breath out" },
  { key: "shouldersIn", label: "Shoulders", lo: 30, hi: 70, how: "all round both shoulders at their widest, arms relaxed (for the shoulder-to-waist ratio)" },
  { key: "shoulderIn", label: "Deltoid",  lo: 8,  hi: 30, how: "around one upper arm at shoulder height, over the deltoid" },
  { key: "bicepsIn",   label: "Biceps",   lo: 7,  hi: 25, how: "flexed, at the peak" },
  { key: "forearmIn",  label: "Forearm",  lo: 6,  hi: 20, how: "flexed, at the thickest point" },
  { key: "wristIn",    label: "Wrist",    lo: 4,  hi: 12, how: "just above the wrist bone — frame size; measure once" },
  { key: "thighIn",    label: "Thigh",    lo: 12, hi: 40, how: "standing, halfway between hip crease and knee" },
  { key: "calfIn",     label: "Calf",     lo: 9,  hi: 25, how: "standing, at the widest point" },
];

export type Tape = Partial<Record<TapeKey, number | null>>;
