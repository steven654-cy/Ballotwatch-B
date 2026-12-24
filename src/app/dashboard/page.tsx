import Link from "next/link";
import { getDataset, fmt, fmtDate, pct, STATUS_LABELS, STATUS_TONES } from "@/lib/data";
import { summary, partyTotals, progressTimeline, collationBy, incidentSummary } from "@/lib/analytics";
import { PageHeader, Card, Stat, Badge, Progress, Note, StatusBadge, LineChart, PartyBars } from "@/components/ui";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const d = await getDataset();
  const s = summary(d);
  const parties = partyTotals(d);
  const timeline = progressTimeline(d);
  const states = collationBy(d, "state");
  const inc = incidentSummary(d);
  const recent = [...d.submissions].sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime()).slice(0, 7);
  const audit = [...d.auditLogs].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="Situation room · 2026 National Collation Simulation"
        title="Election overview"
        description="Independent observation, verification and collation across the polling unit hierarchy. All figures in this environment are simulated for system demonstration."
        actions={<><Badge tone="info" dot>Simulation data</Badge><Link href="/api/export?type=overview" className="btn"><Icon name="download" size={14} /> Export summary</Link></>}
      />

      <div className="mb-5"><Note tone="accent"><strong>Data provenance.</strong> Verified result totals include only submissions <em>approved for aggregation</em> after human review. Submitted, processing, disputed and statistically projected figures are held separately and never presented as certified outcomes.</Note></div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5 mb-5">
        <Stat label="Reporting coverage" value={`${s.coverage.toFixed(1)}%`} tone="good" meta={`${s.reportingPUs} of ${s.totalPUs} polling units reported`} detail={<div className="mt-3"><Progress value={s.coverage} /></div>} />
        <Stat label="Approved for aggregation" value={fmt(s.approved)} tone="good" meta={`${fmt(s.verified)} human-verified submissions`} />
        <Stat label="Pending verification" value={fmt(s.pending)} tone="warn" meta={`${s.documents} result sheet documents ingested`} />
        <Stat label="Open incidents" value={fmt(s.openIncidents)} tone={inc.critical > 0 ? "bad" : "warn"} meta={`${inc.critical} critical · ${s.totalIncidents} reports total`} />
        <Stat label="Verified votes counted" value={fmt(s.votes)} meta={`${fmt(s.rejectedVotes)} rejected · ${fmt(s.totalVotesCast)} cast`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card className="xl:col-span-2" title="Reporting progress" sub="Cumulative submissions received and approved for aggregation over the reporting window" actions={<Badge tone="neutral">12 intervals</Badge>}>
          <LineChart data={timeline} series={[{ key: "received", label: "Submissions received", color: "#2F6FA8" }, { key: "approved", label: "Approved for aggregation", color: "#0f6b57" }]} height={190} />
        </Card>
        <Card title="Verified results by party" sub="Deterministic sum of approved submissions only" actions={<Link href="/results" className="text-[11px] font-semibold text-[var(--accent)] flex items-center gap-1">Collation <Icon name="arrow" size={13} /></Link>}>
          <PartyBars rows={parties} />
          <div className="hairline my-5" />
          <div className="flex justify-between text-[11.5px]"><span className="text-[var(--ink-2)]">Total approved valid votes</span><span className="font-semibold tnum">{fmt(s.votes)}</span></div>
          <div className="flex justify-between text-[11.5px] mt-2"><span className="text-[var(--ink-2)]">Approved polling units</span><span className="font-semibold tnum">{s.approved} / {s.totalPUs}</span></div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card className="xl:col-span-2" title="Reporting coverage by state" sub="Polling units with a submission, approved units and coverage of the registered universe" bodyClass="p-0" actions={<Link href="/polling-units" className="text-[11px] font-semibold text-[var(--accent)]">Directory →</Link>}>
          <div className="overflow-x-auto scroll-thin">
            <table className="table">
              <thead><tr><th>State / FCT</th><th className="num">Polling units</th><th className="num">Reported</th><th className="num">Approved</th><th style={{ width: 160 }}>Coverage</th></tr></thead>
              <tbody>
                {states.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-[var(--ink)]">{r.name}</td>
                    <td className="num">{r.totalPUs}</td>
                    <td className="num">{r.reporting}</td>
                    <td className="num">{r.approved}</td>
                    <td><div className="flex items-center gap-2"><Progress value={r.coverage} /><span className="text-[11px] tnum w-10 text-right">{r.coverage.toFixed(0)}%</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Verification pipeline" sub="Submission lifecycle — original records are never overwritten">
          <div className="space-y-3.5">
            {Object.keys(STATUS_LABELS).filter((k) => (s.counts[k] ?? 0) > 0).map((k) => (
              <div key={k}>
                <div className="flex items-center justify-between text-[11.5px] mb-1.5">
                  <span className="text-[var(--ink-2)]">{STATUS_LABELS[k]}</span>
                  <span className="font-semibold tnum">{s.counts[k]}</span>
                </div>
                <Progress value={pct(s.counts[k] ?? 0, s.reportingPUs)} color={STATUS_TONES[k] === "bad" ? "var(--red)" : STATUS_TONES[k] === "warn" ? "var(--amber)" : "var(--accent)"} />
              </div>
            ))}
          </div>
          <div className="hairline my-5" />
          <div className="grid grid-cols-2 gap-3 text-center">
            <div><div className="text-[18px] font-semibold tnum">{s.gpsRecords}</div><div className="text-[10.5px] text-[var(--muted)] mt-1">GPS observations</div></div>
            <div><div className="text-[18px] font-semibold tnum">{s.ocrCount}</div><div className="text-[10.5px] text-[var(--muted)] mt-1">OCR extractions</div></div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Latest submissions" sub="Incoming results from field agents, observers and alternative channels" bodyClass="p-0" actions={<Link href="/submissions" className="text-[11px] font-semibold text-[var(--accent)]">View all →</Link>}>
          <div className="overflow-x-auto scroll-thin">
            <table className="table">
              <thead><tr><th>Reference</th><th>Polling unit</th><th>Status</th><th>Channel</th><th className="num">Valid votes</th><th>Submitted</th></tr></thead>
              <tbody>
                {recent.map((r) => {
                  const pu = d.pollingUnits.find((p) => p.id === r.pollingUnitId);
                  return (
                    <tr key={r.id}>
                      <td className="mono font-semibold text-[var(--ink)]">{r.reference}</td>
                      <td>{pu?.name ?? r.pollingUnitId}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="capitalize">{r.source}</td>
                      <td className="num">{fmt(r.totalValidVotes)}</td>
                      <td className="text-[11.5px] whitespace-nowrap">{fmtDate(r.submittedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-4">
          <Card title="Incident watch" sub="Aggregated statistics only — sensitive locations restricted" actions={<Link href="/incidents" className="text-[11px] font-semibold text-[var(--accent)]">Open →</Link>}>
            <div className="flex items-center gap-4 mb-4">
              <div><div className="text-[24px] font-semibold tnum">{inc.open}</div><div className="text-[10.5px] text-[var(--muted)]">Open cases</div></div>
              <div className="h-8 w-px bg-[var(--line)]" />
              <div><div className="text-[24px] font-semibold tnum text-[var(--red)]">{inc.critical}</div><div className="text-[10.5px] text-[var(--muted)]">Critical</div></div>
            </div>
            <div className="space-y-2.5">
              {inc.byCategory.slice(0, 4).map((c) => (
                <div key={c.name} className="flex items-center justify-between text-[11.5px]"><span className="text-[var(--ink-2)] truncate pr-3">{c.name}</span><span className="font-semibold tnum">{c.count}</span></div>
              ))}
            </div>
          </Card>
          <Card title="Audit activity" sub="Append-only, hash-chained platform events">
            <div className="space-y-3">
              {audit.map((a) => (
                <div key={a.id} className="flex gap-2.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] mt-1.5 shrink-0" />
                  <div className="min-w-0"><div className="text-[11.5px] font-medium text-[var(--ink)] truncate">{a.action.replaceAll("_", " ")}</div><div className="text-[10.5px] text-[var(--muted)] truncate">{a.actor} · {a.entityId}</div></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
