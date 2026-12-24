import Link from "next/link";
import { getDataset, fmt, fmtDate } from "@/lib/data";
import { PageHeader, Card, Stat, Badge, Note } from "@/components/ui";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const actor = String(sp.actor ?? "all");
  const d = await getDataset();
  const logs = [...d.auditLogs].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const actors = [...new Set(logs.map((l) => l.actor))].sort();
  const shown = actor === "all" ? logs : logs.filter((l) => l.actor === actor);
  const ordered = [...logs].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return (
    <>
      <PageHeader eyebrow="Module 15 · Audit & accountability" title="Audit logs" description="Append-only, hash-chained platform activity. No administrator can silently alter historical submissions or erase a verification decision." actions={<Link href="/api/export?type=audit" className="btn"><Icon name="download" size={14} /> Export audit trail</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Audit events" value={fmt(logs.length)} meta="Append-only records" />
        <Stat label="Distinct actors" value={fmt(actors.length)} meta="Users, officers & system" />
        <Stat label="Hash chain length" value={fmt(ordered.length)} meta="SHA-256 linked entries" tone="good" />
        <Stat label="Verification decisions" value={fmt(logs.filter((l) => l.action.startsWith("RESULT_")).length)} meta="Traceable outcome events" />
      </div>
      <div className="mb-4"><Note tone="accent"><strong>Integrity model.</strong> Each event stores a SHA-256 digest derived from the previous event and the event payload. Combined with protected backups, this makes later manipulation of the history detectable. The original submission, AI extraction, verified result and aggregation are stored separately.</Note></div>
      <Card className="mb-4" title="Filter activity" sub="Narrow the trail by actor">
        <form method="get" className="flex flex-wrap items-end gap-3"><div className="w-[240px]"><label className="field-label">Actor</label><select name="actor" className="select" defaultValue={actor}><option value="all">All actors</option>{actors.map((a) => <option key={a} value={a}>{a}</option>)}</select></div><button className="btn btn-primary" type="submit">Apply</button><Link href="/audit" className="btn">Reset</Link></form>
      </Card>
      <Card title="Activity history" sub={`${shown.length} events · newest first`} bodyClass="p-0">
        <div className="overflow-x-auto scroll-thin"><table className="table"><thead><tr><th>Timestamp (WAT)</th><th>Actor</th><th>Action</th><th>Entity</th><th>Detail</th><th>Hash</th></tr></thead><tbody>
          {shown.map((l) => <tr key={l.id}><td className="text-[11px] whitespace-nowrap">{fmtDate(l.createdAt)}</td><td className="font-medium text-[var(--ink)] whitespace-nowrap">{l.actor}</td><td><Badge tone={l.action.includes("DISPUTED") || l.action.includes("REJECTED") ? "bad" : l.action.includes("APPROVED") || l.action.includes("VERIFIED") ? "good" : "neutral"}>{l.action.replaceAll("_", " ")}</Badge></td><td className="mono text-[10.5px]">{l.entityId}</td><td className="text-[11.5px] max-w-[420px]">{l.detail}</td><td className="mono text-[10px] text-[var(--muted)]">{l.hash.slice(0, 12)}…</td></tr>)}
        </tbody></table></div>
      </Card>
    </>
  );
}
