import { PageHeader, Note, Stat } from "@/components/ui";
import { AssistantClient } from "@/components/assistant-client";
import { getDataset } from "@/lib/data";
import { summary } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const d = await getDataset();
  const s = summary(d);
  return (
    <>
      <PageHeader eyebrow="Module 12 · AI intelligence engine" title="AI assistant" description="Conversational intelligence over controlled database queries — designed to assist analysts, never to declare or alter election outcomes." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
        <Stat label="Query domain" value="10 intents" meta="Read-only, predefined" />
        <Stat label="Records in context" value={s.reportingPUs} meta="Submissions + documents" />
        <Stat label="Verified dataset" value={s.approved} meta="Approved for aggregation" tone="good" />
        <Stat label="Write permissions" value="None" meta="Results cannot be modified" tone="warn" />
      </div>
      <div className="mb-4"><Note tone="warn">AI is an assistant, not the final authority. Human verification remains central; aggregation is performed by deterministic mathematics, and the assistant cannot access sensitive individual location records.</Note></div>
      <AssistantClient />
    </>
  );
}
