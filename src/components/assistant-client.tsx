"use client";

import { useState } from "react";
import { Badge, Note } from "@/components/ui";
import { Icon } from "@/components/icons";

type Answer = { answer: string; metrics?: { label: string; value: string }[]; table?: { headers: string[]; rows: string[][] }; queries: string[]; note: string; generatedAt: string };
type Message = { role: "user" | "assistant"; text?: string; data?: Answer };
const PROMPTS = [
  "Give me the current reporting status across all LGAs.",
  "How many polling units have submitted result sheets?",
  "Summarise the outstanding verification cases.",
  "Show the breakdown of verified results by ward.",
  "Generate today's situation report.",
  "Compare manually entered results with extracted document figures.",
];

export function AssistantClient() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput(""); setBusy(true);
    const res = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
    const data: Answer = await res.json();
    setMessages((m) => [...m, { role: "assistant", data }]);
    setBusy(false);
  };
  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
      <section className="card xl:col-span-3 flex flex-col" style={{ minHeight: 620 }}>
        <div className="card-head"><div><div className="card-title">AI situation room assistant</div><div className="card-sub">Natural-language questions answered by controlled database queries</div></div><Badge tone="good" dot>Read-only</Badge></div>
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scroll-thin" style={{ maxHeight: 540 }}>
          {messages.length === 0 && <div className="py-8 text-center"><div className="w-11 h-11 mx-auto rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center"><Icon name="assistant" size={22} /></div><div className="text-[15px] font-semibold mt-4">Ask the situation room</div><div className="text-[12px] text-[var(--ink-2)] mt-2 max-w-md mx-auto leading-relaxed">Answers come from a fixed set of auditable queries over verified and submitted records. The assistant cannot modify election results or access restricted sensitive records.</div></div>}
          {messages.map((m, i) => m.role === "user" ? <div key={i} className="flex justify-end"><div className="bg-[var(--accent)] text-white rounded-lg rounded-br-sm px-4 py-2.5 text-[12.5px] max-w-[85%]">{m.text}</div></div> : <div key={i} className="space-y-3">
            <div className="flex items-start gap-2.5"><div className="w-7 h-7 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0 mt-0.5"><Icon name="assistant" size={15} /></div><div className="flex-1 min-w-0">
              <div className="bg-[#f7faf8] border border-[var(--line)] rounded-lg rounded-tl-sm px-4 py-3 text-[12.5px] leading-relaxed text-[var(--ink)]">{m.data?.answer}</div>
              {!!m.data?.metrics?.length && <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">{m.data.metrics.map((x) => <div key={x.label} className="card !rounded-md px-3 py-2.5"><div className="eyebrow text-[9px] truncate">{x.label}</div><div className="text-[16px] font-semibold tnum mt-1">{x.value}</div></div>)}</div>}
              {m.data?.table && <div className="mt-3 card overflow-hidden"><div className="overflow-x-auto scroll-thin max-h-[260px]"><table className="table"><thead><tr>{m.data.table.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{m.data.table.rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci} className={ci > 1 ? "num" : ""}>{c}</td>)}</tr>)}</tbody></table></div></div>}
              <div className="flex flex-wrap gap-1.5 mt-3">{m.data?.queries.map((q) => <span key={q} className="mono text-[10px] px-2 py-1 rounded bg-[#f0f4f2] text-[var(--ink-2)] border border-[var(--line)]">{q}()</span>)}</div>
              <div className="text-[10.5px] text-[var(--muted)] mt-2 leading-relaxed">{m.data?.note}</div>
            </div></div>
          </div>)}
          {busy && <div className="flex items-center gap-2 text-[11.5px] text-[var(--muted)]"><span className="live-dot" /> Running controlled queries…</div>}
        </div>
        <div className="border-t border-[var(--line)] p-4 flex gap-2"><input className="input" placeholder="Ask about reporting, verification, results, incidents…" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask(input)} /><button className="btn btn-primary" onClick={() => ask(input)} disabled={busy}>Ask <Icon name="arrow" size={14} /></button></div>
      </section>
      <div className="space-y-4">
        <div className="card card-pad"><div className="eyebrow mb-3">Suggested questions</div><div className="space-y-2">{PROMPTS.map((p) => <button key={p} onClick={() => ask(p)} disabled={busy} className="w-full text-left text-[11.5px] text-[var(--ink-2)] border border-[var(--line)] rounded-md px-3 py-2.5 hover:border-[var(--accent)] hover:bg-[#f5faf7] transition-colors">{p}</button>)}</div></div>
        <div className="card card-pad"><div className="eyebrow mb-3">Intelligence guardrails</div><div className="space-y-2.5 text-[11.5px] text-[var(--ink-2)]">{["Controlled, predefined API queries only", "No unrestricted access to sensitive records", "No permission to modify verified results", "Deterministic arithmetic, not LLM addition", "Query provenance shown with each answer", "Estimates labelled separately from actuals"].map((x) => <div key={x} className="flex gap-2"><Icon name="check" size={13} className="text-[var(--accent)] mt-0.5 shrink-0" />{x}</div>)}</div></div>
        <div className="p-3"><Note tone="accent">The assistant sits in a dedicated AI services layer. OCR, computer vision, analytics and reporting use separate services with human oversight.</Note></div>
      </div>
    </div>
  );
}
