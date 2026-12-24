"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";

const LINKS = [
  { href: "#platform", label: "Platform" },
  { href: "#workflow", label: "Workflow" },
  { href: "#modules", label: "Modules" },
  { href: "#integrity", label: "Integrity" },
];

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 ${inverse ? "bg-[#6fd0ab]" : "bg-[var(--accent)]"}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={inverse ? "#111d1b" : "white"} strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="m8 12 3 3 5-6"/></svg>
      </span>
      <span>
        <span className={`block text-[16px] font-semibold tracking-[-0.035em] leading-none ${inverse ? "text-white" : "text-[var(--ink)]"}`}>BallotWatch</span>
        <span className={`block text-[8.5px] uppercase tracking-[0.17em] mt-1.5 ${inverse ? "text-[#8fa79e]" : "text-[var(--muted)]"}`}>Election intelligence</span>
      </span>
    </span>
  );
}

export function LandingNav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 bg-[#fbfcfa]/95 backdrop-blur-md border-b border-[var(--line)]">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-[74px] flex items-center justify-between gap-5">
        <Link href="/" aria-label="BallotWatch home" onClick={() => setOpen(false)}><Brand /></Link>
        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          {LINKS.map((link) => <a key={link.href} href={link.href} className="text-[12.5px] font-medium text-[var(--ink-2)] hover:text-[var(--accent)] transition-colors">{link.label}</a>)}
        </nav>
        <div className="flex items-center gap-2.5">
          <Link href="/field" className="hidden sm:inline-flex text-[12px] font-semibold text-[var(--ink-2)] px-3 py-2 hover:text-[var(--accent)]">Field console</Link>
          <Link href="/dashboard" className="btn btn-primary !px-4 !py-2.5">Open situation room <Icon name="arrow" size={14} /></Link>
          <button className="md:hidden p-2 text-[var(--ink-2)]" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}><Icon name={open ? "close" : "menu"} size={19} /></button>
        </div>
      </div>
      {open && (
        <nav className="md:hidden border-t border-[var(--line)] bg-white px-5 py-4 space-y-1" aria-label="Mobile navigation">
          {LINKS.map((link) => <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="block px-2 py-2.5 text-[13px] font-medium text-[var(--ink-2)]">{link.label}</a>)}
          <Link href="/field" onClick={() => setOpen(false)} className="block px-2 py-2.5 text-[13px] font-medium text-[var(--ink-2)]">Field console</Link>
        </nav>
      )}
    </header>
  );
}
