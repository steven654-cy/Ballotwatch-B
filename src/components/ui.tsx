import type { ReactNode } from "react";
import { STATUS_LABELS, STATUS_TONES } from "@/lib/format";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        {eyebrow && <div className="eyebrow eyebrow-accent mb-2">{eyebrow}</div>}
        <h1 className="text-[25px] font-semibold tracking-[-0.035em] leading-tight text-[var(--ink)]">{title}</h1>
        {description && <p className="text-[12.5px] text-[var(--ink-2)] mt-1.5 max-w-3xl leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, sub, actions, children, className = "", bodyClass = "" }: { title?: string; sub?: string; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="card-head">
          <div>
            <div className="card-title">{title}</div>
            {sub && <div className="card-sub">{sub}</div>}
          </div>
          {actions}
        </div>
      )}
      <div className={bodyClass || "card-pad"}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, meta, tone = "default", detail }: { label: string; value: string | number; meta?: string; tone?: "default" | "good" | "warn" | "bad"; detail?: ReactNode }) {
  const toneColor = tone === "good" ? "var(--accent)" : tone === "warn" ? "var(--amber)" : tone === "bad" ? "var(--red)" : "var(--line-strong)";
  return (
    <div className="card card-pad relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: toneColor }} />
      <div className="eyebrow">{label}</div>
      <div className="kpi-value mt-2.5">{value}</div>
      {detail}
      {meta && <div className="kpi-meta">{meta}</div>}
    </div>
  );
}

export function Badge({ tone = "neutral", children, dot = false }: { tone?: string; children: ReactNode; dot?: boolean }) {
  return <span className={`badge badge-${tone}`}>{dot && <span className="dot" />}{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "neutral"} dot>{STATUS_LABELS[status] ?? status}</Badge>;
}

export function Progress({ value, color = "var(--accent)", height = 6 }: { value: number; color?: string; height?: number }) {
  return (
    <div className="bar-track" style={{ height }}>
      <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
    </div>
  );
}

export function Note({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" | "warn" }) {
  return <div className={`note ${tone === "accent" ? "note-accent" : tone === "warn" ? "note-warn" : ""}`}>{children}</div>;
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="eyebrow">{children}</div>
      {right}
    </div>
  );
}

export function LineChart({ data, height = 170, series }: { data: Record<string, number | string>[]; height?: number; series: { key: string; label: string; color: string }[] }) {
  const rows = data;
  const width = 640;
  const padL = 30, padR = 8, padT = 12, padB = 24;
  const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => Number(r[s.key] ?? 0))));
  const x = (i: number) => padL + (i / Math.max(1, rows.length - 1)) * (width - padL - padR);
  const y = (v: number) => padT + (1 - v / max) * (height - padT - padB);
  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={padL} x2={width - padR} y1={y(max * f)} y2={y(max * f)} className="chart-grid" />
            <text x={padL - 6} y={y(max * f) + 3} textAnchor="end" className="chart-axis">{Math.round(max * f)}</text>
          </g>
        ))}
        {series.map((s) => (
          <g key={s.key}>
            <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" points={rows.map((r, i) => `${x(i)},${y(Number(r[s.key] ?? 0))}`).join(" ")} />
            {rows.map((r, i) => <circle key={i} cx={x(i)} cy={y(Number(r[s.key] ?? 0))} r="2.4" fill={s.color} />)}
          </g>
        ))}
        {rows.map((r, i) => (i % Math.ceil(rows.length / 6) === 0 || i === rows.length - 1) && <text key={i} x={x(i)} y={height - 5} textAnchor="middle" className="chart-axis">{String(r.label)}</text>)}
      </svg>
      <div className="flex items-center gap-4 mt-2 flex-wrap">
        {series.map((s) => <div key={s.key} className="flex items-center gap-1.5 text-[11px] text-[var(--ink-2)]"><span className="w-2.5 h-[2px] rounded" style={{ background: s.color }} />{s.label}</div>)}
      </div>
    </div>
  );
}

export function PartyBars({ rows }: { rows: { abbreviation: string; name: string; color: string; votes: number; share: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.votes));
  return (
    <div className="space-y-3.5">
      {rows.map((r) => (
        <div key={r.abbreviation}>
          <div className="flex items-center justify-between text-[12px] mb-1.5">
            <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-[2px]" style={{ background: r.color }} /><span className="font-semibold text-[var(--ink)]">{r.abbreviation}</span><span className="text-[var(--muted)] hidden sm:inline">{r.name}</span></div>
            <div className="tnum"><span className="font-semibold text-[var(--ink)]">{r.votes.toLocaleString()}</span><span className="text-[var(--muted)] ml-2">{r.share.toFixed(1)}%</span></div>
          </div>
          <div className="bar-track" style={{ height: 7 }}><div className="bar-fill" style={{ width: `${(r.votes / max) * 100}%`, background: r.color }} /></div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="py-12 text-center text-[12.5px] text-[var(--muted)]">{children}</div>;
}

export function Grid2({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`grid grid-cols-1 lg:grid-cols-2 gap-4 ${className}`}>{children}</div>;
}
