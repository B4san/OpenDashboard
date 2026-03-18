import { DatabaseSync } from "node:sqlite";
import { DEFAULT_STORAGE_PATH } from "./constants.js";
import { ensureParentDir } from "./utils.js";

const KEEP_DAYS = 30;

export async function createStorage({ storagePath = DEFAULT_STORAGE_PATH } = {}) {
  await ensureParentDir(storagePath);
  const db = new DatabaseSync(storagePath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS ai_events (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL,
      actor TEXT NOT NULL,
      command TEXT NOT NULL,
      cwd TEXT NOT NULL,
      ts INTEGER NOT NULL,
      risk_level TEXT NOT NULL,
      decision TEXT NOT NULL,
      requires_approval INTEGER NOT NULL,
      matched_rules TEXT NOT NULL,
      args TEXT NOT NULL,
      notes TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_ai_events_ts ON ai_events(ts DESC);
    CREATE INDEX IF NOT EXISTS idx_ai_events_run ON ai_events(run_id);

    CREATE TABLE IF NOT EXISTS policy_versions (
      version INTEGER PRIMARY KEY,
      policy_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  const insertStatement = db.prepare(`
    INSERT OR REPLACE INTO ai_events (
      id, run_id, actor, command, cwd, ts,
      risk_level, decision, requires_approval, matched_rules,
      args, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const selectRecentStatement = db.prepare(`
    SELECT id, run_id as runId, actor, command, cwd, ts as timestamp,
      risk_level as riskLevel, decision, requires_approval as requiresApproval,
      matched_rules as matchedRules, args, notes
    FROM ai_events
    WHERE ts >= ?
    ORDER BY ts DESC
    LIMIT ?
  `);

  const pruneStatement = db.prepare("DELETE FROM ai_events WHERE ts < ?");

  const getLatestPolicyStatement = db.prepare(`
    SELECT version, policy_json as policyJson
    FROM policy_versions
    ORDER BY version DESC
    LIMIT 1
  `);

  const insertPolicyStatement = db.prepare(`
    INSERT INTO policy_versions (version, policy_json, created_at)
    VALUES (?, ?, ?)
  `);

  const listPolicyHistoryStatement = db.prepare(`
    SELECT version, policy_json as policyJson, created_at as createdAt
    FROM policy_versions
    ORDER BY version DESC
    LIMIT ?
  `);

  const exportEventsStatement = db.prepare(`
    SELECT id, run_id as runId, actor, command, cwd, ts as timestamp,
      risk_level as riskLevel, decision, requires_approval as requiresApproval,
      matched_rules as matchedRules, args, notes
    FROM ai_events
    WHERE ts >= ?
    ORDER BY ts DESC
  `);

  ensureDefaultPolicy();

  function persistAiEvent(event, decision) {
    const now = Date.now();
    insertStatement.run(
      event.id,
      event.runId,
      event.actor,
      event.command,
      event.cwd,
      event.timestamp,
      decision.riskLevel,
      decision.decision,
      decision.requiresApproval ? 1 : 0,
      JSON.stringify(decision.matchedRules || []),
      JSON.stringify(event.args || []),
      event.notes || "",
      now
    );
  }

  function listRecentAiEvents(limit = 300) {
    const minTs = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
    return selectRecentStatement.all(minTs, limit).map((item) => ({
      ...item,
      matchedRules: JSON.parse(item.matchedRules || "[]"),
      args: JSON.parse(item.args || "[]"),
      decision: {
        riskLevel: item.riskLevel,
        decision: item.decision,
        requiresApproval: Boolean(item.requiresApproval),
        matchedRules: JSON.parse(item.matchedRules || "[]")
      }
    }));
  }

  function exportAiEvents({ since = 0 } = {}) {
    return exportEventsStatement.all(since).map((item) => ({
      ...item,
      matchedRules: JSON.parse(item.matchedRules || "[]"),
      args: JSON.parse(item.args || "[]"),
      requiresApproval: Boolean(item.requiresApproval)
    }));
  }

  function pruneOldAiEvents() {
    const minTs = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
    pruneStatement.run(minTs);
  }

  function getActivePolicy() {
    const row = getLatestPolicyStatement.get();
    if (!row) {
      return {
        version: 1,
        mode: "enforce",
        allowPatterns: [],
        denyPatterns: []
      };
    }
    return { version: row.version, ...JSON.parse(row.policyJson) };
  }

  function savePolicy(policy) {
    const current = getActivePolicy();
    const nextVersion = current.version + 1;
    insertPolicyStatement.run(nextVersion, JSON.stringify(policy), Date.now());
    return { version: nextVersion, ...policy };
  }

  function listPolicyHistory(limit = 20) {
    return listPolicyHistoryStatement.all(limit).map((row) => ({
      version: row.version,
      createdAt: row.createdAt,
      ...JSON.parse(row.policyJson)
    }));
  }

  function ensureDefaultPolicy() {
    const existing = getLatestPolicyStatement.get();
    if (existing) {
      return;
    }
    insertPolicyStatement.run(
      1,
      JSON.stringify({ mode: "enforce", allowPatterns: [], denyPatterns: [] }),
      Date.now()
    );
  }

  function close() {
    db.close();
  }

  return {
    persistAiEvent,
    listRecentAiEvents,
    exportAiEvents,
    pruneOldAiEvents,
    getActivePolicy,
    savePolicy,
    listPolicyHistory,
    close
  };
}
