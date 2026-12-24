import { getDataset, fmt, STATUS_LABELS } from "@/lib/data";
import { collationBy, partyTotals, summary, validationFlags } from "@/lib/analytics";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;

export async function GET(req: Request) {
  const type = new URL(req.url).searchParams.get("type") ?? "overview";
  const d = await getDataset();
  const s = summary(d);
  const puName = (id: string) => d.pollingUnits.find((p) => p.id === id)?.name ?? id;
  let headers: string[] = [];
  let rows: (string | number)[][] = [];
  let filename = type;

  switch (type) {
    case "overview":
      headers = ["Metric", "Value", "Source / limitation"];
      rows = [
        ["Election", "2026 National Collation Simulation", "Simulated demonstration dataset"],
        ["Generated at", new Date().toISOString(), "Server time"],
        ["Total polling units", s.totalPUs, "Polling unit directory"],
        ["Polling units with submissions", s.reportingPUs, "result_submissions"],
        ["Reporting coverage %", s.coverage.toFixed(1), "Reported / registered polling units"],
        ["Approved for aggregation", s.approved, "Human-verified records only"],
        ["Pending verification", s.pending, "Received, processing or awaiting verification"],
        ["Disputed / rejected", s.disputed, "Retained for audit"],
        ["Verified valid votes", s.votes, "Deterministic sum of approved submissions"],
        ["Rejected votes", s.rejectedVotes, "Approved submissions"],
        ["Documents ingested", s.documents, "Result sheet images"],
        ["GPS observations", s.gpsRecords, "Confidential supporting evidence"],
        ["Open incidents", s.openIncidents, "Aggregated incident statistics"],
        ["Data source", "Independent agent observations (simulated)", "Not an official INEC result"],
      ];
      break;
    case "results": {
      const p = partyTotals(d);
      headers = ["Party", "Abbreviation", "Approved votes", "Share %", "Basis"];
      rows = p.map((x) => [x.name, x.abbreviation, x.votes, x.share.toFixed(2), "Sum of approved submissions only"]);
      rows.push(["TOTAL", "", s.votes, "100.00", "Deterministic collation"]);
      break;
    }
    case "polling-units":
      headers = ["PU ID", "Official code", "Name", "State", "LGA", "Ward", "Registered voters", "Latitude", "Longitude", "Address"];
      rows = d.pollingUnits.map((p) => [p.id, p.code, p.name, d.states.find((x) => x.id === p.stateId)?.name ?? "", d.lgas.find((x) => x.id === p.lgaId)?.name ?? "", d.wards.find((x) => x.id === p.wardId)?.name ?? "", p.registeredVoters, p.latitude.toFixed(5), p.longitude.toFixed(5), p.address ?? ""]);
      break;
    case "submissions":
    case "verification":
      headers = ["Reference", "Polling unit", "Status", "Source", "Accreditation", "Valid votes", "Rejected", "Total cast", "Document", "Sync", "Submitted (WAT)", "Flags"];
      rows = d.submissions.map((x) => [x.reference, puName(x.pollingUnitId), STATUS_LABELS[x.status] ?? x.status, x.source, x.accreditation, x.totalValidVotes, x.rejectedVotes, x.totalVotesCast, x.documentAttached ? "attached" : "none", x.syncStatus, x.submittedAt.toISOString(), validationFlags(d, x.id).join(" | ")]);
      break;
    case "incidents":
      headers = ["Reference", "Category", "Severity", "Status", "Polling unit", "Description", "Location shared", "Officer", "Occurred (WAT)"];
      rows = d.incidents.map((x) => [x.reference, x.category, x.severity, x.status, x.pollingUnitId ? puName(x.pollingUnitId) : "", x.description, x.locationShared ? "yes" : "no", x.assignedOfficer ?? "", x.occurredAt.toISOString()]);
      break;
    case "audit":
      headers = ["Timestamp", "Actor", "Action", "Entity", "Entity ID", "Detail", "SHA-256 hash"];
      rows = [...d.auditLogs].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((x) => [x.createdAt.toISOString(), x.actor, x.action, x.entityType, x.entityId, x.detail, x.hash]);
      break;
    case "agents":
      headers = ["Name", "Email", "Role", "Scope", "Status", "MFA", "Device", "Assignments", "Submissions"];
      rows = d.users.map((u) => [u.name, u.email, u.roleId, u.stateId ?? "National", u.status, u.mfaEnabled ? "enabled" : "disabled", u.deviceId ?? "", d.assignments.filter((a) => a.userId === u.id).length, d.submissions.filter((x) => x.agentId === u.id).length]);
      break;
    case "gps":
      headers = ["Submission", "Polling unit", "Latitude", "Longitude", "Accuracy (m)", "Distance (m)", "Verification status", "Device", "Observed"];
      rows = d.gps.map((g) => { const sub = d.submissions.find((x) => x.id === g.submissionId); return [sub?.reference ?? "", sub ? puName(sub.pollingUnitId) : "", g.latitude?.toFixed(5) ?? "", g.longitude?.toFixed(5) ?? "", g.accuracyM?.toFixed(1) ?? "", g.distanceM?.toFixed(0) ?? "", g.verificationStatus, g.deviceId ?? "", g.observedAt.toISOString()]; });
      break;
    case "coverage":
      headers = ["LGA", "State", "Polling units", "Reported", "Approved", "Coverage %", "Approved votes"];
      rows = collationBy(d, "lga").map((r) => [r.name, r.stateName ?? "", r.totalPUs, r.reporting, r.approved, r.coverage.toFixed(1), fmt(r.total)]);
      break;
    case "reports":
      headers = ["Title", "Category", "Format", "Scope", "Generated by", "Rows", "Generated at"];
      rows = d.reports.map((r) => [r.title, r.category, r.format, r.scope, r.generatedBy, r.rowCount, r.generatedAt.toISOString()]);
      break;
    default:
      return Response.json({ ok: false, error: "Unknown export type" }, { status: 400 });
  }
  const csv = [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(`\uFEFF${csv}`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ballotwatch-${filename}.csv"` },
  });
}
