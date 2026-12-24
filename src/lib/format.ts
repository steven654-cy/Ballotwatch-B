export const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  received: "Received",
  processing: "Processing",
  awaiting_verification: "Awaiting verification",
  verified: "Verified",
  disputed: "Disputed",
  rejected: "Rejected",
  approved: "Approved for aggregation",
};

export const STATUS_TONES: Record<string, string> = {
  approved: "good",
  verified: "good",
  submitted: "info",
  received: "info",
  processing: "warn",
  awaiting_verification: "warn",
  disputed: "bad",
  rejected: "bad",
};

export const APPROVED = "approved";

export function fmt(n: number) {
  return new Intl.NumberFormat("en-NG").format(n);
}

export function pct(a: number, b: number) {
  return b > 0 ? (a / b) * 100 : 0;
}

export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });
}

export function timeAgo(d: Date | string | null | undefined) {
  if (!d) return "—";
  const diff = Date.now() - new Date(d).getTime();
  const mins = Math.max(1, Math.round(diff / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}
