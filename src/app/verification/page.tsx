import { getDataset, fmt } from "@/lib/data";
import { validationFlags, summary } from "@/lib/analytics";
import { PageHeader, Stat, Card } from "@/components/ui";
import { VerificationClient, type ReviewRow } from "@/components/verification-client";
import { currentRole } from "@/lib/audit";

export const dynamic = "force-dynamic";

export default async function VerificationPage() {
  const d = await getDataset();
  const role = await currentRole();
  const s = summary(d);
  const officer = role === "verification_officer" ? "Fatima Bello" : "Chidi Okafor";
  const pending = d.submissions.filter((x) => ["awaiting_verification", "processing", "received"].includes(x.status));
  const rows: ReviewRow[] = [...pending].sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime()).map((sub) => {
    const pu = d.pollingUnits.find((p) => p.id === sub.pollingUnitId);
    const doc = d.documents.find((x) => x.submissionId === sub.id);
    const ocr = d.ocrs.find((x) => x.submissionId === sub.id);
    const entries = d.entries.filter((e) => e.submissionId === sub.id);
    return {
      id: sub.id, reference: sub.reference, puName: pu?.name ?? sub.pollingUnitId, puCode: pu?.code ?? "",
      lga: d.lgas.find((x) => x.id === pu?.lgaId)?.name ?? "—", state: d.states.find((x) => x.id === pu?.stateId)?.name ?? "—",
      status: sub.status, submittedAt: sub.submittedAt.toISOString(),
      votes: Object.fromEntries(entries.map((e) => [e.partyId, e.votes])),
      extracted: Object.fromEntries(entries.map((e) => [e.partyId, e.extractedVotes])),
      valid: sub.totalValidVotes, rejected: sub.rejectedVotes, cast: sub.totalVotesCast,
      flags: validationFlags(d, sub.id), docName: doc?.fileName ?? null, confidence: ocr?.confidence ?? null,
      gpsStatus: d.gps.find((g) => g.submissionId === sub.id)?.verificationStatus ?? null, officer,
    };
  });
  const decisions = [...d.verifications].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 8);

  return (
    <>
      <PageHeader eyebrow="Module 5 · Human review" title="Verification queue" description="Submitted → received → processing → awaiting verification → approved / disputed / rejected → aggregation. AI extraction assists, but only an authorised officer decides." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Outstanding cases" value={fmt(s.pending)} tone="warn" meta="Awaiting human review or processing" />
        <Stat label="Human-verified" value={fmt(s.verified)} tone="good" meta="Includes approved records" />
        <Stat label="Disputed / rejected" value={fmt(s.disputed)} tone="bad" meta="Retained for audit" />
        <Stat label="Decision records" value={fmt(d.verifications.length)} meta="Append-only review history" />
      </div>
      <VerificationClient rows={rows} role={role} officer={officer} />
      <Card className="mt-4" title="Recent verification decisions" sub="Officer, outcome and reason are retained in the audit trail" bodyClass="p-0">
        <div className="overflow-x-auto scroll-thin"><table className="table"><thead><tr><th>Decision</th><th>Officer</th><th>Reason</th><th>From status</th><th>Recorded</th></tr></thead><tbody>
          {decisions.map((v) => <tr key={v.id}><td className="font-semibold capitalize text-[var(--ink)]">{v.decision.replaceAll("_", " ")}</td><td>{v.officerName}</td><td className="max-w-[420px] text-[11.5px]">{v.reason}</td><td className="capitalize">{v.previousStatus?.replaceAll("_", " ")}</td><td className="text-[11px] whitespace-nowrap">{v.createdAt.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}</td></tr>)}
        </tbody></table></div>
      </Card>
    </>
  );
}
