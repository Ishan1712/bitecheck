import { redirect } from "next/navigation";

/** The screen was first called "You"; it's Profile now. */
export default function You() { redirect("/profile"); }
