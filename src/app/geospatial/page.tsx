import Link from "next/link";
import { getDataset, fmt } from "@/lib/data";
import { summary, gpsSummary, collationBy } from "@/lib/analytics";
import { PageHeader, Card, Stat, Badge, Note, Progress } from "@/components/ui";
import { GeoMap, type GeoPoint, type GeoCluster } from "@/components/geo-map";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

const LAYOUT: Record<string, { x: number; y: number }> = { LA: { x: 235, y: 215 }, KN: { x: 615, y: 165 }, RI: { x: 320, y: 480 }, FC: { x: 640, y: 390 } };

export default async function GeospatialPage() {
  const d = await getDataset();
  const s = summary(d);
  const statuses = gpsSummary(d);
  const points: GeoPoint[] = d.pollingUnits.map((p) => {
    const st = d.states.find((x) => x.id === p.stateId)!;
    const base = LAYOUT[p.stateId];
    const sub = d.submissions.find((x) => x.pollingUnitId === p.id);
    return {
      id: p.id, name: p.name, code: p.code,
      x: base.x + (p.longitude - (st.longitude ?? 0)) * 3200,
      y: base.y - (p.latitude - (st.latitude ?? 0)) * 3200,
      state: st.name, lga: d.lgas.find((x) => x.id === p.lgaId)?.name ?? "",
      status: sub?.status ?? "none",
      gps: d.gps.find((g) => g.submissionId === sub?.id)?.verificationStatus ?? null,
      incidents: d.incidents.filter((i) => i.pollingUnitId === p.id).length,
      lat: p.latitude, lon: p.longitude,
    };
  });
  const clusters: GeoCluster[] = collationBy(d, "state").map((r) => ({
    id: r.id, name: r.name, ...LAYOUT[r.id], coverage: r.coverage, reported: r.reporting, total: r.totalPUs,
    incidents: d.incidents.filter((i) => d.pollingUnits.find((p) => p.id === i.pollingUnitId)?.stateId === r.id).length,
  }));

  return (
    <>
      <PageHeader eyebrow="Module 7 · Geospatial intelligence" title="Geospatial & location validation" description="Registered polling unit coordinates, agent submission locations, reporting coverage and aggregated incident statistics." actions={<Link href="/api/export?type=gps" className="btn"><Icon name="download" size={14} /> Export GPS register</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="GPS observations" value={fmt(s.gpsRecords)} meta="Agent-submission locations" />
        <Stat label="Within boundary" value={fmt(statuses.find((x) => x.name === "within_boundary")?.count ?? 0)} meta="Matched to registered coordinates" tone="good" />
        <Stat label="Requiring attention" value={fmt(s.gpsFlagged)} meta="Outside, low accuracy or manual review" tone="warn" />
        <Stat label="Registered coordinates" value={fmt(s.totalPUs)} meta="Polling unit directory" />
      </div>
      <div className="mb-4"><Note tone="warn"><strong>Privacy & evidence.</strong> GPS is supporting evidence, not proof of wrongdoing. A location discrepancy triggers a confidential review, not an automatic accusation or public alert. Official device location records would require a formally approved integration; this platform does not access BVAS internal location services or covertly track officers.</Note></div>
      <div className="mb-4"><GeoMap points={points} clusters={clusters} /></div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card title="Location verification outcomes" sub="Configured tolerance: 250 m · accuracy threshold: 50 m" bodyClass="p-0">
          <div className="divide-y divide-[var(--line)]">{statuses.map((x) => <div key={x.name} className="px-5 py-3.5 flex items-center gap-4"><div className="w-[210px]"><div className="text-[12px] font-medium capitalize">{x.name.replaceAll("_", " ")}</div><div className="text-[10.5px] text-[var(--muted)] mt-0.5">{x.name === "within_boundary" ? "Location matches registered unit" : x.name === "outside_boundary" ? "Confidential manual review" : x.name === "low_accuracy" ? "Insufficient GPS accuracy" : x.name === "manual_review" ? "Review requested by rule" : "No location data captured"}</div></div><div className="flex-1"><Progress value={(x.count / Math.max(1, s.gpsRecords)) * 100} color={x.name === "within_boundary" ? "var(--accent)" : "var(--amber)"} /></div><span className="font-semibold tnum w-10 text-right">{x.count}</span></div>)}</div>
        </Card>
        <Card title="Coverage by state / FCT" sub="Geographical areas with incomplete reporting information" bodyClass="p-0">
          <div className="overflow-x-auto scroll-thin"><table className="table"><thead><tr><th>State / FCT</th><th className="num">Units</th><th className="num">Reported</th><th className="num">Incidents</th><th>Coverage</th><th>Status</th></tr></thead><tbody>
            {clusters.map((c) => <tr key={c.id}><td className="font-semibold text-[var(--ink)]">{c.name}</td><td className="num">{c.total}</td><td className="num">{c.reported}</td><td className="num">{c.incidents}</td><td><div className="flex items-center gap-2 min-w-[100px]"><Progress value={c.coverage} /><span className="text-[10.5px] tnum">{c.coverage.toFixed(0)}%</span></div></td><td><Badge tone={c.coverage === 100 ? "good" : "warn"}>{c.coverage === 100 ? "Complete" : "Incomplete"}</Badge></td></tr>)}
          </tbody></table></div>
        </Card>
      </div>
    </>
  );
}
