import { db } from "@/db";
import * as s from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";

export type Dataset = {
  roles: (typeof s.roles.$inferSelect)[];
  users: (typeof s.users.$inferSelect)[];
  elections: (typeof s.elections.$inferSelect)[];
  parties: (typeof s.parties.$inferSelect)[];
  candidates: (typeof s.candidates.$inferSelect)[];
  states: (typeof s.states.$inferSelect)[];
  lgas: (typeof s.lgas.$inferSelect)[];
  wards: (typeof s.wards.$inferSelect)[];
  pollingUnits: (typeof s.pollingUnits.$inferSelect)[];
  assignments: (typeof s.agentAssignments.$inferSelect)[];
  submissions: (typeof s.resultSubmissions.$inferSelect)[];
  entries: (typeof s.resultEntries.$inferSelect)[];
  documents: (typeof s.resultDocuments.$inferSelect)[];
  ocrs: (typeof s.ocrExtractions.$inferSelect)[];
  verifications: (typeof s.verificationRecords.$inferSelect)[];
  gps: (typeof s.gpsObservations.$inferSelect)[];
  incidents: (typeof s.incidentReports.$inferSelect)[];
  incidentUpdates: (typeof s.incidentUpdates.$inferSelect)[];
  notifications: (typeof s.notifications.$inferSelect)[];
  syncQueue: (typeof s.syncQueue.$inferSelect)[];
  auditLogs: (typeof s.auditLogs.$inferSelect)[];
  snapshots: (typeof s.aggregationSnapshots.$inferSelect)[];
  reports: (typeof s.generatedReports.$inferSelect)[];
  settings: (typeof s.settings.$inferSelect)[];
};

export async function getDataset(): Promise<Dataset> {
  await ensureSeeded();
  const [
    roles, users, elections, parties, candidates, states, lgas, wards, pollingUnits,
    assignments, submissions, entries, documents, ocrs, verifications, gps, incidents,
    incidentUpdates, notifications, syncQueue, auditLogs, snapshots, reports, settings,
  ] = await Promise.all([
    db.select().from(s.roles), db.select().from(s.users), db.select().from(s.elections),
    db.select().from(s.parties), db.select().from(s.candidates), db.select().from(s.states),
    db.select().from(s.lgas), db.select().from(s.wards), db.select().from(s.pollingUnits),
    db.select().from(s.agentAssignments), db.select().from(s.resultSubmissions),
    db.select().from(s.resultEntries), db.select().from(s.resultDocuments),
    db.select().from(s.ocrExtractions), db.select().from(s.verificationRecords),
    db.select().from(s.gpsObservations), db.select().from(s.incidentReports),
    db.select().from(s.incidentUpdates), db.select().from(s.notifications),
    db.select().from(s.syncQueue), db.select().from(s.auditLogs),
    db.select().from(s.aggregationSnapshots), db.select().from(s.generatedReports),
    db.select().from(s.settings),
  ]);
  return {
    roles, users, elections, parties, candidates, states, lgas, wards, pollingUnits,
    assignments, submissions, entries, documents, ocrs, verifications, gps, incidents,
    incidentUpdates, notifications, syncQueue, auditLogs, snapshots, reports, settings,
  };
}

export { STATUS_LABELS, STATUS_TONES, APPROVED, fmt, pct, fmtDate, timeAgo } from "@/lib/format";
