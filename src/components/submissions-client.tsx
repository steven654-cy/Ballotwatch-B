"use client";

import { useMemo, useState } from "react";
import { Badge, Note, Progress, StatusBadge } from "@/components/ui";
import { Icon } from "@/components/icons";
import { STATUS_LABELS } from "@/lib/format";

export type SubmissionRow = {
  id: string; reference: string; puName: string; puCode: string; state: string; lga: string; ward: string;
  status: string; source: string; agent: string; submittedAt: string; syncStatus: string;
  accreditation: number; valid: number; rejected: number; cast: number;
  votes: Record<string, number>; extracted: Record<string, number | null>;
  flags: string[]; docName: string | null; docQuality: string | null; ocrConfidence: number | null; ocrEngine: string | null;
  gps: { status: string; lat: number | null; lon: number | null; accuracy: number | null; distance: number | null } | null;
  observations: string; history: { officer: string; decision: string; reason: string; date: string }[];
};

export function SubmissionsClient({ rows }: { rows: SubmissionRow[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [state, setState] = useState("all");
  const [selected, setSelected] = useState<SubmissionRow | null>(null);
  const states = [...new Set(rows.map((r) => r.state))].sort();
  const filtered = useMemo(() => rows.filter((r) =>
    (status === "all" || r.status === status) && (state === "all" || r.state === state) &&
    `${r.reference} ${r.puName} ${r.puCode} ${r.agent}`.toLowerCase().includes(query.toLowerCase())
  ), [rows, query, status, state]);

  return (
    <>
      <div className="card mb-4">
        <div className="card-head flex-wrap">
          <div><div className="card-title">Submission register</div><div className="card-sub">Idempotent client identifiers · original figures immutable · corrections recorded as separate events</div></div>
          <div className="flex flex-wrap gap-2">
            <input className="input !w-[200px] !py-[6px]" placeholder="Search reference or unit…" value={query} onChange={(e) => setQuery(e.target.value)} />
            <select className="select !w-auto !py-[6px]" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option>{Object.keys(STATUS_LABELS).map((k) => <option key={k} value={k}>{STATUS_LABELS[k]}</option>)}</select>
            <select className="select !w-auto !py-[6px]" value={state} onChange={(e) => setState(e.target.value)}><option value="all">All states</option>{states.map((x) => <option key={x} value={x}>{x}</option>)}</select>
          </div>
        </div>
        <div className="overflow-x-auto scroll-thin">
          <table className="table">
            <thead><tr><th>Reference</th><th>Polling unit</th><th>State / LGA</th><th>Agent</th><th>Status</th><th>Channel</th><th className="num">Valid votes</th><th className="num">Flags</th><th>Submitted</th><th /></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="table-click" onClick={() => setSelected(r)}>
                  <td className="mono font-semibold text-[var(--ink)]">{r.reference}</td>
                  <td>{r.puName}<div className="text-[10.5px] text-[var(--muted)] mono">{r.puCode}</div></td>
                  <td>{r.state}<div className="text-[10.5px] text-[var(--muted)]">{r.lga}</div></td>
                  <td>{r.agent}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="capitalize">{r.source}</td>
                  <td className="num">{r.valid.toLocaleString()}</td>
                  <td className="num">{r.flags.length ? <Badge tone="warn">{r.flags.length}</Badge> : <span className="text-[var(--muted)]">0</span>}</td>
                  <td className="text-[11.5px] whitespace-nowrap">{new Date(r.submittedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}</td>
                  <td><Icon name="chevron" size={13} className="text-[var(--muted)]" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-[var(--line)] text-[11px] text-[var(--muted)] flex justify-between"><span>{filtered.length} of {rows.length} submissions</span><span>Click a row for provenance, validation and document detail</span></div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setSelected(null)}>
          <div className="absolute inset-0 bg-[var(--navy)]/35" />
          <div className="relative w-full max-w-[520px] bg-white h-full overflow-y-auto shadow-2xl scroll-thin" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white z-10 border-b border-[var(--line)] px-6 py-4 flex items-start justify-between">
              <div><div className="eyebrow eyebrow-accent">Submission provenance</div><div className="text-[17px] font-semibold mt-1 mono">{selected.reference}</div><div className="text-[11.5px] text-[var(--muted)] mt-1">{selected.puName} · {selected.lga}</div></div>
              <button className="p-1.5 text-[var(--muted)] hover:text-[var(--ink)]" onClick={() => setSelected(null)}><Icon name="close" size={17} /></button>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-2 flex-wrap"><StatusBadge status={selected.status} /><Badge tone="neutral">{selected.source} channel</Badge><Badge tone="neutral">{selected.syncStatus}</Badge></div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[["Accreditation", selected.accreditation], ["Valid votes", selected.valid], ["Rejected", selected.rejected], ["Total cast", selected.cast]].map(([l, v]) => <div key={String(l)} className="border border-[var(--line)] rounded-md p-3"><div className="eyebrow text-[9px]">{l}</div><div className="text-[17px] font-semibold tnum mt-1">{Number(v).toLocaleString()}</div></div>)}
              </div>
              <div>
                <div className="eyebrow mb-2">Original figures vs. document extraction</div>
                <table className="table border border-[var(--line)] rounded-md"><thead><tr><th>Party</th><th className="num">Agent entry</th><th className="num">OCR extraction</th><th className="num">Delta</th></tr></thead><tbody>
                  {Object.entries(selected.votes).map(([party, v]) => {
                    const ex = selected.extracted[party];
                    return <tr key={party}><td className="font-semibold text-[var(--ink)]">{party}</td><td className="num">{v}</td><td className="num">{ex ?? <span className="text-[var(--muted)]">—</span>}</td><td className="num">{ex == null ? "—" : ex - v === 0 ? <span className="text-[var(--accent)]">0</span> : <span className="text-[var(--red)] font-semibold">{ex - v > 0 ? "+" : ""}{ex - v}</span>}</td></tr>;
                  })}
                </tbody></table>
                <div className="text-[10.5px] text-[var(--muted)] mt-2">AI-extracted figures are advisory only and never automatically become verified results.</div>
              </div>
              <div>
                <div className="eyebrow mb-2">Automated validation flags ({selected.flags.length})</div>
                {selected.flags.length ? <div className="space-y-2">{selected.flags.map((f, i) => <div key={i} className="flex gap-2 text-[11.5px] text-[var(--ink-2)]"><span className="text-[var(--amber)] mt-0.5">●</span>{f}</div>)}</div> : <Note tone="accent">All automated checks passed: totals reconcile, document present, GPS within tolerance.</Note>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><div className="eyebrow mb-2">Result sheet</div><div className="text-[12px] text-[var(--ink-2)]">{selected.docName ?? "No document attached"}</div>{selected.docName && <div className="text-[11px] text-[var(--muted)] mt-1">Template EC8A · quality: {selected.docQuality}</div>}{selected.ocrConfidence != null && <div className="mt-3"><div className="flex justify-between text-[11px] mb-1"><span className="text-[var(--muted)]">Extraction confidence</span><span className="font-semibold tnum">{(selected.ocrConfidence * 100).toFixed(0)}%</span></div><Progress value={selected.ocrConfidence * 100} /></div>}</div>
                <div><div className="eyebrow mb-2">Location verification</div>{selected.gps ? <div className="space-y-1 text-[11.5px] text-[var(--ink-2)]"><div className="capitalize">Status: <span className="font-semibold">{selected.gps.status.replaceAll("_", " ")}</span></div><div>Accuracy: {selected.gps.accuracy?.toFixed(1)} m</div><div>Distance from unit: {selected.gps.distance?.toFixed(0)} m</div><div className="mono text-[10.5px] text-[var(--muted)]">{selected.gps.lat?.toFixed(4)}, {selected.gps.lon?.toFixed(4)}</div></div> : <div className="text-[11.5px] text-[var(--muted)]">No GPS observation recorded.</div>}</div>
              </div>
              <div><div className="eyebrow mb-2">Agent observations</div><div className="text-[12px] text-[var(--ink-2)] leading-relaxed bg-[var(--canvas)] border border-[var(--line)] rounded-md p-3">{selected.observations || "No observation notes."}</div></div>
              <div><div className="eyebrow mb-2">Verification history</div>{selected.history.length ? <div className="space-y-3">{selected.history.map((h, i) => <div key={i} className="border-l-2 border-[var(--accent)] pl-3"><div className="text-[11.5px] font-semibold capitalize">{h.decision.replaceAll("_", " ")} · {h.officer}</div><div className="text-[11px] text-[var(--ink-2)] mt-1">{h.reason}</div><div className="text-[10px] text-[var(--muted)] mt-1">{new Date(h.date).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} WAT</div></div>)}</div> : <div className="text-[11.5px] text-[var(--muted)]">No human review decision recorded yet.</div>}</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
