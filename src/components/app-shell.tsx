"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";

type NavItem = { href: string; label: string; icon: string };
const GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Situation room", items: [
    { href: "/dashboard", label: "Overview", icon: "overview" },
    { href: "/results", label: "Results collation", icon: "results" },
    { href: "/analytics", label: "Analytics & projections", icon: "analytics" },
    { href: "/assistant", label: "AI assistant", icon: "assistant" },
  ] },
  { label: "Operations", items: [
    { href: "/submissions", label: "Submissions", icon: "submissions" },
    { href: "/verification", label: "Verification queue", icon: "verification" },
    { href: "/polling-units", label: "Polling units", icon: "units" },
    { href: "/agents", label: "Agents & roles", icon: "agents" },
    { href: "/field", label: "Field console", icon: "field" },
  ] },
  { label: "Intelligence", items: [
    { href: "/geospatial", label: "Geospatial", icon: "geo" },
    { href: "/incidents", label: "Incidents", icon: "incidents" },
    { href: "/reports", label: "Reports", icon: "reports" },
    { href: "/notifications", label: "Notifications", icon: "bell" },
    { href: "/audit", label: "Audit logs", icon: "audit" },
    { href: "/settings", label: "Settings", icon: "settings" },
  ] },
];

const ROLE_OPTIONS = [
  ["super_administrator", "Super Administrator"],
  ["verification_officer", "Verification Officer"],
  ["data_analyst", "Data Analyst"],
  ["situation_room_manager", "Situation Room Manager"],
  ["field_agent", "Field Agent"],
  ["auditor", "Auditor"],
];

