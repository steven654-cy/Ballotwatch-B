import { getDataset } from "@/lib/data";
import { PageHeader, Card, Stat, Badge, Note } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const d = await getDataset();
  const groups = [...new Set(d.settings.map((x) => x.category))];
  const controls = [
    ["Encryption in transit and at rest", "TLS for all API traffic; encrypted document storage and database backups."],
    ["Role-based access control", "Permissions scoped by role and geographic level."],
    ["Multi-factor authentication", "Required for administrative and verification roles."],
    ["Session expiration", "Configurable session and offline-session validity."],
    ["Device registration & revocation", "Registered device identifiers bound to agent accounts."],
    ["Secure file storage", "Result sheet images retained with extraction confidence metadata."],
    ["Rate limiting & API authentication", "Security and API gateway in front of all application services."],
    ["Tamper-evident audit trail", "Append-only SHA-256 chained events with protected backups."],
    ["Data protection review", "Nigeria Data Protection Act 2023 and applicable INEC guidelines."],
    ["Independent security testing", "Scheduled penetration testing and disaster recovery exercises."],
  ];
  return (
    <>
      <PageHeader eyebrow="System configuration" title="Settings" description="Platform configuration, election setup, geospatial tolerances, security posture and compliance notes." />
      <div className="mb-4"><Note tone="warn"><strong>Platform status.</strong> This is an independent, technically auditable election information management and monitoring environment using simulated figures. It is not an official INEC system and does not replace official result transmission, declaration or certification.</Note></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Configured elections" value={d.elections.length} meta="1 active simulation" />
        <Stat label="Configuration keys" value={d.settings.length} meta={`${groups.length} categories`} />
        <Stat label="Security controls" value={controls.length} meta="Documented baseline" tone="good" />
        <Stat label="Snapshot versions" value={d.snapshots.length} meta="Versioned aggregations" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4">
        <Card title="Election configuration" sub="Multiple elections and election types supported" bodyClass="p-0">
          <div className="divide-y divide-[var(--line)]">{d.elections.map((e) => <div key={e.id} className="px-5 py-4"><div className="flex items-center justify-between gap-2"><span className="text-[12.5px] font-semibold">{e.title}</span><Badge tone={e.isActive ? "good" : "neutral"} dot>{e.isActive ? "Active" : e.status}</Badge></div><div className="text-[11.5px] text-[var(--ink-2)] mt-1">{e.type} · {e.electionDate}</div><div className="text-[11px] text-[var(--muted)] mt-1.5">{e.description}</div></div>)}</div>
        </Card>
        <Card title="Configuration values" sub="Operational tolerances and governance flags" bodyClass="p-0">
          <div className="divide-y divide-[var(--line)]">{d.settings.map((x) => <div key={x.key} className="px-5 py-3 flex items-center justify-between gap-3"><div><div className="text-[12px] font-medium">{x.label}</div><div className="eyebrow text-[9px] mt-1">{x.category} · {x.key}</div>{x.description && <div className="text-[10.5px] text-[var(--muted)] mt-1">{x.description}</div>}</div><span className="mono text-[11.5px] font-semibold text-[var(--accent)] whitespace-nowrap">{String(x.value)}</span></div>)}</div>
        </Card>
      </div>
      <Card title="Security & compliance baseline" sub="Controls implemented or specified in the system architecture">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">{controls.map(([title, detail]) => <div key={title} className="flex gap-3"><span className="mt-1 w-4 h-4 shrink-0 rounded-full border border-[var(--accent)] text-[var(--accent)] flex items-center justify-center text-[9px] font-bold">✓</span><div><div className="text-[12px] font-semibold">{title}</div><div className="text-[11px] text-[var(--ink-2)] mt-0.5 leading-relaxed">{detail}</div></div></div>)}</div>
      </Card>
    </>
  );
}
