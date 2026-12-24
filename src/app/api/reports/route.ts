import { desc } from "drizzle-orm";
import { db } from "@/db";
import { generatedReports } from "@/db/schema";
import { appendAudit, currentRole } from "@/lib/audit";

const TYPES = ["overview", "results", "polling-units", "submissions", "incidents", "audit", "agents", "gps", "coverage"];

export async function GET() {
  const rows = await db.select().from(generatedReports).orderBy(desc(generatedReports.generatedAt)).limit(30);
  return Response.json({ ok: true, reports: rows });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const type = String(body.type ?? "");
  if (!TYPES.includes(type)) return Response.json({ ok: false, error: "Unknown report dataset" }, { status: 400 });
  const role = await currentRole();
  if (role === "auditor" || role === "field_agent") return Response.json({ ok: false, error: "Report generation is not available for this role." }, { status: 403 });
  const title = String(body.title ?? "Situation room export");
  const format = String(body.format ?? "CSV");
  const [row] = await db.insert(generatedReports).values({
    title,
    category: String(body.category ?? "Situation summary"),
    format,
    scope: String(body.scope ?? "National"),
    generatedBy: String(body.generatedBy ?? "Situation Room Operator"),
    rowCount: Number(body.rowCount ?? 0),
    status: "ready",
  }).returning();
  await appendAudit({ actor: String(body.generatedBy ?? "Situation Room Operator"), action: "REPORT_GENERATED", entityType: "report", entityId: row.id, detail: `${title} generated in ${format} format from the ${type} dataset; data source and limitations included in the export.` });
  return Response.json({ ok: true, id: row.id, download: `/api/export?type=${type}` });
}
