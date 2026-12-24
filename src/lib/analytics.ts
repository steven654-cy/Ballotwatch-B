import type { Dataset } from "@/lib/data";
import { pct } from "@/lib/data";

export type PartyTotal = { partyId: string; abbreviation: string; name: string; color: string; votes: number; share: number };

export function entriesFor(d: Dataset, submissionId: string) {
  return d.entries.filter((e) => e.submissionId === submissionId);
}

export function approvedSubmissions(d: Dataset) {
  return d.submissions.filter((x) => x.status === "approved");
}

export function partyTotals(d: Dataset, subs = approvedSubmissions(d)): PartyTotal[] {
  const ids = new Set(subs.map((x) => x.id));
  const totals = new Map<string, number>();
  d.entries.filter((e) => ids.has(e.submissionId)).forEach((e) => totals.set(e.partyId, (totals.get(e.partyId) ?? 0) + e.votes));
  const overall = [...totals.values()].reduce((a, b) => a + b, 0);
  return d.parties.map((p) => ({
    partyId: p.id,
    abbreviation: p.abbreviation,
    name: p.name,
    color: p.color,
    votes: totals.get(p.id) ?? 0,
    share: pct(totals.get(p.id) ?? 0, overall),
  }));
}

export function statusCounts(d: Dataset) {
  const counts: Record<string, number> = {};
  d.submissions.forEach((x) => { counts[x.status] = (counts[x.status] ?? 0) + 1; });
  return counts;
}

export function summary(d: Dataset) {
  const counts = statusCounts(d);
  const approved = counts.approved ?? 0;
  const verified = approved + (counts.verified ?? 0);
  const pending = (counts.awaiting_verification ?? 0) + (counts.processing ?? 0) + (counts.received ?? 0);
  const disputed = (counts.disputed ?? 0) + (counts.rejected ?? 0);
  const openIncidents = d.incidents.filter((i) => i.status !== "resolved").length;
  const totals = partyTotals(d);
  const votes = totals.reduce((a, b) => a + b.votes, 0);
  return {
    totalPUs: d.pollingUnits.length,
    assignedAgents: d.users.filter((u) => u.roleId === "field_agent" && u.status === "active").length,
    reportingPUs: d.submissions.length,
    missingPUs: d.pollingUnits.length - d.submissions.length,
    coverage: pct(d.submissions.length, d.pollingUnits.length),
    approved,
    verified,
    pending,
    disputed,
    documents: d.documents.length,
    ocrCount: d.ocrs.length,
    openIncidents,
    totalIncidents: d.incidents.length,
    votes,
    rejectedVotes: approvedSubmissions(d).reduce((a, b) => a + b.rejectedVotes, 0),
    totalVotesCast: approvedSubmissions(d).reduce((a, b) => a + b.totalVotesCast, 0),
    gpsRecords: d.gps.length,
    gpsFlagged: d.gps.filter((g) => g.verificationStatus !== "within_boundary").length,
    syncRecords: d.syncQueue.length,
    counts,
  };
}

export type CollationRow = {
  id: string;
  name: string;
  stateName?: string;
  totalPUs: number;
  reporting: number;
  approved: number;
  coverage: number;
  votes: Record<string, number>;
  total: number;
  leader: string;
};

export function collationBy(d: Dataset, level: "state" | "lga" | "ward"): CollationRow[] {
  const units: { id: string; name: string; stateName?: string }[] = level === "state" ? d.states.map((x) => ({ id: x.id, name: x.name }))
    : level === "lga" ? d.lgas.map((x) => ({ id: x.id, name: x.name, stateName: d.states.find((s) => s.id === x.stateId)?.name }))
      : d.wards.map((x) => ({ id: x.id, name: x.name, stateName: d.states.find((s) => s.id === d.lgas.find((l) => l.id === x.lgaId)?.stateId)?.name }));
  const key = (pu: Dataset["pollingUnits"][number]) => level === "state" ? pu.stateId : level === "lga" ? pu.lgaId : pu.wardId;
  const subs = d.submissions;
  return units.map((u) => {
    const pus = d.pollingUnits.filter((p) => key(p) === u.id);
    const puIds = new Set(pus.map((p) => p.id));
    const rows = subs.filter((x) => puIds.has(x.pollingUnitId));
    const ok = rows.filter((x) => x.status === "approved");
    const okIds = new Set(ok.map((x) => x.id));
    const votes: Record<string, number> = {};
    d.parties.forEach((p) => { votes[p.id] = 0; });
    d.entries.filter((e) => okIds.has(e.submissionId)).forEach((e) => { votes[e.partyId] += e.votes; });
    const total = Object.values(votes).reduce((a, b) => a + b, 0);
    const leader = d.parties.reduce((best, p) => (votes[p.id] > (votes[best.id] ?? 0) ? p : best), d.parties[0]);
    return { id: u.id, name: u.name, stateName: u.stateName, totalPUs: pus.length, reporting: rows.length, approved: ok.length, coverage: pct(rows.length, pus.length), votes, total, leader: leader?.abbreviation ?? "—" };
  }).sort((a, b) => b.total - a.total);
}

