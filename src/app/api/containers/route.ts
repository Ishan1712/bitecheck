import { NextResponse } from "next/server";
import { db } from "@/db";
import { containers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { myContainers } from "@/lib/food";
import { revalidatePath } from "next/cache";

const SHAPES = ["chai", "cup", "mug", "tumbler", "glass", "katori", "bottle"] as const;

export async function GET() {
  return NextResponse.json({ containers: await myContainers() });
}

/** Save one of your own cups/glasses, or remove one. Past entries keep their
 *  grams — removing a cup never changes what you already logged. */
export async function POST(req: Request) {
  let b: { op: "add"; label: string; ml: number; shape: string } | { op: "delete"; id: string };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Body must be JSON." }, { status: 400 }); }
  try {
    if (b.op === "add") {
      const label = (b.label ?? "").trim().slice(0, 40);
      if (!label) throw new Error("Give it a name, like “Blue mug”.");
      if (!(b.ml >= 20 && b.ml <= 2000)) throw new Error("Enter how much water it holds, 20–2000 ml (g).");
      if (!SHAPES.includes(b.shape as typeof SHAPES[number])) throw new Error("Pick a shape.");
      const id = crypto.randomUUID();
      await db.insert(containers).values({ id, label, ml: Math.round(b.ml), shape: b.shape as typeof SHAPES[number], createdAt: new Date() });
      return NextResponse.json({ ok: true, id });
    }
    if (b.op === "delete") {
      await db.delete(containers).where(eq(containers.id, b.id));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown op." }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  } finally {
    revalidatePath("/measures");
  }
}
