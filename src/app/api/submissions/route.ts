import { eq } from "drizzle-orm";
import { db } from "@/db";
import { resultSubmissions, resultEntries, resultDocuments, ocrExtractions, gpsObservations, pollingUnits, syncQueue, notifications } from "@/db/schema";
import { appendAudit } from "@/lib/audit";

function distanceM(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = 6371000;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export async function GET() {
  const rows = await db.select().from(resultSubmissions);
  return Response.json({ ok: true, count: rows.length });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const clientId = String(body.clientId ?? "");
  if (!clientId) return Response.json({ ok: false, error: "clientId required for idempotent sync" }, { status: 400 });
  const [existing] = await db.select().from(syncQueue).where(eq(syncQueue.clientId, clientId)).limit(1);
  if (existing) {
    const prior = await db.select().from(resultSubmissions).where(eq(resultSubmissions.clientId, clientId)).limit(1);
    return Response.json({ ok: true, duplicate: true, reference: prior[0]?.reference ?? null, message: "Client submission already acknowledged; duplicate prevented." });
  }
  const pollingUnitId = String(body.pollingUnitId ?? "");
  const [pu] = await db.select().from(pollingUnits).where(eq(pollingUnits.id, pollingUnitId)).limit(1);
  if (!pu) return Response.json({ ok: false, error: "Unknown polling unit" }, { status: 400 });
  const votes: Record<string, number> = body.votes && typeof body.votes === "object" ? body.votes : {};
  const partyVotes = ["APC", "PDP", "LP", "NNPP"].map((p) => ({ party: p, votes: Math.max(0, Math.round(Number(votes[p] ?? 0))) }));
  const computed = partyVotes.reduce((a, b) => a + b.votes, 0);
  const declaredValid = body.totalValidVotes != null ? Math.max(0, Math.round(Number(body.totalValidVotes))) : computed;
  const rejected = Math.max(0, Math.round(Number(body.rejectedVotes ?? 0)));
  const accreditation = Math.max(0, Math.round(Number(body.accreditation ?? declaredValid + rejected)));
  const doc = Boolean(body.documentAttached);
  const reference = `BW-SUB-${String(Date.now()).slice(-6)}`;
  const submittedAt = body.submittedAt ? new Date(String(body.submittedAt)) : new Date();
  const [created] = await db.insert(resultSubmissions).values({
    reference,
    electionId: "sim-2026",
    pollingUnitId,
    agentId: body.agentId ? String(body.agentId) : null,
    status: doc ? "awaiting_verification" : "processing",
    accreditation,
    totalValidVotes: declaredValid,
    rejectedVotes: rejected,
    totalVotesCast: declaredValid + rejected,
    observations: String(body.observations ?? ""),
    source: String(body.source ?? "mobile"),
    syncStatus: Boolean(body.capturedOffline) ? "offline_synced" : "synced",
    clientId,
    documentAttached: doc,
    submittedAt,
  }).returning();
  await db.insert(resultEntries).values(partyVotes.map((p) => ({ submissionId: created.id, partyId: p.party, votes: p.votes, extractedVotes: doc ? p.votes : null, confidence: doc ? 0.93 : null })));
  if (doc) {
    const [document] = await db.insert(resultDocuments).values({
      submissionId: created.id,
      fileName: `EC8A_${pu.code.replaceAll("/", "-")}.jpg`,
      mimeType: "image/jpeg",
      fileSize: 1_240_000,
      quality: "good",
      templateId: "EC8A",
      storagePath: `sim-2026/documents/${reference}.jpg`,
      uploadedAt: submittedAt,
    }).returning();
    await db.insert(ocrExtractions).values({ documentId: document.id, submissionId: created.id, engine: "Hybrid OCR + Vision", confidence: 0.93, extractedData: Object.fromEntries(partyVotes.map((p) => [p.party, p.votes])), status: "completed", processedAt: new Date() });
  }
  if (body.latitude != null && body.longitude != null) {
    const lat = Number(body.latitude), lon = Number(body.longitude);
    const accuracy = Number(body.accuracyM ?? 12);
    const dist = distanceM(lat, lon, pu.latitude, pu.longitude);
    await db.insert(gpsObservations).values({
      submissionId: created.id, latitude: lat, longitude: lon, accuracyM: accuracy, distanceM: Math.round(dist),
      permissionStatus: "granted",
      verificationStatus: accuracy > 50 ? "low_accuracy" : dist > 250 ? "outside_boundary" : "within_boundary",
      deviceId: String(body.deviceId ?? "MOB-FIELD-01"), observedAt: submittedAt,
    });
  }
  await db.insert(syncQueue).values({ clientId, payload: { reference, capturedOffline: Boolean(body.capturedOffline), document: doc }, status: "synced", attempts: 1 });
  await db.insert(notifications).values({ channel: "in_app", title: "Submission received", body: `${reference} from ${pu.name} acknowledged by the server.`, category: "submission", recipient: "all" });
  await appendAudit({ actor: String(body.agentName ?? "Field agent"), action: "RESULT_SUBMITTED", entityType: "submission", entityId: reference, detail: `Original figures received for ${pu.code} via ${created.source}${body.capturedOffline ? " (offline queue sync)" : ""}. Original record immutable.` });
  return Response.json({ ok: true, duplicate: false, reference, id: created.id, status: created.status, reconciles: computed === declaredValid });
}
