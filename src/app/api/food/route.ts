import { NextResponse } from "next/server";
import { resolveFood, myContainers } from "@/lib/food";

/** Resolve one food to its per-100 g profile and portion options. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const type = u.searchParams.get("type");
  const id = u.searchParams.get("id");
  if ((type !== "ingredient" && type !== "recipe") || !id) {
    return NextResponse.json({ error: "Need type and id." }, { status: 400 });
  }
  const f = await resolveFood({ targetType: type, targetId: id });
  if (!f) return NextResponse.json({ error: "Not found." }, { status: 404 });
  return NextResponse.json({ ...f, myContainers: f.measure ? await myContainers() : [] });
}
