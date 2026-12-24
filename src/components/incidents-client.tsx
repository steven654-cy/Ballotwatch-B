"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Note } from "@/components/ui";
import { Icon } from "@/components/icons";

export type IncidentRow = {
  id: string; reference: string; category: string; severity: string; status: string; description: string;
  puName: string; lga: string; state: string; occurredAt: string; locationShared: boolean; officer: string | null;
  updates: { actor: string; status: string; note: string; date: string }[];
};

const NEXT: Record<string, { key: string; label: string }[]> = {
  reported: [{ key: "acknowledged", label: "Acknowledge" }, { key: "under_review", label: "Open review" }],
  acknowledged: [{ key: "under_review", label: "Open review" }, { key: "resolved", label: "Resolve" }],
  under_review: [{ key: "resolved", label: "Resolve" }],
  resolved: [],
};

export function IncidentsClient({ rows, readOnly }: { rows: IncidentRow[]; readOnly: boolean }) {
  const router = useRouter();
  const [tab, setTab] = useState("open");
  const [selected, setSelected] = useState<string | null>(rows[0]?.id ?? null);
  const [items, setItems] = useState(rows);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const visible = useMemo(() => items.filter((i) => tab === "all" || (tab === "open" ? i.status !== "resolved" : i.status === "resolved")), [items, tab]);
  const detail = items.find((i) => i.id === selected);
  const update = async (id: string, status: string) => {
    setBusy(true);
    const res = await fetch("/api/incidents", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status, actor: "Situation Room Operator", note: `Status advanced to ${status.replaceAll("_", " ")} after human assessment.` }) });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) { setToast(data.error ?? "Update failed"); return; }
    setToast(`Incident status updated to ${status.replaceAll("_", " ")}. Response history appended.`);
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, status, officer: "Situation Room Operator", updates: [...i.updates, { actor: "Situation Room Operator", status, note: "Status advanced after human assessment.", date: new Date().toISOString() }] } : i));
    router.refresh();
  };
  const sevTone = (s: string) => s === "critical" ? "bad" : s === "high" ? "warn" : s === "medium" ? "info" : "neutral";

  return (
    <>
      {toast && <div className="mb-4 card card-pad !py-3 text-[12px] text-[var(--accent)] flex items-center justify-between"><span className="flex gap-2 items-center"><Icon name="check" size={15} />{toast}</span><button onClick={() => setToast("")} className="text-[var(--muted)]"><Icon name="close" size={14} /></button></div>}
      {readOnly && <div className="mb-4"><Note tone="warn">Your current role has read-only incident access. Switch to an administrative role to acknowledge or resolve reports.</Note></div>}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <section className="card xl:col-span-3">
          <div className="card-head flex-wrap"><div><div className="card-title">Incident register</div><div className="card-sub">Offline reports are clearly distinguished from transmitted alerts</div></div><div className="flex rounded-md border border-[var(--line-strong)] overflow-hidden">{["open", "resolved", "all"].map((t) => <button key={t} onClick={() => setTab(t)} className={`px-3 py-[6px] text-[11.5px] font-semibold capitalize ${tab === t ? "bg-[var(--accent)] text-white" : "bg-white"}`}>{t}</button>)}</div></div>
          <div className="overflow-x-auto scroll-thin max-h-[660px]"><table className="table"><thead><tr><th>Reference</th><th>Category</th><th>Area</th><th>Severity</th><th>Status</th><th>Occurred</th></tr></thead><tbody>
            {visible.map((i) => <tr key={i.id} className="table-click" onClick={() => setSelected(i.id)}><td className="mono font-semibold text-[var(--ink)]">{i.reference}</td><td>{i.category}</td><td className="text-[11.5px]">{i.lga}<div className="text-[var(--muted)]">{i.state}</div></td><td><Badge tone={sevTone(i.severity)}>{i.severity}</Badge></td><td><Badge tone={i.status === "resolved" ? "good" : i.status === "reported" ? "warn" : "info"} dot>{i.status.replaceAll("_", " ")}</Badge></td><td className="text-[11px] whitespace-nowrap">{new Date(i.occurredAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })}</td></tr>)}
          </tbody></table></div>
        </section>
        <section className="card xl:col-span-2">
          {detail ? <>
            <div className="card-head"><div><div className="card-title">Incident response</div><div className="card-sub mono">{detail.reference}</div></div><Badge tone={detail.status === "resolved" ? "good" : "warn"}>{detail.status.replaceAll("_", " ")}</Badge></div>
            <div className="card-pad space-y-5">
              <div><div className="eyebrow mb-1.5">{detail.category} · {detail.severity} severity</div><div className="text-[12.5px] text-[var(--ink-2)] leading-relaxed">{detail.description}</div></div>
              <div className="grid grid-cols-2 gap-3 text-[11.5px]"><div><div className="eyebrow text-[9.5px]">Polling unit</div>{detail.puName}</div><div><div className="eyebrow text-[9.5px]">Response officer</div>{detail.officer ?? "Awaiting assignment"}</div><div><div className="eyebrow text-[9.5px]">Location shared</div>{detail.locationShared ? "Voluntarily" : "Not shared"}</div><div><div className="eyebrow text-[9.5px]">Occurred</div>{new Date(detail.occurredAt).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })}</div></div>
              <div><div className="eyebrow mb-2">Response history</div><div className="space-y-3">{detail.updates.map((u, idx) => <div key={idx} className="border-l-2 border-[var(--accent)] pl-3"><div className="text-[11.5px] font-semibold capitalize">{u.status.replaceAll("_", " ")} · {u.actor}</div><div className="text-[11px] text-[var(--ink-2)] mt-0.5">{u.note}</div></div>)}</div></div>
              {NEXT[detail.status]?.length > 0 && <div className="flex flex-wrap gap-2">{NEXT[detail.status].map((a) => <button key={a.key} className={`btn btn-sm ${a.key === "resolved" ? "btn-primary" : ""}`} disabled={readOnly || busy} onClick={() => update(detail.id, a.key)}>{a.label}</button>)}</div>}
              <Note>Emergency notification workflow: report received → classified → authorised personnel notified → human assessment → status & resolution recorded.</Note>
            </div>
          </> : <div className="p-12 text-center text-[12px] text-[var(--muted)]">Select an incident to review its response history.</div>}
        </section>
      </div>
    </>
  );
}
