import Link from "next/link";
import { getDataset, fmt } from "@/lib/data";
import { validationFlags, summary } from "@/lib/analytics";
import { PageHeader, Stat, Note } from "@/components/ui";
import { SubmissionsClient, type SubmissionRow } from "@/components/submissions-client";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function SubmissionsPage() {
  const d = await getDataset();
  const s = summary(d);
  const rows: SubmissionRow[] = [...d.submissions].sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime()).map((sub) => {
    const pu = d.pollingUnits.find((p) => p.id === sub.pollingUnitId);
    const agent = d.users.find((u) => u.id === sub.agentId);
    const doc = d.documents.find((x) => x.submissionId === sub.id);
    const ocr = d.ocrs.find((x) => x.submissionId === sub.id);
    const gps = d.gps.find((x) => x.submissionId === sub.id);
    const entries = d.entries.filter((e) => e.submissionId === sub.id);
    return {
      id: sub.id, reference: sub.reference, puName: pu?.name ?? sub.pollingUnitId, puCode: pu?.code ?? "",
      state: d.states.find((x) => x.id === pu?.stateId)?.name ?? "—",
      lga: d.lgas.find((x) => x.id === pu?.lgaId)?.name ?? "—",
      ward: d.wards.find((x) => x.id === pu?.wardId)?.name ?? "—",
      status: sub.status, source: sub.source, agent: agent?.name ?? "Unassigned", submittedAt: sub.submittedAt.toISOString(), syncStatus: sub.syncStatus,
      accreditation: sub.accreditation, valid: sub.totalValidVotes, rejected: sub.rejectedVotes, cast: sub.totalVotesCast,
      votes: Object.fromEntries(entries.map((e) => [e.partyId, e.votes])),
      extracted: Object.fromEntries(entries.map((e) => [e.partyId, e.extractedVotes])),
      flags: validationFlags(d, sub.id), docName: doc?.fileName ?? null, docQuality: doc?.quality ?? null,
      ocrConfidence: ocr?.confidence ?? null, ocrEngine: ocr?.engine ?? null,
      gps: gps ? { status: gps.verificationStatus, lat: gps.latitude, lon: gps.longitude, accuracy: gps.accuracyM, distance: gps.distanceM } : null,
      observations: sub.observations ?? "",
      history: d.verifications.filter((v) => v.submissionId === sub.id).map((v) => ({ officer: v.officerName, decision: v.decision, reason: v.reason ?? "", date: v.createdAt.toISOString() })),
    };
  });

  return (
    <>
      <PageHeader eyebrow="Incoming field data" title="Submissions" description="Original polling unit figures, result sheet documents, AI extraction and validation outcomes in one auditable register." actions={<Link href="/api/export?type=submissions" className="btn"><Icon name="download" size={14} /> Export register</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Submissions received" value={fmt(s.reportingPUs)} meta="Unique polling unit reports" />
        <Stat label="Documents ingested" value={fmt(s.documents)} meta={`${s.ocrCount} OCR extractions completed`} />
        <Stat label="Automated flags" value={fmt(rows.reduce((a, b) => a + b.flags.length, 0))} meta="Validation & extraction checks" tone="warn" />
        <Stat label="Offline syncs" value={fmt(s.syncRecords)} meta="Idempotent, duplicate-safe" tone="good" />
      </div>
      <div className="mb-4"><Note tone="accent"><strong>Original records are immutable.</strong> Corrections and human decisions are stored as separate verification and audit events, preserving the original agent entry and document extraction confidence.</Note></div>
      <SubmissionsClient rows={rows} />
    </>
  );
}
