import { createHash } from "node:crypto";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export async function appendAudit(input: { actor: string; action: string; entityType: string; entityId: string; detail: string }) {
  try {
    const [last] = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(1);
    const hash = createHash("sha256")
      .update(`${last?.hash ?? "genesis"}|${input.actor}|${input.action}|${input.entityType}|${input.entityId}|${input.detail}|${Date.now()}`)
      .digest("hex");
    await db.insert(auditLogs).values({ ...input, hash });
  } catch (err) {
    console.error("audit append failed", err);
  }
}

export async function currentRole() {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return store.get("bw_role")?.value ?? "super_administrator";
}
