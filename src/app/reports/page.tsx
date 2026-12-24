import { getDataset } from "@/lib/data";
import { currentRole } from "@/lib/audit";
import { PageHeader, Stat, Note } from "@/components/ui";
import { ReportsClient } from "@/components/reports-client";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const d = await getDataset();
  const role = await currentRole();
  const reports = [...d.reports].sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime()).map((r) => ({ id: r.id, title: r.title, category: r.category, format: r.format, scope: r.scope, generatedBy: r.generatedBy, rowCount: r.rowCount, generatedAt: r.generatedAt.toISOString() }));
  return (
    <>
      <PageHeader eyebrow="Module 13 · Report generation" title="Reports" description="Polling unit, ward, LGA, state and national reports; verification, incident, GPS, agent and audit registers with explicit data-source metadata." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Reports generated" value={reports.length} meta="Versioned register" />
        <Stat label="Export categories" value="10" meta="Results, incidents, audit…" />
        <Stat label="Live export formats" value="CSV" meta="PDF / XLSX / DOCX specified" />
        <Stat label="Provenance included" value="Yes" meta="Source, time, verification status" tone="good" />
      </div>
      <div className="mb-4"><Note>All reports state their data source, generation time, verification status and relevant limitations. Reports based on partial reporting must not be represented as certified election outcomes.</Note></div>
      <ReportsClient reports={reports} readOnly={role === "auditor" || role === "field_agent"} />
    </>
  );
}
