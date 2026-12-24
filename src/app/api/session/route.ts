import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

const VALID = ["super_administrator", "verification_officer", "data_analyst", "situation_room_manager", "field_agent", "auditor"];

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const role = String(body.role ?? "");
  if (!VALID.includes(role)) return Response.json({ ok: false, error: "Unknown role" }, { status: 400 });
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set("bw_role", role, { path: "/", maxAge: 60 * 60 * 8, sameSite: "lax" });
  try {
    await db.insert(auditLogs).values({
      actor: "Session operator",
      action: "ROLE_CONTEXT_SWITCHED",
      entityType: "session",
      entityId: role,
      detail: `Operator context switched to ${role.replaceAll("_", " ")} (demonstration session control).`,
      hash: createHash("sha256").update(`${Date.now()}|${role}|session`).digest("hex"),
    });
  } catch { /* audit best effort */ }
  return res;
}
