import Link from "next/link";
import { getDataset, fmt, fmtDate } from "@/lib/data";
import { PageHeader, Card, Stat, Badge, Note, Progress } from "@/components/ui";
import { Icon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  const d = await getDataset();
  const roleLabel = (id: string) => d.roles.find((r) => r.id === id)?.label ?? id;
  return (
    <>
      <PageHeader eyebrow="Module 1 · Registration & access management" title="Agents & roles" description="Role-based permissions, geographical scope, account approval, device registration and agent-to-polling-unit assignments." actions={<Link href="/api/export?type=agents" className="btn"><Icon name="download" size={14} /> Export agent register</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Registered users" value={fmt(d.users.length)} meta="Across all roles" />
        <Stat label="Active field agents" value={fmt(d.users.filter((u) => u.roleId === "field_agent" && u.status === "active").length)} meta="Assigned field data collection" tone="good" />
        <Stat label="Active assignments" value={fmt(d.assignments.length)} meta="Agent-to-polling-unit links" />
        <Stat label="Defined roles" value={fmt(d.roles.length)} meta="RBAC + geographic scope" />
      </div>
      <div className="mb-4"><Note tone="accent"><strong>Least privilege.</strong> A field agent can only submit information for authorised assignments. MFA, device registration, session expiry and account suspension are recorded as administrative events in the audit trail.</Note></div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <Card className="xl:col-span-2" title="User accounts" sub="Role, geographical scope, status, device and workload" bodyClass="p-0">
          <div className="overflow-x-auto scroll-thin"><table className="table"><thead><tr><th>Name</th><th>Role</th><th>Scope</th><th>Status</th><th>MFA</th><th>Device</th><th className="num">Assignments</th><th className="num">Submissions</th><th>Last login</th></tr></thead><tbody>
            {d.users.map((u) => <tr key={u.id}><td className="font-semibold text-[var(--ink)]">{u.name}<div className="text-[10.5px] text-[var(--muted)] font-normal">{u.email}</div></td><td className="text-[11.5px]">{roleLabel(u.roleId)}</td><td>{u.stateId ? d.states.find((x) => x.id === u.stateId)?.name : "National"}</td><td><Badge tone={u.status === "active" ? "good" : "bad"} dot>{u.status}</Badge></td><td>{u.mfaEnabled ? <Badge tone="good">Enabled</Badge> : <Badge tone="warn">Off</Badge>}</td><td className="mono text-[11px]">{u.deviceId ?? "—"}</td><td className="num">{d.assignments.filter((a) => a.userId === u.id).length}</td><td className="num">{d.submissions.filter((x) => x.agentId === u.id).length}</td><td className="text-[11px] whitespace-nowrap">{fmtDate(u.lastLogin)}</td></tr>)}
          </tbody></table></div>
        </Card>
        <Card title="Assignment coverage" sub="Active agents and their share of the polling unit universe">
          <div className="space-y-3">{d.users.filter((u) => u.roleId === "field_agent").map((u) => {
            const n = d.assignments.filter((a) => a.userId === u.id).length;
            return <div key={u.id}><div className="flex justify-between text-[11.5px] mb-1"><span className="text-[var(--ink-2)]">{u.name}</span><span className="font-semibold tnum">{n} units</span></div><Progress value={(n / d.pollingUnits.length) * 100} color={u.status === "suspended" ? "#c9d3ce" : "var(--accent)"} /></div>;
          })}</div>
        </Card>
      </div>
      <Card title="Role & permission matrix" sub="Permissions are scoped to the administrative level of each role" bodyClass="p-0">
        <div className="overflow-x-auto scroll-thin"><table className="table"><thead><tr><th>Role</th><th>Scope</th><th>Description</th><th>Permissions</th></tr></thead><tbody>
          {d.roles.map((r) => <tr key={r.id}><td className="font-semibold text-[var(--ink)] whitespace-nowrap">{r.label}</td><td className="capitalize">{r.scope.replaceAll("_", " ")}</td><td className="text-[11.5px]">{r.description}</td><td><div className="flex flex-wrap gap-1">{r.permissions.map((p) => <Badge key={p} tone={p === "*" ? "good" : "neutral"}>{p}</Badge>)}</div></td></tr>)}
        </tbody></table></div>
      </Card>
    </>
  );
}
