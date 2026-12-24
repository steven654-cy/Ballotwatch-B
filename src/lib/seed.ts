import { createHash, randomUUID } from "node:crypto";
import { db } from "@/db";
import { sql } from "drizzle-orm";
import * as s from "@/db/schema";

let seedPromise: Promise<void> | null = null;

// Small deterministic PRNG so the demonstration dataset is stable and reproducible.
function rng(seedStart: number) {
  let n = seedStart;
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296;
    return n / 4294967296;
  };
}
const rand = rng(20260314);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);
const uid = () => randomUUID();

const ROLES = [
  ["super_administrator", "Super Administrator", "Overall platform management", "national", ["*"]],
  ["national_administrator", "National Administrator", "National-level configuration", "national", ["configure", "verify", "report", "audit"]],
  ["state_administrator", "State Administrator", "State-level administration", "state", ["configure", "verify", "report"]],
  ["lga_coordinator", "LGA Coordinator", "LGA-level administration", "lga", ["assign", "verify", "report"]],
  ["ward_coordinator", "Ward Coordinator", "Ward-level administration", "ward", ["assign", "report"]],
  ["field_agent", "Field Agent", "Assigned field data collection", "polling_unit", ["submit", "sync", "incident"]],
  ["verification_officer", "Verification Officer", "Results and document verification", "national", ["verify", "report"]],
  ["data_analyst", "Data Analyst", "Statistical analysis", "national", ["analyse", "report"]],
  ["situation_room_manager", "Situation Room Manager", "Situation room operations", "national", ["analyse", "report", "configure"]],
  ["auditor", "Auditor", "Read-only audit access", "national", ["audit"]],
] as const;

const STATE_DEFS = [
  { id: "LA", name: "Lagos", code: "LA", region: "South West", lat: 6.5244, lon: 3.3792, lgas: ["Ikeja", "Alimosho", "Lagos Island"] },
  { id: "KN", name: "Kano", code: "KN", region: "North West", lat: 12.0022, lon: 8.592, lgas: ["Kano Municipal", "Nassarawa", "Tarauni"] },
  { id: "RI", name: "Rivers", code: "RI", region: "South South", lat: 4.8242, lon: 7.0498, lgas: ["Port Harcourt", "Obio/Akpor", "Eleme"] },
  { id: "FC", name: "FCT Abuja", code: "FC", region: "North Central", lat: 9.0765, lon: 7.3986, lgas: ["Abuja Municipal", "Bwari", "Gwagwalada"] },
];

const PARTY_DEFS = [
  { id: "APC", name: "All Progressives Congress", abbreviation: "APC", color: "#2F6FA8" },
  { id: "PDP", name: "Peoples Democratic Party", abbreviation: "PDP", color: "#C4544A" },
  { id: "LP", name: "Labour Party", abbreviation: "LP", color: "#2E8C66" },
  { id: "NNPP", name: "New Nigeria Peoples Party", abbreviation: "NNPP", color: "#B58632" },
];

const CANDIDATES = [
  { id: "C-APC", electionId: "sim-2026", partyId: "APC", name: "A. Bello (simulated)", position: "Presidential" },
  { id: "C-PDP", electionId: "sim-2026", partyId: "PDP", name: "M. Okonkwo (simulated)", position: "Presidential" },
  { id: "C-LP", electionId: "sim-2026", partyId: "LP", name: "T. Adebayo (simulated)", position: "Presidential" },
  { id: "C-NNPP", electionId: "sim-2026", partyId: "NNPP", name: "S. Danjuma (simulated)", position: "Presidential" },
];

const SHARES: Record<string, number[]> = {
  LA: [0.27, 0.16, 0.47, 0.1],
  KN: [0.52, 0.16, 0.09, 0.23],
  RI: [0.24, 0.51, 0.19, 0.06],
  FC: [0.33, 0.28, 0.31, 0.08],
};

