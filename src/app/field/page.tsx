import { getDataset, fmt } from "@/lib/data";
import { summary } from "@/lib/analytics";
import { PageHeader, Stat, Note } from "@/components/ui";
import { FieldConsole } from "@/components/field-console";

export const dynamic = "force-dynamic";

export default async function FieldPage() {
  const d = await getDataset();
  const s = summary(d);
  const units = d.pollingUnits.slice(0, 24).map((p) => ({
    id: p.id, code: p.code, name: p.name,
    lga: d.lgas.find((x) => x.id === p.lgaId)?.name ?? "", state: d.states.find((x) => x.id === p.stateId)?.name ?? "",
    lat: p.latitude, lon: p.longitude,
  }));
  const agents = d.users.filter((u) => u.roleId === "field_agent" && u.status === "active").map((u) => ({ id: u.id, name: u.name }));
  return (
    <>
      <PageHeader eyebrow="Application A · Field agent application" title="Field console" description="Offline-first polling unit data collection, GPS capture, result sheet ingestion, incident reporting and idempotent synchronisation." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Assigned agents" value={fmt(agents.length)} meta="Active field accounts" />
        <Stat label="Available units" value={fmt(units.length)} meta="Cached assignment subset" />
        <Stat label="Synced submissions" value={fmt(s.syncRecords)} meta="Offline queue acknowledgements" tone="good" />
        <Stat label="Channels" value="3" meta="Mobile · Web · USSD/SMS" />
      </div>
      <div className="mb-4"><Note tone="accent">This console emulates the mobile application in the browser. Toggle connectivity to exercise the offline queue, then sync to see idempotent duplicate prevention and server acknowledgements. All submitted records appear immediately in the situation room.</Note></div>
      <FieldConsole units={units} agents={agents} parties={d.parties.map((p) => ({ id: p.id, abbreviation: p.abbreviation }))} />
    </>
  );
}
