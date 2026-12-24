"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

type PreviewData = {
  coverage: number; reportingPUs: number; totalPUs: number; approved: number; pending: number;
  openIncidents: number; votes: number; documents: number; auditEvents: number;
  parties: { abbreviation: string; color: string; votes: number; share: number }[];
  states: { id: string; name: string; reporting: number; totalPUs: number; coverage: number }[];
  timeline: { label: string; received: number; approved: number }[];
};

const TABS = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "results", label: "Collation", icon: "results" },
  { id: "field", label: "Field sync", icon: "field" },
] as const;

type Tab = typeof TABS[number]["id"];
const number = (n: number) => new Intl.NumberFormat("en-NG").format(n);

export function LandingPreview({ data }: { data: PreviewData }) {
  const [tab, setTab] = useState<Tab>("overview");
  const max = Math.max(1, ...data.timeline.map((x) => x.received));
  const points = (key: "received" | "approved") => data.timeline.map((x, i) => `${18 + i * (364 / Math.max(1, data.timeline.length - 1))},${105 - (x[key] / max) * 82}`).join(" ");
  return (
    <div className="relative">
      <div className="absolute -inset-5 bg-[var(--accent)]/5 rounded-[26px] rotate-2 -z-10" />
      <div className="bg-white border border-[#d7e0db] rounded-[13px] shadow-[0_28px_70px_rgba(17,29,27,0.14)] overflow-hidden">
        <div className="h-10 px-4 border-b border-[var(--line)] bg-[#fbfcfb] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#d8dedb]"/><span className="w-2 h-2 rounded-full bg-[#d8dedb]"/><span className="w-2 h-2 rounded-full bg-[#d8dedb]"/></div>
          <div className="text-[9px] text-[var(--muted)] mono">BallotWatch / Situation room</div>
          <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-[var(--accent)]"><span className="live-dot !w-1 !h-1"/>Live demo</div>
        </div>
        <div className="flex min-h-[390px]">
          <div className="hidden sm:flex w-[126px] shrink-0 bg-[var(--navy)] p-3 flex-col">
            <div className="flex items-center gap-2 px-1 py-2 mb-4"><span className="w-5 h-5 rounded bg-[var(--accent)] flex items-center justify-center"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M4 5h16v14H4z"/><path d="m8 12 3 3 5-6"/></svg></span><span className="text-[9px] font-semibold text-white">BallotWatch</span></div>
            <div className="space-y-1">{TABS.map((item) => <button key={item.id} onClick={() => setTab(item.id)} className={`w-full flex items-center gap-2 rounded px-2 py-2 text-[8.5px] text-left ${tab === item.id ? "bg-white/10 text-white" : "text-[#91a69e]"}`}><Icon name={item.icon} size={11}/>{item.label}</button>)}</div>
            <div className="mt-auto border-t border-white/10 pt-3 px-1"><div className="text-[7px] uppercase tracking-[0.14em] text-[#69837a]">Environment</div><div className="text-[8px] text-[#a9bbb4] mt-1.5">Simulation workspace</div></div>
          </div>
          <div className="flex-1 min-w-0 bg-[#f7f9f7]">
            <div className="h-9 px-3 sm:px-4 bg-white border-b border-[var(--line)] flex items-center justify-between">
              <div className="flex sm:hidden gap-1">{TABS.map((item) => <button key={item.id} onClick={() => setTab(item.id)} className={`px-2 py-1 rounded text-[8px] font-semibold ${tab === item.id ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)]"}`}>{item.label}</button>)}</div>
              <span className="hidden sm:block text-[9px] font-semibold text-[var(--ink)]">2026 National Collation Simulation</span>
              <span className="text-[8px] text-[var(--muted)]">All figures simulated</span>
            </div>
            <div className="p-3 sm:p-4">
              {tab === "overview" && <>
                <div className="flex items-center justify-between mb-3"><div><div className="text-[12px] font-semibold tracking-[-0.02em]">Election overview</div><div className="text-[8px] text-[var(--muted)] mt-1">Independent observation · human-verified records</div></div><span className="text-[7.5px] px-2 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-semibold">APPROVED RECORDS</span></div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {[{ label: "Coverage", value: `${data.coverage.toFixed(1)}%`, sub: `${data.reportingPUs}/${data.totalPUs} units` }, { label: "Approved", value: number(data.approved), sub: "Ready to collate" }, { label: "Open incidents", value: number(data.openIncidents), sub: "Human assessment" }].map((kpi) => <div key={kpi.label} className="bg-white border border-[var(--line)] rounded-md p-2.5"><div className="text-[7px] uppercase tracking-[0.08em] text-[var(--muted)]">{kpi.label}</div><div className="text-[17px] font-semibold tracking-[-0.04em] mt-1.5 tnum">{kpi.value}</div><div className="text-[7px] text-[var(--muted)] mt-1">{kpi.sub}</div></div>)}
                </div>
                <div className="grid grid-cols-5 gap-2">
                  <div className="col-span-3 bg-white border border-[var(--line)] rounded-md p-3">
                    <div className="flex justify-between items-center"><span className="text-[8.5px] font-semibold">Reporting progress</span><span className="text-[7px] text-[var(--muted)]">Cumulative</span></div>
                    <svg viewBox="0 0 400 120" className="w-full mt-2 h-[105px]" preserveAspectRatio="none">
                      {[25, 50, 75, 100].map((y) => <line key={y} x1="18" x2="382" y1={y} y2={y} stroke="#edf1ef" />)}
                      <polyline points={points("received")} fill="none" stroke="#2f6fa8" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                      <polyline points={points("approved")} fill="none" stroke="#0f6b57" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                    </svg>
                    <div className="flex gap-3 text-[7px] text-[var(--ink-2)]"><span className="flex items-center gap-1"><i className="w-2 h-[2px] bg-[#2f6fa8]"/>Received</span><span className="flex items-center gap-1"><i className="w-2 h-[2px] bg-[var(--accent)]"/>Approved</span></div>
                  </div>
                  <div className="col-span-2 bg-white border border-[var(--line)] rounded-md p-3">
                    <div className="text-[8.5px] font-semibold mb-3">Verified by party</div>
                    <div className="space-y-2.5">{data.parties.map((p) => <div key={p.abbreviation}><div className="flex justify-between text-[7.5px] mb-1"><span className="font-semibold">{p.abbreviation}</span><span className="tnum">{p.share.toFixed(1)}%</span></div><div className="h-1 rounded-full bg-[#edf1ef]"><div className="h-1 rounded-full" style={{ width: `${p.share}%`, background: p.color }}/></div></div>)}</div>
                  </div>
                </div>
              </>}
              {tab === "results" && <>
                <div className="flex items-center justify-between mb-3"><div><div className="text-[12px] font-semibold">Deterministic collation</div><div className="text-[8px] text-[var(--muted)] mt-1">Approved submissions only · {number(data.votes)} valid votes</div></div><span className="text-[7.5px] px-2 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-semibold">LAYER 1 · ACTUAL</span></div>
                <div className="bg-white border border-[var(--line)] rounded-md overflow-hidden mb-3">
                  <div className="grid grid-cols-4 px-3 py-2 bg-[#fbfcfb] border-b border-[var(--line)] text-[7px] uppercase tracking-[0.08em] text-[var(--muted)]"><span>Party</span><span className="text-right">Votes</span><span className="text-right">Share</span><span className="text-right">Status</span></div>
                  {data.parties.map((p) => <div key={p.abbreviation} className="grid grid-cols-4 items-center px-3 py-2.5 border-b border-[var(--line)] last:border-0 text-[8.5px]"><span className="font-semibold flex items-center gap-1.5"><i className="w-1.5 h-1.5 rounded-sm" style={{ background: p.color }}/>{p.abbreviation}</span><span className="text-right tnum font-semibold">{number(p.votes)}</span><span className="text-right tnum">{p.share.toFixed(1)}%</span><span className="text-right text-[var(--accent)] text-[7px] font-semibold">VERIFIED</span></div>)}
                </div>
                <div className="bg-white border border-[var(--line)] rounded-md p-3"><div className="text-[8.5px] font-semibold mb-3">Coverage by state / FCT</div><div className="grid grid-cols-2 gap-x-4 gap-y-2.5">{data.states.map((s) => <div key={s.id}><div className="flex justify-between text-[7.5px] mb-1"><span>{s.name}</span><span className="tnum">{s.reporting}/{s.totalPUs}</span></div><div className="h-1 bg-[#edf1ef] rounded-full"><div className="h-1 bg-[var(--accent)] rounded-full" style={{ width: `${s.coverage}%` }}/></div></div>)}</div></div>
              </>}
              {tab === "field" && <>
                <div className="flex items-center justify-between mb-3"><div><div className="text-[12px] font-semibold">Offline-first field collection</div><div className="text-[8px] text-[var(--muted)] mt-1">Unique client IDs · encrypted local queue</div></div><span className="text-[7.5px] px-2 py-1 rounded-full bg-[#fbf4e7] text-[#9a6a1c] font-semibold">3 PENDING</span></div>
                <div className="grid grid-cols-5 gap-2">
                  <div className="col-span-3 bg-white border border-[var(--line)] rounded-md p-3"><div className="text-[8.5px] font-semibold mb-3">Polling unit result entry</div><div className="grid grid-cols-2 gap-2">{data.parties.map((p) => <div key={p.abbreviation}><div className="text-[7px] text-[var(--muted)] mb-1">{p.abbreviation} votes</div><div className="border border-[var(--line)] rounded px-2 py-1.5 text-[8px] tnum">—</div></div>)}</div><div className="mt-3 border border-dashed border-[var(--line-strong)] rounded-md py-3 text-center text-[7.5px] text-[var(--muted)]">EC8A result sheet · capture document</div></div>
                  <div className="col-span-2 bg-white border border-[var(--line)] rounded-md p-3"><div className="text-[8.5px] font-semibold mb-3">Sync queue</div><div className="space-y-2">{["Result entry", "Document upload", "Incident report"].map((x, i) => <div key={x} className="border border-[var(--line)] rounded p-2"><div className="text-[7.5px] font-medium">{x}</div><div className="flex items-center justify-between mt-1.5"><span className="mono text-[6px] text-[var(--muted)]">client-41{44 + i}</span><span className="text-[6.5px] text-[#9a6a1c]">PENDING</span></div></div>)}</div><div className="mt-2 rounded bg-[var(--accent)] text-white text-center text-[7.5px] font-semibold py-2">Synchronise</div></div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-[7.5px] text-[var(--ink-2)] bg-[var(--accent-soft)] border border-[#d5e8df] rounded-md px-3 py-2"><Icon name="check" size={11} className="text-[var(--accent)]"/> Server acknowledgement recorded before submission status changes.</div>
              </>}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-3 sm:-left-7 bg-white border border-[var(--line)] rounded-lg shadow-[0_12px_30px_rgba(17,29,27,0.12)] px-3.5 py-3 flex items-center gap-2.5">
        <span className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center"><Icon name="check" size={14}/></span>
        <span><span className="block text-[9px] font-semibold">Original submission preserved</span><span className="block mono text-[7px] text-[var(--muted)] mt-1">sha256 · audit chain intact</span></span>
      </div>
    </div>
  );
}
