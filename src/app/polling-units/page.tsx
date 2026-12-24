import Link from "next/link";
import { getDataset, fmt } from "@/lib/data";
import { summary } from "@/lib/analytics";
import { PageHeader, Card, Stat, Badge, StatusBadge, Note, Progress } from "@/components/ui";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function PollingUnitsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").toLowerCase();
  const state = String(sp.state ?? "all");
  const lga = String(sp.lga ?? "all");
  const d = await getDataset();
  const s = summary(d);
  const nameOf = (map: { id: string; name: string }[], id: string) => map.find((x) => x.id === id)?.name ?? id;
  let units = d.pollingUnits.filter((p) => (state === "all" || p.stateId === state) && (lga === "all" || p.lgaId === lga) && `${p.name} ${p.code} ${p.address}`.toLowerCase().includes(q));
  const selected = String(sp.pu ?? "");
  const detail = selected ? d.pollingUnits.find((p) => p.id === selected) : null;
  const subFor = (id: string) => d.submissions.find((x) => x.pollingUnitId === id);

  return (
    <>
      <PageHeader eyebrow="Module 2 · Election & geographical database" title="Polling unit directory" description="Country → state / FCT → LGA → ward → polling unit hierarchy with registered coordinates, assignments and reporting state." actions={<Link href="/api/export?type=polling-units" className="btn"><Icon name="download" size={14} /> Export directory</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Registered polling units" value={fmt(s.totalPUs)} meta={`${d.states.length} states/FCT · ${d.lgas.length} LGAs`} />
        <Stat label="Wards / registration areas" value={fmt(d.wards.length)} meta={`${d.assignments.length} active assignments`} />
        <Stat label="Registered voters" value={fmt(d.pollingUnits.reduce((a, b) => a + b.registeredVoters, 0))} meta="Directory baseline" />
        <Stat label="Units with submissions" value={fmt(s.reportingPUs)} meta={`${s.coverage.toFixed(1)}% coverage`} tone="good" />
      </div>

      <Card className="mb-4" title="Interactive filters" sub="Election, state, LGA, ward and polling unit level filtering">
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1"><label className="field-label">Search directory</label><input name="q" defaultValue={String(sp.q ?? "")} className="input" placeholder="Name, code or address…" /></div>
          <div className="w-[180px]"><label className="field-label">State / FCT</label><select name="state" className="select" defaultValue={state}><option value="all">All states</option>{d.states.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <div className="w-[200px]"><label className="field-label">LGA</label><select name="lga" className="select" defaultValue={lga}><option value="all">All LGAs</option>{d.lgas.filter((x) => state === "all" || x.stateId === state).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <button className="btn btn-primary" type="submit">Apply filters</button>
          <Link href="/polling-units" className="btn">Reset</Link>
        </form>
      </Card>

      {detail && (
        <Card className="mb-4" title={`Polling unit detail · ${detail.code}`} sub="Registered coordinates, assignment and reporting provenance" actions={<Link href="/polling-units" className="btn btn-sm">Close</Link>}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-2 text-[12px]"><div className="eyebrow mb-2">Administrative path</div><div><span className="text-[var(--muted)]">Nigeria / </span>{nameOf(d.states, detail.stateId)} / {nameOf(d.lgas, detail.lgaId)} / {nameOf(d.wards, detail.wardId)}</div><div className="text-[var(--ink-2)]">{detail.address}</div><div className="mono text-[var(--muted)]">{detail.latitude.toFixed(5)}, {detail.longitude.toFixed(5)}</div><div className="text-[var(--ink-2)]">Registered voters: <strong>{fmt(detail.registeredVoters)}</strong></div></div>
            <div><div className="eyebrow mb-2">Assigned agent</div>{d.assignments.filter((a) => a.pollingUnitId === detail.id).map((a) => { const u = d.users.find((x) => x.id === a.userId); return <div key={a.id} className="text-[12px] text-[var(--ink-2)]">{u?.name} <span className="text-[var(--muted)]">· {u?.deviceId}</span></div>; })}</div>
            <div><div className="eyebrow mb-2">Reporting state</div>{subFor(detail.id) ? <div className="space-y-2"><StatusBadge status={subFor(detail.id)!.status} /><div className="text-[12px] text-[var(--ink-2)] mono">{subFor(detail.id)!.reference}</div><div className="text-[11px] text-[var(--muted)]">Received {subFor(detail.id)!.submittedAt.toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} WAT</div></div> : <Note>No submission recorded for this unit. Missing results are distinct from zero votes.</Note>}</div>
          </div>
        </Card>
      )}

      <Card title="Polling units" sub={`${units.length} records · coordinates stored for location validation`} bodyClass="p-0" actions={<Badge tone="neutral">{s.coverage.toFixed(1)}% reporting</Badge>}>
        <div className="overflow-x-auto scroll-thin"><table className="table"><thead><tr><th>Code</th><th>Polling unit</th><th>State / LGA / Ward</th><th className="num">Registered voters</th><th>Coordinates</th><th>Assigned agent</th><th>Reporting</th><th /></tr></thead><tbody>
          {units.map((p) => {
            const sub = subFor(p.id);
            const agentId = d.assignments.find((a) => a.pollingUnitId === p.id)?.userId;
            return <tr key={p.id}><td className="mono text-[var(--ink)] font-semibold">{p.code}</td><td className="font-medium text-[var(--ink)]">{p.name}</td><td className="text-[11.5px]">{nameOf(d.states, p.stateId)}<div className="text-[var(--muted)]">{nameOf(d.lgas, p.lgaId)} · {nameOf(d.wards, p.wardId)}</div></td><td className="num">{fmt(p.registeredVoters)}</td><td className="mono text-[11px]">{p.latitude.toFixed(3)}, {p.longitude.toFixed(3)}</td><td className="text-[11.5px]">{d.users.find((u) => u.id === agentId)?.name ?? "—"}</td><td>{sub ? <StatusBadge status={sub.status} /> : <Badge tone="neutral">No submission</Badge>}</td><td><Link href={`/polling-units?pu=${p.id}`} className="text-[11px] font-semibold text-[var(--accent)]">Detail</Link></td></tr>;
          })}
        </tbody></table></div>
        <div className="px-5 py-3 border-t border-[var(--line)] flex items-center gap-3"><span className="text-[11px] text-[var(--muted)] w-28">National coverage</span><Progress value={s.coverage} /><span className="text-[11px] tnum font-semibold">{s.coverage.toFixed(1)}%</span></div>
      </Card>
    </>
  );
}