const CATEGORIES = [
  "Material irregularity",
  "Polling disruption",
  "Intimidation",
  "Violence",
  "Result sheet irregularity",
  "Accreditation irregularity",
  "Communication failure",
  "Other observation",
];

async function writeSeed() {
  const exists = await db.execute(sql`select count(*)::int as n from elections`);
  if (Number((exists.rows[0] as { n: number })?.n ?? 0) > 0) return;

  await db.transaction(async (tx) => {
    await tx.insert(s.roles).values(
      ROLES.map(([id, label, description, scope, permissions]) => ({ id, label, description, scope, permissions: [...permissions] })),
    );

    const adminId = uid();
    const officerIds = [uid(), uid()];
    const agentIds = Array.from({ length: 8 }, () => uid());
    const users: (typeof s.users.$inferInsert)[] = [
      { id: adminId, name: "Amina Yusuf", email: "admin@ballotwatch.ng", phone: "+234 803 100 0001", roleId: "super_administrator", status: "active", mfaEnabled: true, deviceId: "WEB-ADMIN-01", lastLogin: hoursAgo(0.4) },
      { id: officerIds[0], name: "Chidi Okafor", email: "c.okafor@ballotwatch.ng", phone: "+234 803 100 0002", roleId: "verification_officer", status: "active", mfaEnabled: true, deviceId: "WEB-VER-01", lastLogin: hoursAgo(1.2) },
      { id: officerIds[1], name: "Fatima Bello", email: "f.bello@ballotwatch.ng", phone: "+234 803 100 0003", roleId: "verification_officer", status: "active", mfaEnabled: true, deviceId: "WEB-VER-02", lastLogin: hoursAgo(2.1) },
      { id: uid(), name: "Emeka Nwosu", email: "analyst@ballotwatch.ng", roleId: "data_analyst", status: "active", mfaEnabled: true, lastLogin: hoursAgo(0.8) },
      { id: uid(), name: "Halima Sani", email: "situation@ballotwatch.ng", roleId: "situation_room_manager", status: "active", mfaEnabled: true, lastLogin: hoursAgo(0.2) },
      { id: uid(), name: "Ibrahim Audu", email: "audit@ballotwatch.ng", roleId: "auditor", status: "active", mfaEnabled: true, lastLogin: hoursAgo(6) },
      { id: uid(), name: "Grace Etim", email: "coord.rivers@ballotwatch.ng", roleId: "state_administrator", stateId: "RI", status: "active", mfaEnabled: true, lastLogin: hoursAgo(4) },
    ];
    const agentNames = ["Tunde Balogun", "Ngozi Eze", "Yusuf Abdullahi", "Aisha Suleiman", "Tamuno Briggs", "Blessing Amadi", "Kabiru Musa", "Zainab Abubakar"];
    agentIds.forEach((id, i) => {
      const st = STATE_DEFS[Math.floor(i / 2)];
      users.push({
        id,
        name: agentNames[i],
        email: `agent${i + 1}@ballotwatch.ng`,
        phone: `+234 806 20${String(10000 + i * 137).slice(0, 5)}`,
        roleId: "field_agent",
        stateId: st.id,
        lgaId: `${st.id}-L${(i % 3) + 1}`,
        status: i === 7 ? "suspended" : "active",
        mfaEnabled: true,
        deviceId: `MOB-AG-${String(i + 1).padStart(2, "0")}`,
        lastLogin: hoursAgo(0.5 + i * 0.7),
      });
    });
    await tx.insert(s.users).values(users);

    await tx.insert(s.elections).values([
      { id: "sim-2026", title: "2026 National Collation Simulation", type: "Presidential (simulation)", electionDate: "2026-03-14", status: "active", isActive: true, description: "Training and system-validation exercise. All figures are simulated and are not election results." },
      { id: "pres-2027", title: "2027 Presidential Election", type: "Presidential", electionDate: "2027-02-20", status: "configuration", isActive: false, description: "Configuration workspace, not yet opened for submissions." },
      { id: "gov-2026", title: "2026 Governorship Election", type: "Governorship", electionDate: "2026-09-19", status: "configuration", isActive: false },
    ]);
    await tx.insert(s.parties).values(PARTY_DEFS);
    await tx.insert(s.candidates).values(CANDIDATES);

    const stateRows: (typeof s.states.$inferInsert)[] = STATE_DEFS.map((st) => ({ id: st.id, name: st.name, code: st.code, region: st.region, latitude: st.lat, longitude: st.lon }));
    const lgaRows: (typeof s.lgas.$inferInsert)[] = [];
    const wardRows: (typeof s.wards.$inferInsert)[] = [];
    const puRows: (typeof s.pollingUnits.$inferInsert)[] = [];
    STATE_DEFS.forEach((st, si) => {
      st.lgas.forEach((lga, li) => {
        const lid = `${st.id}-L${li + 1}`;
        lgaRows.push({ id: lid, stateId: st.id, name: lga, code: `${st.code}/L${li + 1}` });
        for (let w = 1; w <= 2; w++) {
          const wid = `${lid}-W${w}`;
          wardRows.push({ id: wid, lgaId: lid, name: `Ward ${w} · ${lga}`, code: `${lid}/W${w}` });
          for (let p = 1; p <= 3; p++) {
            const n = si * 18 + li * 6 + (w - 1) * 3 + p;
            const id = `PU-${String(n).padStart(3, "0")}`;
            puRows.push({
              id,
              code: `NG/${st.code}/${String(n).padStart(4, "0")}`,
              name: `${lga} PU ${String(n).padStart(3, "0")}`,
              stateId: st.id,
              lgaId: lid,
              wardId: wid,
              address: `Near ${pick(["Community Hall", "Primary School", "Market Square", "Civic Centre", "Health Post"])}, ${lga}`,
              registeredVoters: 540 + Math.floor(rand() * 900),
              latitude: st.lat + (li - 1) * 0.045 + (w - 1) * 0.012 + (p - 2) * 0.006 + (rand() - 0.5) * 0.004,
              longitude: st.lon + (li - 1) * 0.05 + (w - 1) * 0.014 + (p - 2) * 0.006 + (rand() - 0.5) * 0.004,
              status: "active",
            });
          }
        }
      });
    });
    await tx.insert(s.states).values(stateRows);
    await tx.insert(s.lgas).values(lgaRows);
    await tx.insert(s.wards).values(wardRows);
    await tx.insert(s.pollingUnits).values(puRows);

    const assignments: (typeof s.agentAssignments.$inferInsert)[] = [];
    puRows.forEach((pu) => {
      const si = STATE_DEFS.findIndex((st) => st.id === pu.stateId);
      const agentIdx = si * 2 + (parseInt(pu.id.slice(3), 10) % 2);
      assignments.push({ userId: agentIds[agentIdx], pollingUnitId: pu.id, electionId: "sim-2026", status: "active" });
    });
    await tx.insert(s.agentAssignments).values(assignments);

    const submissions: (typeof s.resultSubmissions.$inferInsert)[] = [];
    const entries: (typeof s.resultEntries.$inferInsert)[] = [];
    const documents: (typeof s.resultDocuments.$inferInsert)[] = [];
    const ocrs: (typeof s.ocrExtractions.$inferInsert)[] = [];
    const gps: (typeof s.gpsObservations.$inferInsert)[] = [];
    const verifications: (typeof s.verificationRecords.$inferInsert)[] = [];
    const syncRows: (typeof s.syncQueue.$inferInsert)[] = [];

    const statusFor = (i: number): string => {
      const m = i % 10;
      if (m <= 4) return "approved";
      if (m === 5) return "verified";
      if (m === 6 || m === 7) return "awaiting_verification";
      if (m === 8) return "processing";
      return i % 20 === 9 ? "disputed" : "rejected";
    };

    puRows.slice(0, 58).forEach((pu, i) => {
      const id = uid();
      const status = statusFor(i);
      const shares = SHARES[pu.stateId];
      const weights = shares.map((v) => Math.max(0.02, v + (rand() - 0.5) * 0.12));
      const sumW = weights.reduce((a, b) => a + b, 0);
      const turnout = Math.round((pu.registeredVoters ?? 0) * (0.42 + rand() * 0.24));
      const votes = weights.map((w) => Math.round((w / sumW) * turnout));
      votes[3] += turnout - votes.reduce((a, b) => a + b, 0);
      const rejected = 3 + Math.floor(rand() * 18);
      const badMath = status === "awaiting_verification" && i % 3 === 0;
      const submitted = hoursAgo(46 - i * 0.68);
      submissions.push({
        id,
        reference: `BW-SUB-${String(4100 + i)}`,
        electionId: "sim-2026",
        pollingUnitId: pu.id,
        agentId: agentIds[Math.floor(i / 18) * 2 + (i % 2)],
        status,
        accreditation: turnout + rejected + Math.floor(rand() * 20),
        totalValidVotes: badMath ? turnout + 7 : turnout,
        rejectedVotes: rejected,
        totalVotesCast: turnout + rejected,
        observations: pick([
          "Polling commenced on schedule; materials complete.",
          "Accreditation proceeded without interruption.",
          "Result sheet signed and photographed at the polling unit.",
          "Light rain during afternoon voting; no disruption recorded.",
          "Party agents present at close of poll.",
          "Observer note: queue cleared before closing time.",
        ]),
        source: i % 13 === 0 ? "web" : i % 17 === 0 ? "ussd" : "mobile",
        syncStatus: i % 9 === 0 ? "offline_synced" : "synced",
        clientId: `client-${4100 + i}`,
        documentAttached: i % 7 !== 3,
        submittedAt: submitted,
        receivedAt: new Date(submitted.getTime() + (i % 9 === 0 ? 42 : 3) * 60_000),
        updatedAt: new Date(submitted.getTime() + 60 * 60_000),
      });
      const extracted: Record<string, number> = {};
      votes.forEach((v, pi) => {
        const party = PARTY_DEFS[pi];
        const delta = i % 5 === 0 && pi === 1 ? 6 : i % 11 === 0 && pi === 3 ? -4 : 0;
        const ev = v + delta;
        extracted[party.abbreviation] = ev;
        entries.push({ submissionId: id, partyId: party.id, votes: v, extractedVotes: ev, confidence: 0.78 + rand() * 0.21 });
      });
      if (i % 7 !== 3) {
        const docId = uid();
        documents.push({
          id: docId,
          submissionId: id,
          fileName: `EC8A_${pu.code.replaceAll("/", "-")}.jpg`,
          mimeType: "image/jpeg",
          fileSize: 820_000 + Math.floor(rand() * 1_800_000),
          quality: i % 8 === 0 ? "poor" : i % 5 === 0 ? "fair" : "good",
          templateId: "EC8A",
          storagePath: `sim-2026/documents/${pu.code.replaceAll("/", "-")}.jpg`,
          uploadedAt: submitted,
        });
        ocrs.push({
          documentId: docId,
          submissionId: id,
          engine: i % 3 === 0 ? "OCR + template matching" : "Hybrid OCR + Vision",
          confidence: 0.71 + rand() * 0.28,
          extractedData: extracted,
          status: i % 8 === 0 ? "low_confidence" : "completed",
          processedAt: new Date(submitted.getTime() + 4 * 60_000),
        });
      }
      if (i % 5 !== 2) {
        const locStatus = i % 17 === 0 ? "outside_boundary" : i % 13 === 0 ? "manual_review" : i % 11 === 0 ? "low_accuracy" : "within_boundary";
        const offset = locStatus === "outside_boundary" ? 0.021 : 0.0006;
        const lat = pu.latitude + (rand() - 0.5) * offset;
        const lon = pu.longitude + (rand() - 0.5) * offset;
        gps.push({
          submissionId: id,
          latitude: lat,
          longitude: lon,
          accuracyM: locStatus === "low_accuracy" ? 85 + rand() * 60 : 4 + rand() * 18,
          distanceM: locStatus === "outside_boundary" ? 1200 + rand() * 1800 : 8 + rand() * 90,
          permissionStatus: "granted",
          verificationStatus: locStatus,
          deviceId: `MOB-AG-${String((i % 8) + 1).padStart(2, "0")}`,
          observedAt: submitted,
        });
      }
      if (["approved", "verified", "disputed", "rejected"].includes(status)) {
        const officer = i % 2 === 0 ? "Chidi Okafor" : "Fatima Bello";
        verifications.push({
          submissionId: id,
          officerId: officerIds[i % 2],
          officerName: officer,
          decision: status === "approved" ? "approved_for_aggregation" : status === "verified" ? "verified" : status,
          reason: status === "disputed" ? "Party totals do not reconcile with the result sheet image; held for review." : status === "rejected" ? "Result sheet image unreadable; agent requested to resubmit." : "Figures reconcile with EC8A document and GPS record.",
          previousStatus: "awaiting_verification",
          createdAt: new Date(submitted.getTime() + 80 * 60_000),
        });
      }
      if (i % 9 === 0 && i < 40) {
        syncRows.push({
          clientId: `client-${4100 + i}`,
          payload: { submissionRef: `BW-SUB-${String(4100 + i)}`, capturedOffline: true, document: i % 7 !== 3 },
          status: "synced",
          attempts: i % 18 === 0 ? 3 : 1,
          createdAt: submitted,
          syncedAt: new Date(submitted.getTime() + 42 * 60_000),
        });
      }
    });
    await tx.insert(s.resultSubmissions).values(submissions);
    await tx.insert(s.resultEntries).values(entries);
    await tx.insert(s.resultDocuments).values(documents);
    await tx.insert(s.ocrExtractions).values(ocrs);
    await tx.insert(s.gpsObservations).values(gps);
    await tx.insert(s.verificationRecords).values(verifications);
    await tx.insert(s.syncQueue).values(syncRows);

    const incidents: (typeof s.incidentReports.$inferInsert)[] = [];
    const updates: (typeof s.incidentUpdates.$inferInsert)[] = [];
    for (let i = 0; i < 18; i++) {
      const id = uid();
      const status = i % 6 === 0 || i % 6 === 1 ? "reported" : i % 6 === 2 ? "acknowledged" : i % 6 === 3 ? "under_review" : "resolved";
      const pu = puRows[(i * 7) % puRows.length];
      const occurred = hoursAgo(44 - i * 1.9);
      incidents.push({
        id,
        reference: `BW-INC-${String(2200 + i)}`,
        pollingUnitId: pu.id,
        agentId: agentIds[i % 8],
        category: CATEGORIES[i % CATEGORIES.length],
        severity: i % 7 === 0 ? "critical" : i % 3 === 0 ? "high" : i % 2 === 0 ? "medium" : "low",
        description: pick([
          "Late arrival of election materials reported; polling opened after a short delay.",
          "Temporary network outage prevented immediate transmission of observation.",
          "Discrepancy observed between handwritten totals and party figures on the sheet.",
          "Crowd control concern reported; polling continued under supervision.",
          "Accreditation device battery issue reported and resolved with a replacement unit.",
          "Party agent requested a copy of the completed result sheet.",
          "Observer noted an incomplete entry in the accreditation column.",
        ]),
        status,
        locationShared: i % 4 !== 0,
        assignedOfficer: status === "reported" ? null : pick(["Grace Etim", "Chidi Okafor", "Halima Sani"]),
        occurredAt: occurred,
        createdAt: new Date(occurred.getTime() + 10 * 60_000),
        resolvedAt: status === "resolved" ? new Date(occurred.getTime() + 3 * 3600_000) : null,
      });
      if (status !== "reported") updates.push({ incidentId: id, actor: "Incident Desk", status: "acknowledged", note: "Report received and assigned to a response officer.", createdAt: new Date(occurred.getTime() + 40 * 60_000) });
      if (["under_review", "resolved"].includes(status)) updates.push({ incidentId: id, actor: "Grace Etim", status: "under_review", note: "Field coordinator contacted; supporting details requested.", createdAt: new Date(occurred.getTime() + 90 * 60_000) });
      if (status === "resolved") updates.push({ incidentId: id, actor: "Halima Sani", status: "resolved", note: "Assessment complete; no further action required at this time.", createdAt: new Date(occurred.getTime() + 3 * 3600_000) });
    }
    await tx.insert(s.incidentReports).values(incidents);
    await tx.insert(s.incidentUpdates).values(updates);

    await tx.insert(s.notifications).values([
      { channel: "in_app", title: "New submissions awaiting verification", body: "12 result submissions are ready for officer review.", category: "verification", recipient: "verification_officer", createdAt: hoursAgo(0.3) },
      { channel: "in_app", title: "Critical incident acknowledged", body: "BW-INC-2200 assigned to the incident desk.", category: "incident", recipient: "situation_room_manager", createdAt: hoursAgo(0.8) },
      { channel: "sms", title: "Submission received", body: "BW-SUB-4132 received successfully. Reference retained for sync confirmation.", category: "submission", recipient: "field_agent", createdAt: hoursAgo(1.1) },
      { channel: "in_app", title: "Aggregation snapshot generated", body: "National approved-results snapshot updated with 30 submissions.", category: "collation", recipient: "all", createdAt: hoursAgo(1.6) },
      { channel: "email", title: "Daily situation report available", body: "The 06:00 situation summary has been generated and is ready for download.", category: "report", recipient: "all", createdAt: hoursAgo(2.4) },
      { channel: "in_app", title: "Low-confidence OCR extraction", body: "Three documents were flagged for manual interpretation.", category: "document", recipient: "verification_officer", createdAt: hoursAgo(3.1) },
      { channel: "ussd", title: "Status enquiry completed", body: "*483*7# status enquiry answered for a registered agent.", category: "system", recipient: "field_agent", createdAt: hoursAgo(3.7) },
      { channel: "push", title: "Assignment updated", body: "Polling unit assignments refreshed for the FCT cluster.", category: "assignment", recipient: "field_agent", createdAt: hoursAgo(5) },
      { channel: "in_app", title: "Location review required", body: "One GPS observation routed for confidential manual review.", category: "geospatial", recipient: "verification_officer", createdAt: hoursAgo(5.6) },
      { channel: "email", title: "Verification completed", body: "BW-SUB-4120 approved for aggregation.", category: "verification", recipient: "field_agent", createdAt: hoursAgo(7), isRead: true },
      { channel: "in_app", title: "Offline queue reconciled", body: "Four queued submissions synced with idempotent client identifiers.", category: "sync", recipient: "all", createdAt: hoursAgo(9), isRead: true },
      { channel: "sms", title: "Account approved", body: "Agent account approved and device registered.", category: "system", recipient: "field_agent", createdAt: hoursAgo(14), isRead: true },
    ]);

    const auditEvents: [string, string, string, string, string, number][] = [
      ["System", "ELECTION_CONFIGURED", "election", "sim-2026", "Simulation election opened with 72 polling units and 4 party templates.", 46],
      ["Amina Yusuf", "AGENT_APPROVED", "user", "agent1@ballotwatch.ng", "Field agent account approved and device MOB-AG-01 registered.", 45],
      ["Amina Yusuf", "ASSIGNMENTS_COMMITTED", "assignment", "sim-2026", "72 agent-to-polling-unit assignments activated.", 44],
      ["Tunde Balogun", "RESULT_SUBMITTED", "submission", "BW-SUB-4100", "Original polling unit figures received from mobile client.", 43],
      ["System", "DOCUMENT_INGESTED", "document", "BW-SUB-4100", "EC8A image stored; OCR job queued.", 42.9],
      ["System", "OCR_COMPLETED", "extraction", "BW-SUB-4100", "Hybrid OCR extraction completed with confidence 0.94.", 42.7],
      ["Chidi Okafor", "VALIDATION_RUN", "submission", "BW-SUB-4100", "Party totals reconciled with declared valid votes.", 42.4],
      ["Chidi Okafor", "RESULT_VERIFIED", "submission", "BW-SUB-4100", "Human verification completed; decision recorded.", 42.1],
      ["Fatima Bello", "AGGREGATION_APPROVED", "submission", "BW-SUB-4100", "Submission approved for inclusion in verified aggregation.", 41.8],
      ["System", "GPS_VERIFIED", "gps", "BW-SUB-4100", "Agent location within registered polling unit tolerance.", 41.5],
      ["Ngozi Eze", "RESULT_SUBMITTED", "submission", "BW-SUB-4101", "Original figures received; offline queued then synced.", 40],
      ["System", "SYNC_ACKNOWLEDGED", "sync", "client-4101", "Idempotent sync acknowledged; duplicate prevented.", 39.2],
      ["Grace Etim", "INCIDENT_REPORTED", "incident", "BW-INC-2200", "Critical incident report transmitted to response team.", 38],
      ["Halima Sani", "INCIDENT_ACKNOWLEDGED", "incident", "BW-INC-2200", "Incident acknowledged and assigned to response officer.", 37.6],
      ["Fatima Bello", "RESULT_DISPUTED", "submission", "BW-SUB-4109", "Totals conflict with document; original submission preserved.", 30],
      ["System", "AGGREGATION_GENERATED", "snapshot", "national", "National approved-results snapshot generated from eligible records.", 20],
      ["Emeka Nwosu", "REPORT_GENERATED", "report", "RPT-001", "Daily situation room summary generated with methodology note.", 12],
      ["Ibrahim Audu", "AUDIT_EXPORTED", "audit", "audit-trail", "Read-only audit export accessed by authorised auditor.", 8],
      ["System", "BACKUP_COMPLETED", "system", "db", "Encrypted database backup completed successfully.", 6],
      ["Amina Yusuf", "ROLE_POLICY_UPDATED", "settings", "session_timeout_hours", "Session expiry policy set to 8 hours.", 4],
      ["Chidi Okafor", "RESULT_VERIFIED", "submission", "BW-SUB-4130", "Human verification completed after document comparison.", 2.2],
      ["System", "OCR_COMPLETED", "extraction", "BW-SUB-4144", "Low-confidence extraction routed to human review.", 1.1],
      ["Halima Sani", "SNAPSHOT_REVIEWED", "snapshot", "state-LA", "State-level collation snapshot reviewed by situation room manager.", 0.5],
    ];
    let prevHash = "genesis";
    const logs: (typeof s.auditLogs.$inferInsert)[] = auditEvents.map(([actor, action, entityType, entityId, detail, h]) => {
      const hash = createHash("sha256").update(`${prevHash}|${actor}|${action}|${entityId}|${detail}`).digest("hex");
      prevHash = hash;
      return { actor, action, entityType, entityId, detail, hash, createdAt: hoursAgo(h) };
    });
    await tx.insert(s.auditLogs).values(logs);

    const approvedSubs = submissions.filter((x) => x.status === "approved");
    const partyTotals: Record<string, number> = { APC: 0, PDP: 0, LP: 0, NNPP: 0 };
    approvedSubs.forEach((sub) => entries.filter((e) => e.submissionId === sub.id).forEach((e) => { partyTotals[e.partyId] += e.votes ?? 0; }));
    await tx.insert(s.aggregationSnapshots).values([
      { electionId: "sim-2026", level: "national", areaId: "NG", data: partyTotals, includedSubmissions: approvedSubs.length, generatedAt: hoursAgo(20), note: "Deterministic sum of approved submissions only; excludes disputed, rejected and unreported units." },
      ...STATE_DEFS.map((st) => {
        const stateSubs = approvedSubs.filter((x) => puRows.find((p) => p.id === x.pollingUnitId)?.stateId === st.id);
        const data: Record<string, number> = { APC: 0, PDP: 0, LP: 0, NNPP: 0 };
        stateSubs.forEach((sub) => entries.filter((e) => e.submissionId === sub.id).forEach((e) => { data[e.partyId] += e.votes ?? 0; }));
        return { electionId: "sim-2026", level: "state", areaId: st.id, data, includedSubmissions: stateSubs.length, generatedAt: hoursAgo(20), note: "State-level deterministic collation of approved records." };
      }),
    ]);

    await tx.insert(s.generatedReports).values([
      { title: "Daily Situation Room Summary", category: "Situation summary", format: "PDF", scope: "National", generatedBy: "Halima Sani", rowCount: 72, generatedAt: hoursAgo(2.4) },
      { title: "Verified Results Collation", category: "Results collation", format: "XLSX", scope: "National", generatedBy: "Emeka Nwosu", rowCount: 30, generatedAt: hoursAgo(5.1) },
      { title: "Reporting Coverage by LGA", category: "Reporting progress", format: "CSV", scope: "12 LGAs", generatedBy: "Emeka Nwosu", rowCount: 12, generatedAt: hoursAgo(7.3) },
      { title: "Verification Case Register", category: "Verification", format: "CSV", scope: "Open cases", generatedBy: "Chidi Okafor", rowCount: 16, generatedAt: hoursAgo(9) },
      { title: "GPS Location Verification Register", category: "Geospatial", format: "CSV", scope: "National", generatedBy: "Fatima Bello", rowCount: 46, generatedAt: hoursAgo(13), status: "ready" },
      { title: "Incident Situation Report", category: "Incident", format: "PDF", scope: "National", generatedBy: "Grace Etim", rowCount: 18, generatedAt: hoursAgo(19) },
      { title: "Ward-Level Result Breakdown", category: "Results collation", format: "XLSX", scope: "Lagos", generatedBy: "Emeka Nwosu", rowCount: 6, generatedAt: hoursAgo(26) },
      { title: "Agent Performance & Submission Log", category: "Agents", format: "CSV", scope: "8 agents", generatedBy: "Amina Yusuf", rowCount: 58, generatedAt: hoursAgo(31) },
      { title: "Audit Trail Integrity Check", category: "Audit", format: "PDF", scope: "National", generatedBy: "Ibrahim Audu", rowCount: 23, generatedAt: hoursAgo(38) },
    ]);

    await tx.insert(s.settings).values([
      { key: "gps_tolerance_m", label: "GPS tolerance radius", value: 250, category: "geospatial", description: "Maximum distance from registered polling unit coordinates for an automatic match." },
      { key: "min_gps_accuracy_m", label: "Minimum GPS accuracy", value: 50, category: "geospatial", description: "Observations less accurate than this are routed to manual review." },
      { key: "session_timeout_hours", label: "Session expiry (hours)", value: 8, category: "security" },
      { key: "offline_session_hours", label: "Offline session validity", value: 24, category: "offline" },
      { key: "ocr_confidence_threshold", label: "OCR confidence threshold", value: 0.85, category: "documents" },
      { key: "mfa_required", label: "Multi-factor authentication", value: true, category: "security" },
      { key: "duplicate_detection", label: "Idempotent duplicate detection", value: true, category: "submissions" },
      { key: "separation_of_duties", label: "Separation of duties", value: true, category: "security" },
      { key: "projection_enabled", label: "Statistical scenario layer", value: true, category: "analytics" },
      { key: "data_source_label", label: "Published data source", value: "Independent agent observations (simulated)", category: "governance" },
    ]);
  });
}

export function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = writeSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
