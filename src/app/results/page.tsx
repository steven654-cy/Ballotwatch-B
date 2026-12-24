import Link from "next/link";
import { getDataset, fmt, fmtDate } from "@/lib/data";
import { partyTotals, summary, collationBy, projection, statusCounts } from "@/lib/analytics";
import { PageHeader, Card, Stat, Badge, Note, Progress, PartyBars } from "@/components/ui";
import { CollationExplorer } from "@/components/results-client";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function ResultsPage() {
  const d = await getDataset();
  const s = summary(d);
  const p = partyTotals(d);
  const counts = statusCounts(d);
  const proj = projection(d);
  const levels = { state: collationBy(d, "state"), lga: collationBy(d, "lga"), ward: collationBy(d, "ward") };

  return (
    <>
      <PageHeader eyebrow="Layer 1 · Actual results" title="Results collation" description="Mathematically deterministic aggregation of polling unit submissions approved for human verification. Observed, verified, unverified and projected figures are kept strictly separate." actions={<><Badge tone="good" dot>Approved records only</Badge><Link href="/api/export?type=results" className="btn"><Icon name="download" size={14} /> Export CSV</Link></>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <Stat label="Approved polling units" value={`${s.approved} / ${s.totalPUs}`} meta={`${(s.approved / s.totalPUs * 100).toFixed(1)}% of registered universe`} tone="good" />
        <Stat label="Verified valid votes" value={fmt(s.votes)} meta={`${fmt(s.rejectedVotes)} rejected ballots`} />
        <Stat label="Total votes cast" value={fmt(s.totalVotesCast)} meta="From approved submissions" />
        <Stat label="Withheld from collation" value={fmt(s.reportingPUs - s.approved)} meta={`${s.pending} pending · ${s.disputed} disputed/rejected`} tone="warn" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card title="Party / candidate results" sub="Verified totals — approved for aggregation only" actions={<Badge tone="neutral">Layer 1 · Actual</Badge>}>
          <PartyBars rows={p} />
          <div className="hairline my-5" />
          <div className="space-y-2">
            {d.candidates.map((c) => {
              const party = d.parties.find((x) => x.id === c.partyId);
              const total = p.find((x) => x.partyId === c.partyId);
              return <div key={c.id} className="flex items-center justify-between text-[11.5px]"><span className="text-[var(--ink-2)]">{c.name}</span><span className="font-semibold tnum">{fmt(total?.votes ?? 0)}</span></div>;
            })}
          </div>
        </Card>

        <Card title="Verified vs. unverified" sub="Separation of data states is a core integrity control" actions={<Badge tone="neutral">Lifecycle</Badge>}>
          <div className="space-y-4">
            {[
              { label: "Approved for aggregation", value: counts.approved ?? 0, color: "var(--accent)", note: "Included in verified totals" },
              { label: "Human-verified, not yet approved", value: counts.verified ?? 0, color: "#6bb79e", note: "Eligible after approval" },
              { label: "Awaiting verification / processing", value: (counts.awaiting_verification ?? 0) + (counts.processing ?? 0), color: "var(--amber)", note: "Excluded from collation" },
              { label: "Disputed / rejected", value: (counts.disputed ?? 0) + (counts.rejected ?? 0), color: "var(--red)", note: "Retained for audit" },
              { label: "No submission received", value: s.missingPUs, color: "#c9d3ce", note: "Missing, not zero" },
            ].map((x) => (
              <div key={x.label}>
                <div className="flex items-center justify-between text-[11.5px] mb-1.5"><span className="text-[var(--ink-2)]">{x.label}</span><span className="font-semibold tnum">{x.value}</span></div>
                <Progress value={(x.value / s.totalPUs) * 100} color={x.color} />
                <div className="text-[10px] text-[var(--muted)] mt-1">{x.note}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Statistical scenario" sub="Illustrative estimate — NOT a verified or declared result" actions={<Badge tone="warn">Layer 3 · Estimate</Badge>}>
          <div className="mb-4"><Note tone="warn">Scenario weighting by registered-voter coverage only. This is not a projection of a winner and must never be interpreted as an election outcome.</Note></div>
          <div className="space-y-3">
            {proj.scenario.map((x) => (
              <div key={x.partyId}>
                <div className="flex items-center justify-between text-[11.5px] mb-1.5"><span className="font-semibold">{x.abbreviation}</span><span className="tnum text-[var(--ink-2)]">±{x.margin.toLocaleString()} · <strong className="text-[var(--ink)]">{x.estimate.toLocaleString()}</strong></span></div>
                <Progress value={x.share} color={x.color} />
              </div>
            ))}
          </div>
          <div className="hairline my-5" />
          <div className="grid grid-cols-2 gap-y-2 text-[11px]"><span className="text-[var(--muted)]">Units represented</span><span className="tnum text-right font-semibold">{proj.approvedUnits}</span><span className="text-[var(--muted)]">Voter coverage</span><span className="tnum text-right font-semibold">{proj.voterCoverage.toFixed(1)}%</span><span className="text-[var(--muted)]">Missing units</span><span className="tnum text-right font-semibold">{proj.missingUnits}</span><span className="text-[var(--muted)]">Weighting</span><span className="text-right font-semibold">Registered voters</span></div>
          <Link href="/analytics" className="text-[11px] font-semibold text-[var(--accent)] flex items-center gap-1 mt-4">Methodology & safeguards <Icon name="arrow" size={13} /></Link>
        </Card>
      </div>

      <div className="mb-4"><CollationExplorer levels={levels} parties={d.parties.map((x) => ({ id: x.id, abbreviation: x.abbreviation, color: x.color }))} /></div>

      <Card title="Aggregation snapshots" sub="Versioned collation records with their underlying record counts" bodyClass="p-0">
        <div className="overflow-x-auto scroll-thin">
          <table className="table">
            <thead><tr><th>Level</th><th>Area</th><th>Included submissions</th><th className="num">APC</th><th className="num">PDP</th><th className="num">LP</th><th className="num">NNPP</th><th>Generated</th><th>Methodology</th></tr></thead>
            <tbody>
              {d.snapshots.map((sn) => (
                <tr key={sn.id}>
                  <td className="capitalize font-semibold text-[var(--ink)]">{sn.level}</td>
                  <td>{sn.level === "national" ? "Nigeria" : d.states.find((x) => x.id === sn.areaId)?.name ?? sn.areaId}</td>
                  <td className="num">{sn.includedSubmissions}</td>
                  <td className="num">{(sn.data.APC ?? 0).toLocaleString()}</td>
                  <td className="num">{(sn.data.PDP ?? 0).toLocaleString()}</td>
                  <td className="num">{(sn.data.LP ?? 0).toLocaleString()}</td>
                  <td className="num">{(sn.data.NNPP ?? 0).toLocaleString()}</td>
                  <td className="whitespace-nowrap text-[11.5px]">{fmtDate(sn.generatedAt)}</td>
                  <td className="text-[11px] text-[var(--muted)] max-w-[260px]">{sn.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
