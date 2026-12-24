import Link from "next/link";
import { getDataset, fmt } from "@/lib/data";
import { incidentSummary, summary } from "@/lib/analytics";
import { currentRole } from "@/lib/audit";
import { PageHeader, Card, Stat, Badge, Note, Progress } from "@/components/ui";
import { IncidentsClient, type IncidentRow } from "@/components/incidents-client";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function IncidentsPage() {
  const d = await getDataset();
  const role = await currentRole();
  const inc = incidentSummary(d);
  const s = summary(d);
  const rows: IncidentRow[] = [...d.incidents].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime()).map((i) => {
    const pu = d.pollingUnits.find((p) => p.id === i.pollingUnitId);
    return {
      id: i.id, reference: i.reference, category: i.category, severity: i.severity, status: i.status, description: i.description,
      puName: pu?.name ?? "Unassigned", lga: d.lgas.find((x) => x.id === pu?.lgaId)?.name ?? "—", state: d.states.find((x) => x.id === pu?.stateId)?.name ?? "—",
      occurredAt: i.occurredAt.toISOString(), locationShared: i.locationShared, officer: i.assignedOfficer,
      updates: d.incidentUpdates.filter((u) => u.incidentId === i.id).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((u) => ({ actor: u.actor, status: u.status, note: u.note, date: u.createdAt.toISOString() })),
    };
  });
  return (
    <>
      <PageHeader eyebrow="Module 8 · Incident & emergency reporting" title="Election incidents" description="Structured reporting, classification, acknowledgement and response history with aggregated, privacy-preserving incident statistics." actions={<Link href="/api/export?type=incidents" className="btn"><Icon name="download" size={14} /> Export register</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Incidents reported" value={fmt(s.totalIncidents)} meta="All categories" />
        <Stat label="Open cases" value={fmt(inc.open)} meta="Awaiting resolution" tone="warn" />
        <Stat label="Critical open" value={fmt(inc.critical)} meta="Priority assessment" tone="bad" />
        <Stat label="Resolved" value={fmt(inc.byStatus.find((x) => x.name === "resolved")?.count ?? 0)} meta="Response recorded" tone="good" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4">
        <Card title="By category" sub="Aggregated counts across the reporting universe">
          <div className="space-y-3">{inc.byCategory.map((c) => <div key={c.name}><div className="flex justify-between text-[11.5px] mb-1.5"><span className="text-[var(--ink-2)]">{c.name}</span><span className="font-semibold tnum">{c.count}</span></div><Progress value={(c.count / s.totalIncidents) * 100} /></div>)}</div>
        </Card>
        <Card title="Response workflow" sub="Cases by acknowledgement and review state" actions={<Badge tone="neutral">Human assessment</Badge>}>
          <div className="space-y-3">{inc.byStatus.map((c) => <div key={c.name}><div className="flex justify-between text-[11.5px] mb-1.5"><span className="capitalize text-[var(--ink-2)]">{c.name.replaceAll("_", " ")}</span><span className="font-semibold tnum">{c.count}</span></div><Progress value={(c.count / s.totalIncidents) * 100} color={c.name === "resolved" ? "var(--accent)" : c.name === "reported" ? "var(--amber)" : "#2F6FA8"} /></div>)}</div>
          <div className="mt-5"><Note tone="warn">Individual emergency locations are available only in a restricted safety interface, never as publicly accessible live tracking.</Note></div>
        </Card>
      </div>
      <IncidentsClient rows={rows} readOnly={role === "auditor" || role === "field_agent"} />
    </>
  );
}