export function progressTimeline(d: Dataset) {
  const times = d.submissions.map((x) => x.submittedAt.getTime());
  if (!times.length) return [];
  const min = Math.min(...times);
  const max = Math.max(Date.now(), ...times);
  const buckets = 12;
  const step = (max - min) / buckets;
  return Array.from({ length: buckets }, (_, i) => {
    const t = min + step * (i + 1);
    return {
      label: new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }),
      received: d.submissions.filter((x) => x.submittedAt.getTime() <= t).length,
      approved: d.submissions.filter((x) => x.status === "approved" && x.updatedAt.getTime() <= t).length,
    };
  });
}

export function validationFlags(d: Dataset, submissionId: string): string[] {
  const sub = d.submissions.find((x) => x.id === submissionId);
  if (!sub) return [];
  const flags: string[] = [];
  const es = entriesFor(d, submissionId);
  const sum = es.reduce((a, b) => a + b.votes, 0);
  if (sum !== sub.totalValidVotes) flags.push(`Party totals (${sum}) do not reconcile with total valid votes (${sub.totalValidVotes}).`);
  if (sub.totalValidVotes + sub.rejectedVotes !== sub.totalVotesCast) flags.push("Valid + rejected votes do not equal total votes cast.");
  if (sub.accreditation < sub.totalVotesCast) flags.push("Accreditation figure is lower than total votes cast.");
  const diffs = es.filter((e) => e.extractedVotes != null && e.extractedVotes !== e.votes);
  if (diffs.length) flags.push(`Document extraction differs from manual entry on ${diffs.length} party field${diffs.length > 1 ? "s" : ""}.`);
  const doc = d.documents.find((x) => x.submissionId === submissionId);
  if (!doc) flags.push("No result sheet document attached.");
  else if (doc.quality === "poor") flags.push("Document image quality flagged as poor.");
  const ocr = d.ocrs.find((x) => x.submissionId === submissionId);
  if (ocr && ocr.status === "low_confidence") flags.push("Low-confidence extraction — human interpretation required.");
  const g = d.gps.find((x) => x.submissionId === submissionId);
  if (!g) flags.push("Missing GPS observation for this submission.");
  else if (g.verificationStatus !== "within_boundary") flags.push(`Location status: ${g.verificationStatus.replaceAll("_", " ")}.`);
  if (sub.source === "ussd") flags.push("USSD observation is not equivalent to a verified result sheet.");
  return flags;
}

export function projection(d: Dataset) {
  const ok = approvedSubmissions(d);
  const totals = partyTotals(d);
  const approvedPUIds = new Set(ok.map((x) => x.pollingUnitId));
  const coveredVoters = ok.reduce((a, b) => a + (d.pollingUnits.find((p) => p.id === b.pollingUnitId)?.registeredVoters ?? 0), 0);
  const allVoters = d.pollingUnits.reduce((a, b) => a + b.registeredVoters, 0);
  const turnout = ok.length ? ok.reduce((a, b) => a + b.totalVotesCast, 0) / coveredVoters : 0;
  const scale = coveredVoters > 0 ? allVoters / coveredVoters : 1;
  const scenario = totals.map((t) => ({ ...t, estimate: Math.round(t.votes * scale), margin: Math.round(t.votes * scale * 0.085) }));
  return {
    scenario,
    coveredVoters,
    allVoters,
    voterCoverage: pct(coveredVoters, allVoters),
    turnout,
    approvedUnits: ok.length,
    missingUnits: d.pollingUnits.length - approvedPUIds.size,
    scale,
  };
}

export function incidentSummary(d: Dataset) {
  const byCategory = [...new Set(d.incidents.map((i) => i.category))].map((c) => ({ name: c, count: d.incidents.filter((i) => i.category === c).length }));
  const byStatus = ["reported", "acknowledged", "under_review", "resolved"].map((st) => ({ name: st, count: d.incidents.filter((i) => i.status === st).length }));
  return { byCategory, byStatus, open: d.incidents.filter((i) => i.status !== "resolved").length, critical: d.incidents.filter((i) => i.severity === "critical" && i.status !== "resolved").length };
}

export function gpsSummary(d: Dataset) {
  const statuses = ["within_boundary", "outside_boundary", "low_accuracy", "manual_review", "missing"];
  return statuses.map((name) => ({ name, count: d.gps.filter((g) => g.verificationStatus === name).length }));
}
