import { eq } from "drizzle-orm";
import { db } from "@/db";
import { resultSubmissions, verificationRecords, notifications } from "@/db/schema";
import { appendAudit, currentRole } from "@/lib/audit";

const ALLOWED = ["approved", "verified", "disputed", "rejected", "awaiting_verification"];
const VERIFY_ROLES = ["super_administrator", "verification_officer", "national_administrator", "lga_coordinator", "state_administrator"];

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const role = await currentRole();
  if (!VERIFY_ROLES.includes(role)) return Response.json({ ok: false, error: `Role '${role.replaceAll("_", " ")}' is not permitted to verify results. Separation of duties enforced.` }, { status: 403 });
  const decision = String(body.decision ?? "");
  const submissionId = String(body.submissionId ?? "");
  if (!ALLOWED.includes(decision)) return Response.json({ ok: false, error: "Invalid decision" }, { status: 400 });
  const [sub] = await db.select().from(resultSubmissions).where(eq(resultSubmissions.id, submissionId)).limit(1);
  if (!sub) return Response.json({ ok: false, error: "Submission not found" }, { status: 404 });
  const reason = String(body.reason ?? (decision === "approved" ? "Figures reconcile with result sheet and supporting records." : "Reviewer decision recorded."));
  const officer = String(body.officer ?? "Chidi Okafor");
  await db.update(resultSubmissions).set({ status: decision, updatedAt: new Date() }).where(eq(resultSubmissions.id, submissionId));
  await db.insert(verificationRecords).values({ submissionId, officerName: officer, decision: decision === "approved" ? "approved_for_aggregation" : decision, reason, previousStatus: sub.status });
  await db.insert(notifications).values({ channel: "in_app", title: `Verification: ${sub.reference}`, body: `Decision recorded: ${decision.replaceAll("_", " ")}. ${reason}`, category: "verification", recipient: "all" });
  await appendAudit({ actor: officer, action: `RESULT_${decision.toUpperCase()}`, entityType: "submission", entityId: sub.reference, detail: `Review decision ${decision} from ${sub.status}; reason: ${reason}. Original submission retained.` });
  return Response.json({ ok: true, status: decision });
}
