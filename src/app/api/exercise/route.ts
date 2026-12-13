import { NextResponse } from "next/server";
import { exerciseById } from "@/lib/train";
import { exerciseImg } from "@/lib/format";

/** One exercise's details for the full-size viewer — fetched on open, so the
 *  library page doesn't carry 900 sets of instructions it never shows. */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Need id." }, { status: 400 });
  const e = await exerciseById(id);
  if (!e) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const list = (s: string | null) => JSON.parse(s ?? "[]") as string[];
  return NextResponse.json({
    id: e.id, name: e.name, equipment: e.equipment, level: e.level,
    primary: list(e.primaryMuscles), secondary: list(e.secondaryMuscles),
    instructions: list(e.instructions),
    imageStart: exerciseImg(e.imageStart), imageEnd: exerciseImg(e.imageEnd),
  }, { headers: { "cache-control": "private, max-age=86400" } });
}