export function AppShell({ children, role, notifications }: { children: ReactNode; role: string; notifications: { id: string; title: string; body: string; createdAt: string }[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [clock, setClock] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Africa/Lagos" }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => { setMobileOpen(false); setShowNotifs(false); }, [pathname]);

  const current = GROUPS.flatMap((g) => g.items).find((i) => i.href === pathname)?.label ?? "Situation Room";
  const changeRole = async (value: string) => {
    setBusy(true);
    await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: value }) });
    setBusy(false);
    router.refresh();
  };

  return (
    <div className="min-h-screen">
      {mobileOpen && <div className="fixed inset-0 bg-black/35 z-30 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 bg-[var(--navy)] text-[#c7d3ce] flex flex-col transition-transform duration-200 ${collapsed ? "lg:w-[68px] w-[236px]" : "w-[236px]"} ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <Link href="/" className="h-[62px] flex items-center gap-2.5 px-[18px] border-b border-white/8 shrink-0" aria-label="BallotWatch platform home">
          <div className="w-7 h-7 rounded-[7px] bg-[var(--accent)] flex items-center justify-center shrink-0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinejoin="round"><path d="M4 5h16v14H4z"/><path d="m8 12 3 3 5-6"/></svg>
          </div>
          <div className={collapsed ? "lg:hidden" : ""}>
            <div className="text-[14px] font-semibold tracking-[-0.03em] text-white leading-tight">BallotWatch</div>
            <div className="text-[9px] uppercase tracking-[0.16em] text-[#7f9a90] mt-0.5">Situation Room</div>
          </div>
        </Link>

        <nav className="flex-1 overflow-y-auto py-4 px-2.5 scroll-thin">
          {GROUPS.map((g) => (
            <div key={g.label} className="mb-5">
              <div className={`eyebrow text-[9.5px] text-[#648077] px-2.5 mb-2 ${collapsed ? "lg:hidden" : ""}`}>{g.label}</div>
              <div className="space-y-0.5">
                {g.items.map((item) => {
                  const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
                  return (
                    <Link key={item.href} href={item.href} title={item.label} className={`flex items-center gap-2.5 rounded-[6px] px-2.5 py-[8px] text-[12.5px] transition-colors ${active ? "bg-white/10 text-white font-semibold" : "text-[#a9bbb4] hover:bg-white/6 hover:text-white"}`}>
                      <span className={`shrink-0 ${active ? "text-[#6fd0ab]" : ""}`}><Icon name={item.icon} size={15} /></span>
                      <span className={collapsed ? "lg:hidden" : ""}>{item.label}</span>
                      {active && <span className={`ml-auto w-1 h-1 rounded-full bg-[#6fd0ab] ${collapsed ? "lg:hidden" : ""}`} />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className={`px-4 py-3.5 border-t border-white/8 ${collapsed ? "lg:hidden" : ""}`}>
          <div className="flex items-center gap-2 text-[10px] text-[#7f9a90]"><span className="live-dot" /> Simulation environment</div>
          <div className="text-[10px] text-[#5e756d] mt-1.5 leading-relaxed">Independent observation platform. Not an official INEC system.</div>
        </div>
      </aside>

      <div className={`min-h-screen flex flex-col transition-[margin] duration-200 ${collapsed ? "lg:ml-[68px]" : "lg:ml-[236px]"}`}>
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[var(--line)] h-[62px] flex items-center justify-between px-4 sm:px-6 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button className="p-1.5 -ml-1 text-[var(--ink-2)] lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Icon name="menu" size={18} /></button>
            <button className="p-1.5 -ml-1 text-[var(--muted)] hidden lg:block hover:text-[var(--ink)]" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle navigation"><Icon name="menu" size={17} /></button>
            <div className="hidden sm:flex items-center gap-2 text-[12px] text-[var(--muted)] whitespace-nowrap">
              <span>ERMC-SRIS</span><Icon name="chevron" size={11} /><span className="text-[var(--ink)] font-semibold">{current}</span>
            </div>
            <span className="sm:hidden text-[13px] font-semibold truncate">{current}</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden xl:flex items-center gap-2 text-[11px] text-[var(--ink-2)] border border-[var(--line)] rounded-md px-2.5 py-1.5">
              <span className="live-dot" /><span className="font-medium">Live session</span><span className="mono text-[var(--muted)]">{clock} WAT</span>
            </div>
            <div className="hidden md:flex items-center gap-2 border border-[var(--line)] rounded-md px-2.5 py-[5px]">
              <span className="eyebrow text-[9px]">Acting as</span>
              <select className="text-[11.5px] font-semibold bg-transparent outline-none cursor-pointer max-w-[190px]" value={role} onChange={(e) => changeRole(e.target.value)} disabled={busy}>
                {ROLE_OPTIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <div className="relative">
              <button className="p-2 rounded-md border border-[var(--line)] text-[var(--ink-2)] hover:bg-[var(--canvas)] relative" onClick={() => setShowNotifs(!showNotifs)} aria-label="Notifications">
                <Icon name="bell" size={16} />
                <span className="absolute -top-1 -right-1 w-[15px] h-[15px] rounded-full bg-[var(--accent)] text-white text-[9px] font-bold flex items-center justify-center">3</span>
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-[310px] max-h-[370px] overflow-y-auto card shadow-lg z-50 scroll-thin">
                  <div className="card-head"><div className="card-title">Notification centre</div><Link href="/notifications" className="text-[11px] font-semibold text-[var(--accent)]">View all</Link></div>
                  {notifications.slice(0, 5).map((n) => (
                    <div key={n.id} className="px-4 py-3 border-b border-[var(--line)] last:border-0">
                      <div className="text-[12px] font-semibold">{n.title}</div>
                      <div className="text-[11px] text-[var(--ink-2)] mt-1 leading-relaxed">{n.body}</div>
                      <div className="text-[10px] text-[var(--muted)] mt-1.5">{new Date(n.createdAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" })} WAT</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="w-8 h-8 rounded-full bg-[#dcece5] text-[var(--accent)] flex items-center justify-center text-[11px] font-bold border border-[#c7e0d5]">AY</div>
          </div>
        </header>
        <main className="flex-1 px-4 sm:px-6 py-6 max-w-[1600px] w-full mx-auto">{children}</main>
        <footer className="px-6 py-4 border-t border-[var(--line)] text-[10.5px] text-[var(--muted)] flex flex-wrap gap-x-4 gap-y-1 justify-between">
          <span>BallotWatch · Election Results Management, Collation &amp; Situation Room Intelligence</span>
          <span>Demonstration dataset · Simulated figures · Data provenance retained for audit</span>
        </footer>
      </div>
    </div>
  );
}
