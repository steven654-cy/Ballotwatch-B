"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Note, Progress, StatusBadge } from "@/components/ui";
import { Icon } from "@/components/icons";

export type ReviewRow = {
  id: string; reference: string; puName: string; puCode: string; lga: string; state: string;
  status: string; submittedAt: string; votes: Record<string, number>; extracted: Record<string, number | null>;
  valid: number; rejected: number; cast: number; flags: string[]; docName: string | null; confidence: number | null;
  gpsStatus: string | null; officer: string | null;
};

const DECISIONS = [
  { key: "approved", label: "Approve for aggregation", tone: "btn-primary", note: "Eligible for verified collation" },
  { key: "verified", label: "Verify only", tone: "", note: "Human-verified, held before aggregation" },
  { key: "disputed", label: "Mark disputed", tone: "btn-danger", note: "Retained with reason & evidence" },
  { key: "rejected", label: "Reject submission", tone: "btn-danger", note: "Agent may resubmit" },
];

export function VerificationClient({ rows, role, officer }: { rows: ReviewRow[]; role: string; officer: string }) {
  const router = useRouter();
  const allowed = ["super_administrator", "verification_officer", "national_administrator", "lga_coordinator", "state_administrator"].includes(role);
  const [queue, setQueue] = useState(rows);
  const [selected, setSelected] = useState<ReviewRow | null>(rows[0] ?? null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const decide = async (decision: string) => {
    if (!selected) return;
    setBusy(true);
    const res = await fetch("/api/verification", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ submissionId: selected.id, decision, reason, officer }) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) { setToast(data.error ?? "Decision failed"); return; }
    setToast(`${selected.reference} → ${decision.replaceAll("_", " ")}. Decision appended to audit trail.`);
    setQueue((q) => q.filter((r) => r.id !== selected.id));
    setSelected(queue.find((r) => r.id !== selected.id) ?? null);
    setReason("");
    router.refresh();
  };

  return (
    <>
      <div className="mb-4"><Note tone={allowed ? "accent" : "warn"}>{allowed ? <><strong>Separation of duties.</strong> The submitting agent cannot approve their own result. Each decision records the officer, reason, previous status and a hash-chained audit event; disputed records remain accessible to auditors.</> : <><strong>Read-only context.</strong> Your current role ({role.replaceAll("_", " ")}) cannot make verification decisions. Switch to Verification Officer or Super Administrator in the top bar to exercise the workflow.</>}</Note></div>
      {toast && <div className="mb-4 flex items-center justify-between card card-pad !py-3 text-[12px] text-[var(--accent)] font-medium"><span className="flex items-center gap-2"><Icon name="check" size={15} />{toast}</span><button onClick={() => setToast("")} className="text-[var(--muted)]"><Icon name="close" size={14} /></button></div>}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <section className="card xl:col-span-2">
          <div className="card-head"><div><div className="card-title">Review queue</div><div className="card-sub">{queue.length} cases awaiting human review</div></div><Badge tone="warn">{queue.length} open</Badge></div>
          <div className="overflow-y-auto max-h-[640px] scroll-thin">
            {queue.length === 0 && <div className="p-8 text-center text-[12px] text-[var(--muted)]">Queue cleared. All available cases reviewed.</div>}
            {queue.map((r) => (
              <button key={r.id} onClick={() => { setSelected(r); setReason(""); }} className={`w-full text-left px-4 py-3.5 border-b border-[var(--line)] last:border-0 ${selected?.id === r.id ? "bg-[#f1f8f5]" : "hover:bg-[var(--canvas)]"}`}>
                <div className="flex items-center justify-between gap-2"><span className="mono text-[11.5px] font-semibold text-[var(--ink)]">{r.reference}</span><StatusBadge status={r.status} /></div>
                <div className="text-[12px] font-medium mt-1.5">{r.puName}</div>
                <div className="flex items-center justify-between mt-2"><span className="text-[10.5px] text-[var(--muted)]">{r.lga} · {r.state}</span>{r.flags.length > 0 && <Badge tone="warn">{r.flags.length} flag{r.flags.length > 1 ? "s" : ""}</Badge>}</div>
              </button>
            ))}
          </div>
        </section>

        <section className="card xl:col-span-3">
          {selected ? (
            <>
              <div className="card-head"><div><div className="card-title">Review workspace</div><div className="card-sub mono">{selected.reference} · {selected.puCode}</div></div><Badge tone="neutral">Document comparison</Badge></div>
              <div className="card-pad space-y-5">
                <div className="grid grid-cols-3 gap-3">
                  {[["Valid votes", selected.valid], ["Rejected", selected.rejected], ["Total cast", selected.cast]].map(([l, v]) => <div key={String(l)} className="border border-[var(--line)] rounded-md p-3"><div className="eyebrow text-[9px]">{l}</div><div className="text-[18px] font-semibold tnum mt-1">{Number(v).toLocaleString()}</div></div>)}
                </div>
                <div><div className="eyebrow mb-2">Manual entry vs. AI extraction</div>
                  <table className="table border border-[var(--line)]"><thead><tr><th>Party</th><th className="num">Agent entry</th><th className="num">Extracted (EC8A)</th><th className="num">Confidence</th></tr></thead><tbody>
                    {Object.entries(selected.votes).map(([party, v]) => <tr key={party}><td className="font-semibold text-[var(--ink)]">{party}</td><td className="num">{v}</td><td className={`num ${selected.extracted[party] != null && selected.extracted[party] !== v ? "text-[var(--red)] font-semibold" : ""}`}>{selected.extracted[party] ?? "—"}</td><td className="num text-[var(--muted)]">{selected.confidence != null ? `${(selected.confidence * 100).toFixed(0)}%` : "—"}</td></tr>)}
                  </tbody></table>
                  <div className="text-[10.5px] text-[var(--muted)] mt-2">{selected.docName ?? "No document attached"} · {selected.gpsStatus ? `GPS: ${selected.gpsStatus.replaceAll("_", " ")}` : "No GPS observation"}</div>
                </div>
                {selected.flags.length > 0 && <div><div className="eyebrow mb-2">Automated validation findings</div><div className="space-y-1.5">{selected.flags.map((f, i) => <div key={i} className="text-[11.5px] text-[var(--ink-2)] flex gap-2"><span className="text-[var(--amber)]">●</span>{f}</div>)}</div></div>}
                {selected.confidence != null && <div><div className="flex justify-between text-[11px] mb-1.5"><span className="text-[var(--muted)]">Document extraction confidence</span><span className="font-semibold tnum">{(selected.confidence * 100).toFixed(0)}%</span></div><Progress value={selected.confidence * 100} /></div>}
                <div><label className="field-label">Review reason / decision note</label><textarea className="input min-h-[76px]" placeholder="Record why this decision was made…" value={reason} onChange={(e) => setReason(e.target.value)} /></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {DECISIONS.map((d) => <button key={d.key} disabled={!allowed || busy} onClick={() => decide(d.key)} className={`btn justify-start !py-2.5 ${d.tone}`}><Icon name={d.key === "approved" || d.key === "verified" ? "check" : "close"} size={14} /><span className="text-left"><span className="block">{d.label}</span><span className="block text-[10px] font-normal opacity-70">{d.note}</span></span></button>)}
                </div>
                <div className="text-[10.5px] text-[var(--muted)]">Reviewing as <strong>{officer}</strong> · decision is append-only and cannot silently alter the original submission.</div>
              </div>
            </>
          ) : <div className="p-12 text-center text-[12.5px] text-[var(--muted)]">Select a case from the queue, or the queue is clear.</div>}
        </section>
      </div>
    </>
  );
}
