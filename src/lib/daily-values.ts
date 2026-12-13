/* What a day's nutrients are measured against. Each figure is from a named
 * source, checked 2026-12-13:
 *
 *   Fibre      ICMR-NIN 2020: 40 g per 2,000 kcal → scaled to your target
 *   Calcium    ICMR-NIN 2020 RDA: 1,000 mg (adult men and women)
 *   Iron       ICMR-NIN 2020 RDA: 19 mg men, 29 mg women
 *   Sodium     WHO: under 2,000 mg (= 5 g salt)
 *   Potassium  WHO: at least 3,510 mg
 *   Sat. fat   WHO: under 10% of energy → scaled to your target
 *   Sugar      no limit shown: WHO's 10% is for FREE sugars, and the food
 *              tables give TOTAL sugars (fruit and milk included). */

import type { Macros } from "./nutrition";

export type DailyValue = {
  key: keyof Macros; label: string; unit: "g" | "mg";
  /** "reach" = aim to get at least this; "under" = stay below it; "none" = just shown */
  kind: "reach" | "under" | "none";
  goal: number | null; source: string;
};

export function dailyValues(targetKcal: number, sex: "male" | "female"): DailyValue[] {
  return [
    { key: "fiber",     label: "Fibre",         unit: "g",  kind: "reach", goal: Math.round(40 * targetKcal / 2000), source: "ICMR-NIN 2020: 40 g per 2,000 kcal" },
    { key: "potassium", label: "Potassium",     unit: "mg", kind: "reach", goal: 3510, source: "WHO: at least 3,510 mg" },
    { key: "calcium",   label: "Calcium",       unit: "mg", kind: "reach", goal: 1000, source: "ICMR-NIN 2020 RDA" },
    { key: "iron",      label: "Iron",          unit: "mg", kind: "reach", goal: sex === "male" ? 19 : 29, source: "ICMR-NIN 2020 RDA" },
    { key: "sodium",    label: "Sodium",        unit: "mg", kind: "under", goal: 2000, source: "WHO: under 2,000 mg (5 g salt)" },
    { key: "satFat",    label: "Saturated fat", unit: "g",  kind: "under", goal: Math.round(0.10 * targetKcal / 9), source: "WHO: under 10% of calories" },
    { key: "sugar",     label: "Sugar (total)", unit: "g",  kind: "none",  goal: null, source: "includes sugar in fruit and milk" },
  ];
}
