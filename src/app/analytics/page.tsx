import Link from "next/link";
import { getDataset, fmt, pct } from "@/lib/data";
import { summary, progressTimeline, collationBy, partyTotals, projection, statusCounts, gpsSummary } from "@/lib/analytics";
import { PageHeader, Card, Stat, Badge, Note, Progress, LineChart, Grid2 } from "@/components/ui";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const d = await getDataset();
  const s = summary(d);
  const p = partyTotals(d);
  const proj = projection(d);
  const counts = statusCounts(d);
  const lgas = collationBy(d, "lga");
  const gps = gpsSummary(d);
  const quality = [
    { label: "Totals reconcile", value: pct(d.submissions.filter((x) => d.entries.filter((e) => e.submissionId === x.id).reduce((a, b) => a + b.votes, 0) === x.totalValidVotes).length, s.reportingPUs) },
    { label: "Document attached", value: pct(s.documents, s.reportingPUs) },
    { label: "GPS record present", value: pct(s.gpsRecords, s.reportingPUs) },
    { label: "Extraction vs entry agreement", value: pct(d.entries.filter((e) => e.extractedVotes == null || e.extractedVotes === e.votes).length, Math.max(1, d.entries.length)) },
    { label: "Verification turnaround", value: pct(s.verified, s.reportingPUs) },
  ];
  return (
    <>
      <PageHeader eyebrow="Module 12 · Statistical analytics" title="Analytics & projections" description="Three distinct analytical layers: actual approved results, reporting completeness, and clearly labelled statistical scenarios with documented methodology." actions={<Link href="/api/export?type=coverage" className="btn"><Icon name="download" size={14} /> Export coverage</Link>} />
      <div className="mb-4"><Note tone="warn"><strong>Safeguard.</strong> Early reporting patterns are not assumed representative of all polling units. Statistical projection is not verified collation, and partial reporting is never presented as a certified outcome or winner declaration.</Note></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Layer 1 · Actual results" value={fmt(s.votes)} meta={`${s.approved} approved submissions`} tone="good" />
        <Stat label="Layer 2 · Completeness" value={`${s.coverage.toFixed(1)}%`} meta={`${s.missingPUs} units without a submission`} />
        <Stat label="Layer 3 · Voter coverage" value={`${proj.voterCoverage.toFixed(1)}%`} meta="Scenario sample basis" tone="warn" />
        <Stat label="Uncertainty (@ ±8.5%)" value={`±${fmt(Math.round(proj.scenario.reduce((a, b) => a + b.margin, 0)))}`} meta="Illustrative interval only" />
      </div>

      <Grid2 className="mb-4">
        <Card title="Reporting rate over time" sub="Cumulative receipt and approval of polling unit information" actions={<Badge tone="neutral">Layer 2</Badge>}>
          <LineChart data={progressTimeline(d)} series={[{ key: "received", label: "Received", color: "#2F6FA8" }, { key: "approved", label: "Approved", color: "#0f6b57" }]} height={200} />
        </Card>
        <Card title="Data quality indicators" sub="Proportion of records satisfying each integrity check" actions={<Badge tone="neutral">Validation</Badge>}>
          <div className="space-y-4">{quality.map((q) => <div key={q.label}><div className="flex justify-between text-[11.5px] mb-1.5"><span className="text-[var(--ink-2)]">{q.label}</span><span className="font-semibold tnum">{q.value.toFixed(1)}%</span></div><Progress value={q.value} color={q.value > 80 ? "var(--accent)" : "var(--amber)"} /></div>)}</div>
        </Card>
      </Grid2>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card className="xl:col-span-2" title="Scenario methodology & assumptions" sub="Required disclosures accompanying any statistical estimate" actions={<Badge tone="warn">Layer 3 · Estimate</Badge>}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {[
              ["Polling units represented", `${proj.approvedUnits} of ${s.totalPUs}`],
              ["Geographical coverage", `${lgas.filter((l) => l.approved > 0).length} of ${lgas.length} LGAs`],
              ["Missing observations", `${proj.missingUnits} polling units (${(100 - proj.voterCoverage).toFixed(1)}% of registered voters)`],
              ["Weighting methodology", "Registered-voter scaling of approved party votes"],
              ["Observed turnout", `${(proj.turnout * 100).toFixed(1)}% in approved units`],
              ["Uncertainty", "±8.5% illustrative interval per party"],
              ["Analysis time", new Date().toLocaleString("en-GB", { timeZone: "Africa/Lagos" }) + " WAT"],
              ["Data source", "Independent agent observations (simulated)"],
            ].map(([l, v]) => <div key={l} className="border-b border-[var(--line)] pb-2.5"><div className="eyebrow text-[9.5px]">{l}</div><div className="text-[12px] text-[var(--ink-2)] mt-1">{v}</div></div>)}
          </div>
          <div className="mt-5"><Note tone="warn">Scenario figures are dashed/amber-labelled across the platform. They are <strong>not</strong> official results, winner projections, or a substitute for the INEC declaration process.</Note></div>
        </Card>
        <Card title="Actual vs scenario (illustrative)" sub="Never aggregated together" actions={<Badge tone="neutral">Separated</Badge>}>
          <table className="table"><thead><tr><th>Party</th><th className="num">Verified actual</th><th className="num">Scenario ±</th></tr></thead><tbody>
            {proj.scenario.map((x) => <tr key={x.partyId}><td className="font-semibold"><span className="inline-block w-2 h-2 rounded-[2px] mr-2" style={{ background: x.color }} />{x.abbreviation}</td><td className="num font-semibold">{fmt(x.votes)}</td><td className="num text-[var(--amber)]">{fmt(x.estimate)} <span className="text-[10px]">±{fmt(x.margin)}</span></td></tr>)}
          </tbody></table>
          <div className="hairline my-4" />
          <div className="text-[11px] text-[var(--ink-2)] leading-relaxed">Only the left column appears in the collation engine. The right column exists solely to communicate uncertainty about incomplete reporting.</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2" title="Reporting completeness by LGA" sub="Received, verified and missing units across the geographical hierarchy" bodyClass="p-0">
          <div className="overflow-x-auto scroll-thin max-h-[440px]"><table className="table"><thead><tr><th>LGA</th><th>State</th><th className="num">Units</th><th className="num">Reported</th><th className="num">Approved</th><th className="num">Missing</th><th>Completeness</th></tr></thead><tbody>
            {lgas.map((r) => <tr key={r.id}><td className="font-semibold text-[var(--ink)] whitespace-nowrap">{r.name}</td><td className="text-[11.5px]">{r.stateName}</td><td className="num">{r.totalPUs}</td><td className="num">{r.reporting}</td><td className="num">{r.approved}</td><td className="num">{r.totalPUs - r.reporting}</td><td><div className="flex items-center gap-2 min-w-[100px]"><Progress value={r.coverage} /><span className="text-[10.5px] tnum">{r.coverage.toFixed(0)}%</span></div></td></tr>)}
          </tbody></table></div>
        </Card>
        <div className="space-y-4">
          <Card title="Submission lifecycle" sub="Rate of progression through verification">
            <div className="space-y-3">{Object.keys(counts).map((k) => <div key={k}><div className="flex justify-between text-[11.5px] mb-1"><span className="capitalize text-[var(--ink-2)]">{k.replaceAll("_", " ")}</span><span className="font-semibold tnum">{counts[k]}</span></div><Progress value={pct(counts[k], s.reportingPUs)} color={k === "approved" ? "var(--accent)" : k === "disputed" ? "var(--red)" : "var(--amber)"} /></div>)}</div>
          </Card>
          <Card title="Location data quality" sub="GPS verification status distribution">
            <div className="space-y-3">{gps.map((g) => <div key={g.name} className="flex justify-between text-[11.5px]"><span className="capitalize text-[var(--ink-2)]">{g.name.replaceAll("_", " ")}</span><span className="font-semibold tnum">{g.count}</span></div>)}</div>
          </Card>
        </div>
      </div>
    </>
  );
}
