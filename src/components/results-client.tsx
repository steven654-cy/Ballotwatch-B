"use client";

import { useMemo, useState } from "react";
import { Progress } from "@/components/ui";
import type { CollationRow } from "@/lib/analytics";

export function CollationExplorer({ levels, parties }: { levels: Record<string, CollationRow[]>; parties: { id: string; abbreviation: string; color: string }[] }) {
  const [level, setLevel] = useState<"state" | "lga" | "ward">("lga");
  const [query, setQuery] = useState("");
  const rows = useMemo(() => levels[level].filter((r) => `${r.name} ${r.stateName ?? ""}`.toLowerCase().includes(query.toLowerCase())), [levels, level, query]);
  return (
    <section className="card">
      <div className="card-head flex-wrap">
        <div><div className="card-title">Collation by administrative level</div><div className="card-sub">Deterministic aggregation of approved submissions. Missing results are shown as blank coverage, never as zero votes.</div></div>
        <div className="flex items-center gap-2">
          <input className="input !w-[170px] !py-[6px]" placeholder="Filter area…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="flex rounded-md border border-[var(--line-strong)] overflow-hidden">
            {(["state", "lga", "ward"] as const).map((l) => <button key={l} onClick={() => setLevel(l)} className={`px-3 py-[7px] text-[11.5px] font-semibold capitalize ${level === l ? "bg-[var(--accent)] text-white" : "bg-white text-[var(--ink-2)] hover:bg-[var(--canvas)]"}`}>{l === "lga" ? "LGA" : l}</button>)}
          </div>
        </div>
      </div>
      <div className="overflow-x-auto scroll-thin max-h-[520px]">
        <table className="table">
          <thead><tr><th>{level === "lga" ? "LGA" : level === "state" ? "State / FCT" : "Ward"}</th>{level !== "state" && <th>State</th>}<th className="num">Units</th><th className="num">Approved</th><th>Coverage</th>{parties.map((p) => <th key={p.id} className="num"><span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-sm" style={{ background: p.color }} />{p.abbreviation}</span></th>)}<th className="num">Total</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-semibold text-[var(--ink)] whitespace-nowrap">{r.name}</td>
                {level !== "state" && <td className="whitespace-nowrap">{r.stateName}</td>}
                <td className="num">{r.totalPUs}</td>
                <td className="num">{r.approved}</td>
                <td><div className="flex items-center gap-2 min-w-[95px]"><Progress value={r.coverage} /><span className="text-[10.5px] tnum">{r.coverage.toFixed(0)}%</span></div></td>
                {parties.map((p) => <td key={p.id} className="num">{r.approved ? (r.votes[p.id] ?? 0).toLocaleString() : <span className="text-[var(--muted)]">—</span>}</td>)}
                <td className="num font-semibold">{r.total.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-3 border-t border-[var(--line)] text-[11px] text-[var(--muted)]">Showing {rows.length} {level === "lga" ? "LGAs" : level === "ward" ? "wards" : "states"} · figures from {rows.reduce((a, b) => a + b.approved, 0)} approved submissions</div>
    </section>
  );
}
