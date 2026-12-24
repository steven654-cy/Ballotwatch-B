import Link from "next/link";
import { getDataset, fmt } from "@/lib/data";
import { summary, partyTotals, progressTimeline, collationBy } from "@/lib/analytics";
import { LandingNav, Brand } from "@/components/landing-nav";
import { LandingPreview } from "@/components/landing-preview";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

const CAPABILITIES = [
  {
    number: "01", icon: "field", title: "Offline-first field collection",
    description: "Authorised agents capture results, documents, observations and incidents — even when connectivity is unavailable.",
    points: ["Assigned polling unit directory", "GPS and result sheet capture", "Idempotent background synchronisation"],
    href: "/field", link: "Explore the field console",
  },
  {
    number: "02", icon: "verification", title: "Human review, not auto-approval",
    description: "OCR and validation highlight risk, while authorised officers compare evidence and record every decision with a reason.",
    points: ["Manual entry vs. document extraction", "Reconciliation and quality checks", "Verified, disputed and rejected states"],
    href: "/verification", link: "Open the verification queue",
  },
  {
    number: "03", icon: "results", title: "Deterministic collation",
    description: "Approved polling unit records aggregate mathematically through the administrative hierarchy — never through AI arithmetic.",
    points: ["Ward, LGA, state and national totals", "Approved records only", "Missing results distinguished from zero"],
    href: "/results", link: "View results collation",
  },
];

const MODULES = [
  { icon: "submissions", code: "M03", title: "Results management", text: "Structured polling unit submissions with original figures, documents and validation findings preserved.", href: "/submissions" },
  { icon: "assistant", code: "M04", title: "Document intelligence", text: "OCR extraction confidence and manual-entry comparisons route uncertainty to human review.", href: "/verification" },
  { icon: "geo", code: "M07", title: "Geospatial validation", text: "Registered coordinates, coverage mapping and confidential location-verification workflows.", href: "/geospatial" },
  { icon: "incidents", code: "M08", title: "Incident response", text: "Classified incident reports, acknowledgement, response history and resolution tracking.", href: "/incidents" },
  { icon: "analytics", code: "M11", title: "Situation room analytics", text: "Live reporting progress, verified results, completeness and clearly labelled scenarios.", href: "/analytics" },
  { icon: "audit", code: "M15", title: "Audit & reporting", text: "Append-only activity history and exports with source, timing and verification metadata.", href: "/audit" },
];

const STEPS = [
  { number: "01", title: "Capture", text: "Agents submit figures, evidence, GPS and observations from an assigned polling unit.", tag: "Field application" },
  { number: "02", title: "Validate", text: "Automated rules reconcile totals, compare documents and surface quality issues.", tag: "Rules + OCR" },
  { number: "03", title: "Verify", text: "An authorised officer reviews the evidence and records an accountable decision.", tag: "Human authority" },
  { number: "04", title: "Collate & respond", text: "Approved records aggregate while incidents, coverage and reports stay in one view.", tag: "Situation room" },
];

