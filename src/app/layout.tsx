import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "BallotWatch · Every result verified and accounted for",
  description: "Independent election results management, human verification, deterministic collation and situation room intelligence — offline-first and fully auditable.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const role = cookieStore.get("bw_role")?.value ?? "super_administrator";
  await ensureSeeded();
  const recent = await db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(5);
  return (
    <html lang="en">
      <body>
        <AppShell role={role} notifications={recent.map((n) => ({ id: n.id, title: n.title, body: n.body, createdAt: n.createdAt.toISOString() }))}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
