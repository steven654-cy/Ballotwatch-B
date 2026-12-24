import { eq } from "drizzle-orm";
import { db } from "@/db";
import { incidentReports, incidentUpdates, notifications } from "@/db/schema";
import { appendAudit, currentRole } from "@/lib/audit";

const STATUSES = ["reported", "acknowledged", "under_review", "resolved"];

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const reference = `BW-INC-${String(Date.now()).slice(-6)}`;
  const occurredAt = body.occurredAt ? new Date(String(body.occurredAt)) : new Date();
  const [created] = await db.insert(incidentReports).values({
    reference,
    pollingUnitId: body.pollingUnitId ? String(body.pollingUnitId) : null,
    category: String(body.category ?? "Other observation"),
    severity: String(body.severity ?? "medium"),
    description: String(body.description ?? "No description provided."),
    status: "reported",
    locationShared: Boolean(body.locationShared),
    occurredAt,
  }).returning();
  await db.insert(incidentUpdates).values({ incidentId: created.id, actor: "Incident Desk", status: "reported", note: "Report received. Awaiting acknowledgement by authorised incident management personnel.", createdAt: new Date() });
  await db.insert(notifications).values({ channel: "in_app", title: "New incident report", body: `${reference} · ${created.category} recorded and classified.`, category: "incident", recipient: "situation_room_manager" });
  await appendAudit({ actor: String(body.actor ?? "Field agent"), action: "INCIDENT_REPORTED", entityType: "incident", entityId: reference, detail: `Category ${created.category}, severity ${created.severity}. Transmitted=${!body.capturedOffline}.` });
  return Response.json({ ok: true, reference, id: created.id });
}

export async function PATCH(req: Request) {
  const body = await req.json().catch(() => ({}));
  const role = await currentRole();
  if (role === "field_agent" || role === "auditor") return Response.json({ ok: false, error: "This role has read-only incident access." }, { status: 403 });
  const status = String(body.status ?? "");
  if (!STATUSES.includes(status)) return Response.json({ ok: false, error: "Invalid status" }, { status: 400 });
  const [incident] = await db.select().from(incidentReports).where(eq(incidentReports.id, String(body.id))).limit(1);
  if (!incident) return Response.json({ ok: false, error: "Incident not found" }, { status: 404 });
  const actor = String(body.actor ?? "Situation Room Operator");
  await db.update(incidentReports).set({ status, assignedOfficer: status === "reported" ? incident.assignedOfficer : actor, resolvedAt: status === "resolved" ? new Date() : null }).where(eq(incidentReports.id, incident.id));
  await db.insert(incidentUpdates).values({ incidentId: incident.id, actor, status, note: String(body.note ?? `Status updated to ${status.replaceAll("_", " ")}.`) });
  await appendAudit({ actor, action: `INCIDENT_${status.toUpperCase()}`, entityType: "incident", entityId: incident.reference, detail: `Incident status changed from ${incident.status} to ${status}. Response history appended.` });
  return Response.json({ ok: true, status });
}