export default async function LandingPage() {
  const d = await getDataset();
  const s = summary(d);
  const parties = partyTotals(d);
  const states = collationBy(d, "state");
  const timeline = progressTimeline(d);
  const auditChain = [...d.auditLogs].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).slice(-3);

  return (
    <main className="bg-[#fbfcfa]">
      <LandingNav />

      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div className="landing-grid absolute inset-0 pointer-events-none" />
        <div className="absolute -top-40 right-[-10%] w-[620px] h-[620px] rounded-full bg-[var(--accent)]/[0.045] blur-3xl pointer-events-none" />
        <div className="relative max-w-[1240px] mx-auto px-5 sm:px-8 pt-14 pb-16 sm:pt-20 lg:pt-24 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-[0.88fr_1.12fr] gap-14 lg:gap-12 items-center">
            <div className="max-w-[570px]">
              <div className="inline-flex items-center gap-2.5 border border-[#d6e4dd] bg-[#f1f7f4] rounded-full px-3 py-1.5 text-[10.5px] font-semibold text-[var(--accent)]">
                <span className="live-dot" /> Independent election operations platform
              </div>
              <h1 className="mt-7 text-[clamp(2.85rem,6vw,4.65rem)] font-semibold leading-[0.99] tracking-[-0.058em] text-[var(--ink)]">
                Every result.<br /><span className="text-[var(--accent)]">Verified.</span><br />Accounted for.
              </h1>
              <p className="mt-7 text-[15px] sm:text-[16px] leading-[1.75] text-[var(--ink-2)] max-w-[510px]">
                BallotWatch brings field submissions, human verification, deterministic collation, geospatial intelligence and incident response into one auditable election operations platform.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/dashboard" className="btn btn-primary !px-5 !py-3 !text-[13px]">Explore live situation room <Icon name="arrow" size={15} /></Link>
                <Link href="/field" className="btn !px-5 !py-3 !text-[13px]"><Icon name="field" size={15} /> Try the field console</Link>
              </div>
              <div className="mt-7 flex items-start gap-2.5 text-[11.5px] leading-relaxed text-[var(--muted)] max-w-[460px]">
                <Icon name="verification" size={15} className="text-[var(--accent)] mt-0.5 shrink-0" />
                <span>Human verification remains central. AI assists with evidence and analysis — it never declares an outcome.</span>
              </div>
            </div>
            <div className="lg:pl-4 pb-5 lg:pb-0">
              <LandingPreview data={{
                coverage: s.coverage, reportingPUs: s.reportingPUs, totalPUs: s.totalPUs,
                approved: s.approved, pending: s.pending, openIncidents: s.openIncidents,
                votes: s.votes, documents: s.documents, auditEvents: d.auditLogs.length,
                parties: parties.map((p) => ({ abbreviation: p.abbreviation, color: p.color, votes: p.votes, share: p.share })),
                states: states.map((x) => ({ id: x.id, name: x.name, reporting: x.reporting, totalPUs: x.totalPUs, coverage: x.coverage })),
                timeline,
              }} />
            </div>
          </div>

          <div className="mt-16 lg:mt-20">
            <div className="flex items-center justify-between mb-3"><span className="eyebrow eyebrow-accent">Live simulation snapshot</span><span className="text-[10px] text-[var(--muted)]">All figures are simulated demonstration data</span></div>
            <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[var(--line)] rounded-[10px] overflow-hidden">
              {[
                { label: "Polling units in directory", value: fmt(s.totalPUs), meta: `${d.lgas.length} LGAs · ${d.wards.length} wards` },
                { label: "Submissions received", value: fmt(s.reportingPUs), meta: `${s.coverage.toFixed(1)}% reporting coverage` },
                { label: "Approved for aggregation", value: fmt(s.approved), meta: `${fmt(s.pending)} awaiting human review` },
                { label: "Audit events recorded", value: fmt(d.auditLogs.length), meta: "Append-only hash chain" },
              ].map((item, i) => <div key={item.label} className={`p-5 sm:p-6 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b lg:border-b-0" : ""} ${i === 1 ? "lg:border-r" : ""} ${i === 2 ? "lg:border-r" : ""} border-[var(--line)]`}><div className="text-[27px] font-semibold tracking-[-0.045em] tnum">{item.value}</div><div className="text-[11.5px] font-medium text-[var(--ink-2)] mt-1.5">{item.label}</div><div className="text-[10px] text-[var(--muted)] mt-1.5">{item.meta}</div></div>)}
            </div>
          </div>
        </div>
      </section>

      <section id="platform" className="scroll-mt-24 py-20 sm:py-24">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-16 items-end mb-11">
            <div><div className="eyebrow eyebrow-accent mb-3">One integrated platform</div><h2 className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.045em] max-w-[560px]">From the field to the final collation record.</h2></div>
            <p className="text-[13.5px] leading-[1.8] text-[var(--ink-2)] max-w-[520px] lg:justify-self-end">Three connected operational layers keep collection, authority and arithmetic separate — so every figure can be traced back to its original submission and review history.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {CAPABILITIES.map((item) => (
              <article key={item.number} className="card p-6 sm:p-7 flex flex-col hover:border-[#b9cec4] transition-colors">
                <div className="flex items-center justify-between"><span className="w-10 h-10 rounded-[9px] bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center"><Icon name={item.icon} size={19} /></span><span className="mono text-[10px] text-[var(--muted)]">{item.number}</span></div>
                <h3 className="text-[18px] font-semibold tracking-[-0.025em] mt-6">{item.title}</h3>
                <p className="text-[12.5px] leading-[1.75] text-[var(--ink-2)] mt-3">{item.description}</p>
                <div className="hairline my-5" />
                <ul className="space-y-2.5">{item.points.map((point) => <li key={point} className="flex items-start gap-2 text-[11.5px] text-[var(--ink-2)]"><Icon name="check" size={13} className="text-[var(--accent)] mt-0.5 shrink-0" />{point}</li>)}</ul>
                <Link href={item.href} className="mt-auto pt-6 inline-flex items-center gap-2 text-[11.5px] font-semibold text-[var(--accent)]">{item.link}<Icon name="arrow" size={13} /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="workflow" className="scroll-mt-24 bg-white border-y border-[var(--line)] py-20 sm:py-24">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-12"><div><div className="eyebrow eyebrow-accent mb-3">A controlled operational workflow</div><h2 className="text-[clamp(1.9rem,3.5vw,2.7rem)] font-semibold tracking-[-0.04em]">Four steps. No silent transitions.</h2></div><p className="text-[12px] text-[var(--muted)] max-w-[360px] leading-relaxed">Each handoff has a defined status, an accountable actor and a retained record.</p></div>
          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
            <div className="hidden lg:block absolute top-[19px] left-[12.5%] right-[12.5%] h-px bg-[var(--line-strong)]" />
            {STEPS.map((step) => <div key={step.number} className="relative"><div className="relative z-10 w-10 h-10 rounded-full bg-white border border-[var(--accent)] text-[var(--accent)] flex items-center justify-center mono text-[10px] font-semibold">{step.number}</div><div className="eyebrow text-[9px] mt-6">{step.tag}</div><h3 className="text-[17px] font-semibold tracking-[-0.02em] mt-2">{step.title}</h3><p className="text-[12px] leading-[1.7] text-[var(--ink-2)] mt-2.5 max-w-[250px]">{step.text}</p></div>)}
          </div>
        </div>
      </section>

      <section id="modules" className="scroll-mt-24 py-20 sm:py-24">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="max-w-[650px] mb-11"><div className="eyebrow eyebrow-accent mb-3">Modular by design</div><h2 className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.045em]">Intelligence across the entire operation.</h2><p className="text-[13px] leading-[1.75] text-[var(--ink-2)] mt-4">Each module works independently and shares one secure data model, permission system and audit trail.</p></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.map((module) => <Link key={module.code} href={module.href} className="group card p-6 hover:border-[#b5ccc1] hover:shadow-[0_10px_30px_rgba(17,29,27,0.06)] transition-all"><div className="flex items-center justify-between"><Icon name={module.icon} size={20} className="text-[var(--accent)]" /><span className="mono text-[9.5px] text-[var(--muted)]">{module.code}</span></div><h3 className="text-[15px] font-semibold tracking-[-0.02em] mt-5">{module.title}</h3><p className="text-[12px] leading-[1.7] text-[var(--ink-2)] mt-2.5">{module.text}</p><div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--accent)] mt-5 opacity-0 group-hover:opacity-100 transition-opacity">Open module <Icon name="arrow" size={12} /></div></Link>)}
          </div>
        </div>
      </section>

      <section id="integrity" className="scroll-mt-24 bg-[var(--navy)] text-white py-20 sm:py-24 relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ backgroundImage: "radial-gradient(#a7c8ba 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative max-w-[1240px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-12 lg:gap-20 items-center">
          <div>
            <div className="eyebrow text-[#6fd0ab] mb-3">Integrity by architecture</div>
            <h2 className="text-[clamp(2.2rem,4.5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.05em]">AI assists.<br />People decide.</h2>
            <p className="text-[13.5px] leading-[1.8] text-[#a9bbb4] mt-6 max-w-[440px]">Observed submissions, AI-extracted figures, verified results and statistical estimates are stored as separate data states. Nothing is silently promoted between them.</p>
            <div className="space-y-3.5 mt-7">{["Controlled, read-only assistant queries", "Reason-coded human verification decisions", "Append-only SHA-256 chained audit events", "Projections always labelled and separated"].map((item) => <div key={item} className="flex items-center gap-2.5 text-[12px] text-[#c7d3ce]"><span className="w-4 h-4 rounded-full bg-[#6fd0ab]/15 text-[#6fd0ab] flex items-center justify-center"><Icon name="check" size={11} /></span>{item}</div>)}</div>
            <Link href="/audit" className="inline-flex items-center gap-2 mt-8 text-[12px] font-semibold text-[#6fd0ab]">Inspect the audit trail <Icon name="arrow" size={14} /></Link>
          </div>
          <div className="bg-white/[0.045] border border-white/10 rounded-[12px] overflow-hidden backdrop-blur-sm">
            <div className="px-5 sm:px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3"><div><div className="text-[11px] font-semibold">Submission provenance</div><div className="mono text-[9px] text-[#7f9a90] mt-1">BW-SUB-4144 · demonstration record</div></div><span className="text-[8px] uppercase tracking-[0.12em] px-2 py-1 rounded-full bg-[#6fd0ab]/10 text-[#6fd0ab] font-bold">Traceable</span></div>
            <div className="p-5 sm:p-6">
              <div className="space-y-2.5">{[
                ["Original agent entry", "Immutable", "text-[#6fd0ab]"], ["AI document extraction", "Advisory only", "text-[#d8b573]"], ["Human verification", "Required", "text-white"], ["Verified aggregation", "Approved records only", "text-[#6fd0ab]"],
              ].map(([label, value, color]) => <div key={label} className="flex items-center justify-between gap-4 border border-white/8 bg-white/[0.025] rounded-md px-4 py-3"><span className="text-[11px] text-[#a9bbb4]">{label}</span><span className={`text-[10.5px] font-semibold ${color}`}>{value}</span></div>)}</div>
              <div className="flex items-center gap-2 mt-6 mb-3"><span className="eyebrow text-[9px] text-[#7f9a90]">Latest audit chain</span><span className="h-px flex-1 bg-white/10" /></div>
              <div className="space-y-3">{auditChain.map((log, i) => <div key={log.id} className="flex items-start gap-3"><div className="flex flex-col items-center"><span className="w-2 h-2 rounded-full bg-[#6fd0ab] mt-1" />{i < auditChain.length - 1 && <span className="w-px h-7 bg-[#6fd0ab]/30" />}</div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><span className="text-[10px] font-semibold text-[#d7e2dd] truncate">{log.action.replaceAll("_", " ")}</span><span className="mono text-[8px] text-[#6f8980]">{log.hash.slice(0, 10)}…</span></div><div className="text-[9px] text-[#7f9a90] mt-1 truncate">{log.actor} · {log.entityId}</div></div></div>)}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-24">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-end mb-10"><div><div className="eyebrow eyebrow-accent mb-3">Built for operational scale</div><h2 className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.045em]">One architecture.<br />Any reporting universe.</h2></div><p className="text-[13px] leading-[1.8] text-[var(--ink-2)] max-w-[500px] lg:justify-self-end">From a single polling unit or ward pilot to state-wide and national monitoring, the same hierarchy, permissions and verification controls apply.</p></div>
          <div className="card overflow-x-auto scroll-thin"><div className="min-w-[680px] grid grid-cols-5">{["Polling unit", "Ward", "LGA", "State / FCT", "National"].map((level, i) => <div key={level} className={`relative px-5 py-7 text-center ${i < 4 ? "border-r border-[var(--line)]" : ""}`}><span className="mono text-[9px] text-[var(--muted)]">0{i + 1}</span><div className="text-[12.5px] font-semibold mt-2">{level}</div>{i < 4 && <span className="absolute -right-2 top-1/2 -translate-y-1/2 z-10 w-4 h-4 rounded-full bg-white border border-[var(--line-strong)] text-[var(--accent)] flex items-center justify-center"><Icon name="chevron" size={9} /></span>}</div>)}</div></div>
        </div>
      </section>

      <section className="pb-20 sm:pb-24">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-[14px] border border-[#cfe0d7] bg-[#eef6f2] px-6 py-12 sm:px-12 sm:py-14 lg:px-16">
            <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-40 pointer-events-none" style={{ backgroundImage: "radial-gradient(#8eb9a7 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
            <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-8 items-center"><div><div className="eyebrow eyebrow-accent mb-3">Live demonstration workspace</div><h2 className="text-[clamp(1.9rem,4vw,2.8rem)] font-semibold tracking-[-0.045em] leading-[1.1]">See the complete operational picture.</h2><p className="text-[13px] leading-[1.75] text-[var(--ink-2)] mt-4 max-w-[590px]">Explore the seeded simulation, submit an offline field entry, review a verification case or inspect the audit chain.</p></div><div className="flex flex-wrap lg:flex-col gap-3"><Link href="/dashboard" className="btn btn-primary !px-5 !py-3 !text-[12.5px]">Open situation room <Icon name="arrow" size={14} /></Link><Link href="/field" className="btn !px-5 !py-3 !text-[12.5px] !bg-white/70">Enter field console</Link></div></div>
          </div>
        </div>
      </section>

      <footer className="bg-[var(--navy)] text-[#a9bbb4]">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-12 sm:py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-10 pb-10 border-b border-white/10">
            <div><Link href="/"><Brand inverse /></Link><p className="text-[11.5px] leading-[1.8] mt-5 max-w-[310px]">Election results management, collation and situation room intelligence — designed around provenance, human authority and accountable operations.</p></div>
            {[
              { title: "Platform", links: [["Overview", "/dashboard"], ["Results collation", "/results"], ["Analytics", "/analytics"], ["AI assistant", "/assistant"]] },
              { title: "Operations", links: [["Field console", "/field"], ["Submissions", "/submissions"], ["Verification", "/verification"], ["Incidents", "/incidents"]] },
              { title: "Governance", links: [["Audit logs", "/audit"], ["Reports", "/reports"], ["Agents & roles", "/agents"], ["Settings", "/settings"]] },
            ].map((group) => <div key={group.title}><div className="text-[10px] uppercase tracking-[0.14em] font-semibold text-white mb-4">{group.title}</div><div className="space-y-2.5">{group.links.map(([label, href]) => <Link key={href} href={href} className="block text-[11.5px] hover:text-white transition-colors">{label}</Link>)}</div></div>)}
          </div>
          <div className="pt-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between text-[10px] leading-relaxed"><span>© {new Date().getFullYear()} BallotWatch · Independent demonstration platform</span><span>Not an official INEC system · All election figures shown are simulated</span></div>
        </div>
      </footer>
    </main>
  );
}
