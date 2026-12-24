import { getDataset, fmt } from "@/lib/data";
import { summary, partyTotals, collationBy, incidentSummary, statusCounts, gpsSummary } from "@/lib/analytics";

type Answer = { answer: string; metrics?: { label: string; value: string }[]; table?: { headers: string[]; rows: string[][] }; queries: string[]; note: string };

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const q = String(body.question ?? "").toLowerCase();
  const d = await getDataset();
  const s = summary(d);
  const note = "Derived from controlled read-only queries over the simulation database. No record was modified; estimates are never presented as certified outcomes.";
  let out: Answer;

  if (/lga|coverage|reporting status|progress|across/.test(q)) {
    const rows = collationBy(d, "lga");
    out = {
      answer: `Reporting status across ${rows.length} LGAs: ${s.reportingPUs} of ${s.totalPUs} polling units have submitted (${s.coverage.toFixed(1)}%). ${s.approved} submissions are approved for aggregation; ${s.pending} remain in the verification pipeline.`,
      metrics: [{ label: "Coverage", value: `${s.coverage.toFixed(1)}%` }, { label: "Approved", value: String(s.approved) }, { label: "Pending", value: String(s.pending) }],
      table: { headers: ["LGA", "State", "Polling units", "Reported", "Approved", "Coverage"], rows: rows.map((r) => [r.name, r.stateName ?? "", String(r.totalPUs), String(r.reporting), String(r.approved), `${r.coverage.toFixed(0)}%`]) },
      queries: ["polling_units.aggregate_by_lga", "result_submissions.count_by_status", "verification_records.approved_only"],
      note,
    };
  } else if (/result sheet|document|upload|extract|ocr|compare|manual/.test(q)) {
    const diffs = d.entries.filter((e) => e.extractedVotes != null && e.extractedVotes !== e.votes);
    out = {
      answer: `${s.documents} result sheet documents have been ingested and ${s.ocrCount} OCR extractions completed. ${diffs.length} extracted party fields differ from the manual agent entry and are flagged for human interpretation. AI-extracted figures never become verified results automatically.`,
      metrics: [{ label: "Documents", value: String(s.documents) }, { label: "OCR jobs", value: String(s.ocrCount) }, { label: "Discrepancies", value: String(diffs.length) }],
      table: { headers: ["Extraction", "Detail"], rows: d.ocrs.filter((o) => o.status === "low_confidence").slice(0, 8).map((o) => [o.engine, `Confidence ${(o.confidence * 100).toFixed(0)}% · routed to human review`]) },
      queries: ["result_documents.count", "ocr_extractions.low_confidence", "result_entries.compare_manual_vs_extracted"],
      note,
    };
  } else if (/verification|outstanding|pending|dispute|reject/.test(q)) {
    const c = statusCounts(d);
    out = {
      answer: `${s.pending} submissions are awaiting human review or processing, ${c.disputed ?? 0} are disputed and ${c.rejected ?? 0} rejected. Disputed records remain fully accessible with their original figures, evidence and review history.`,
      metrics: [{ label: "Awaiting verification", value: String(c.awaiting_verification ?? 0) }, { label: "Processing", value: String(c.processing ?? 0) }, { label: "Disputed", value: String(c.disputed ?? 0) }, { label: "Approved", value: String(s.approved) }],
      table: { headers: ["Reference", "Polling unit", "Status"], rows: d.submissions.filter((x) => ["awaiting_verification", "processing", "disputed"].includes(x.status)).slice(0, 10).map((x) => [x.reference, d.pollingUnits.find((p) => p.id === x.pollingUnitId)?.name ?? "", x.status.replaceAll("_", " ")]) },
      queries: ["result_submissions.filter_pending", "verification_records.history"],
      note,
    };
  } else if (/ward|breakdown|result|vote|party|leading/.test(q)) {
    const p = partyTotals(d);
    const wards = collationBy(d, "ward").slice(0, 10);
    out = {
      answer: `Verified collation from ${s.approved} approved submissions totals ${fmt(s.votes)} valid votes. Leading share: ${[...p].sort((a, b) => b.votes - a.votes)[0]?.abbreviation} at ${[...p].sort((a, b) => b.votes - a.votes)[0]?.share.toFixed(1)}%. These are observed, verified figures — not an official declaration.`,
      metrics: p.map((x) => ({ label: x.abbreviation, value: fmt(x.votes) })),
      table: { headers: ["Ward", "Approved", "Total", "Leader"], rows: wards.map((w) => [w.name, String(w.approved), fmt(w.total), w.leader]) },
      queries: ["result_entries.sum_approved_by_party", "collation.by_ward"],
      note,
    };
  } else if (/incident|emergency|alert/.test(q)) {
    const inc = incidentSummary(d);
    out = {
      answer: `${s.totalIncidents} incident reports recorded, ${inc.open} open and ${inc.critical} critical. Individual reporter locations are available only in the restricted safety interface.`,
      metrics: inc.byStatus.map((x) => ({ label: x.name.replaceAll("_", " "), value: String(x.count) })),
      table: { headers: ["Category", "Reports"], rows: inc.byCategory.map((x) => [x.name, String(x.count)]) },
      queries: ["incident_reports.aggregate_by_category", "incident_reports.aggregate_by_status"],
      note,
    };
  } else if (/gps|location|geospatial|map/.test(q)) {
    const g = gpsSummary(d);
    out = {
      answer: `${s.gpsRecords} GPS observations recorded; ${s.gpsFlagged} require attention or manual review. Location records are supporting evidence only and are treated confidentially.`,
      metrics: g.map((x) => ({ label: x.name.replaceAll("_", " "), value: String(x.count) })),
      queries: ["gps_observations.aggregate_by_verification_status"],
      note,
    };
  } else if (/situation report|summary|today|brief/.test(q)) {
    out = {
      answer: `Situation summary (generated ${new Date().toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} WAT): ${s.coverage.toFixed(1)}% polling unit coverage (${s.reportingPUs}/${s.totalPUs}); ${s.approved} submissions approved for aggregation; ${s.pending} awaiting verification; ${s.openIncidents} open incidents; ${fmt(s.votes)} verified valid votes. Data source: independent agent observations, simulated dataset.`,
      metrics: [{ label: "Coverage", value: `${s.coverage.toFixed(1)}%` }, { label: "Approved", value: String(s.approved) }, { label: "Pending", value: String(s.pending) }, { label: "Open incidents", value: String(s.openIncidents) }, { label: "Verified votes", value: fmt(s.votes) }],
      queries: ["overview.summary", "reporting_progress.timeline", "incident_reports.open_count"],
      note: `${note} Limitations: partial reporting is not representative of the full polling unit universe.`,
    };
  } else {
    out = {
      answer: "I can answer questions using controlled database queries. Try: reporting status across all LGAs; how many result sheets were submitted; summarise outstanding verification cases; breakdown of verified results by ward; generate today's situation report; compare manual entry with extracted figures; incident status; GPS verification status.",
      metrics: [{ label: "Polling units", value: String(s.totalPUs) }, { label: "Submissions", value: String(s.reportingPUs) }, { label: "Approved", value: String(s.approved) }],
      queries: ["assistant.capabilities"],
      note,
    };
  }
  return Response.json({ ok: true, ...out, generatedAt: new Date().toISOString() });
}
