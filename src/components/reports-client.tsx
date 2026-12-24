"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Note } from "@/components/ui";
import { Icon } from "@/components/icons";

const DATASETS = [
  { type: "overview", label: "Election situation room summary", category: "Situation summary", rows: "KPI summary" },
  { type: "results", label: "Verified results collation", category: "Results collation", rows: "Party totals" },
  { type: "coverage", label: "Reporting coverage by LGA", category: "Reporting progress", rows: "12 LGAs" },
  { type: "polling-units", label: "Polling unit directory", category: "Geographical", rows: "72 units" },
  { type: "submissions", label: "Submission & validation register", category: "Verification", rows: "All submissions" },
  { type: "incidents", label: "Election incident report", category: "Incident", rows: "All incidents" },
  { type: "gps", label: "GPS location verification", category: "Geospatial", rows: "GPS observations" },
  { type: "agents", label: "Agent performance & assignments", category: "Agents", rows: "All users" },
  { type: "audit", label: "Audit trail integrity export", category: "Audit", rows: "All events" },
];

export function ReportsClient({ reports, readOnly }: { reports: { id: string; title: string; category: string; format: string; scope: string; generatedBy: string; rowCount: number; generatedAt: string }[]; readOnly: boolean }) {
  const router = useRouter();
  const [type, setType] = useState("overview");
  const [title, setTitle] = useState("Daily Situation Room Summary");
  const [scope, setScope] = useState("National");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const generate = async () => {
    if (readOnly) { setToast("Your current role cannot generate reports."); return; }
    setBusy(true);
    const ds = DATASETS.find((x) => x.type === type)!;
    const res = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, title, category: ds.category, format: "CSV", scope, generatedBy: "Situation Room Operator" }) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) { setToast(data.error ?? "Generation failed"); return; }
    setToast(`${title} generated. Download started and report registered in the audit trail.`);
    router.refresh();
    window.location.href = data.download;
  };
  return (
    <>
      {toast && <div className="mb-4 card card-pad !py-3 text-[12px] text-[var(--accent)] flex items-center justify-between"><span className="flex gap-2 items-center"><Icon name="check" size={15} />{toast}</span><button onClick={() => setToast("")} className="text-[var(--muted)]"><Icon name="close" size={14} /></button></div>}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <div className="card xl:col-span-1">
          <div className="card-head"><div><div className="card-title">Generate report</div><div className="card-sub">Select a controlled dataset and scope</div></div></div>
          <div className="card-pad space-y-4">
            <div><label className="field-label">Report dataset</label><select className="select" value={type} onChange={(e) => { setType(e.target.value); setTitle(DATASETS.find((x) => x.type === e.target.value)?.label ?? "Report"); }}>{DATASETS.map((x) => <option key={x.type} value={x.type}>{x.label}</option>)}</select></div>
            <div><label className="field-label">Report title</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div><label className="field-label">Geographical scope</label><select className="select" value={scope} onChange={(e) => setScope(e.target.value)}>{["National", "Lagos", "Kano", "Rivers", "FCT Abuja", "All LGAs", "Open cases"].map((x) => <option key={x}>{x}</option>)}</select></div>
            <div><label className="field-label">Export format</label><select className="select" defaultValue="CSV"><option>CSV</option><option disabled>PDF (specification)</option><option disabled>XLSX (specification)</option><option disabled>DOCX (specification)</option></select><div className="help mt-1.5">CSV is live in this demonstration; other formats are specified in the reporting module.</div></div>
            <button className="btn btn-primary w-full" onClick={generate} disabled={busy || readOnly}><Icon name="download" size={14} />{busy ? "Generating…" : "Generate & download"}</button>
            <Note tone="accent">Every export identifies its data source, generation time, verification status and limitations.</Note>
          </div>
        </div>
        <div className="card xl:col-span-2" >
          <div className="card-head"><div><div className="card-title">Report catalogue</div><div className="card-sub">Available reporting categories and their underlying datasets</div></div><Badge tone="neutral">{DATASETS.length} categories</Badge></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 card-pad">{DATASETS.map((x) => <div key={x.type} className="border border-[var(--line)] rounded-md p-3 flex items-start gap-3"><div className="w-7 h-7 rounded-md bg-[#f0f5f2] text-[var(--accent)] flex items-center justify-center shrink-0"><Icon name="reports" size={15} /></div><div className="min-w-0"><div className="text-[12px] font-semibold">{x.label}</div><div className="text-[10.5px] text-[var(--muted)] mt-1">{x.category} · {x.rows}</div><a href={`/api/export?type=${x.type}`} className="text-[10.5px] font-semibold text-[var(--accent)] mt-1.5 inline-flex items-center gap-1">Direct CSV <Icon name="arrow" size={11} /></a></div></div>)}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-head"><div><div className="card-title">Generated reports</div><div className="card-sub">Registered report versions with generation metadata</div></div><Badge tone="neutral">{reports.length} reports</Badge></div>
        <div className="overflow-x-auto scroll-thin"><table className="table"><thead><tr><th>Title</th><th>Category</th><th>Format</th><th>Scope</th><th>Generated by</th><th className="num">Rows</th><th>Generated (WAT)</th></tr></thead><tbody>
          {reports.map((r) => <tr key={r.id}><td className="font-semibold text-[var(--ink)]">{r.title}</td><td>{r.category}</td><td><Badge tone={r.format === "CSV" ? "good" : "neutral"}>{r.format}</Badge></td><td>{r.scope}</td><td>{r.generatedBy}</td><td className="num">{r.rowCount}</td><td className="text-[11px] whitespace-nowrap">{new Date(r.generatedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}</td></tr>)}
        </tbody></table></div>
      </div>
    </>
  );
}
