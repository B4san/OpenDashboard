export function validateAiEvent(payload) {
  if (!payload || typeof payload !== "object") {
    return { ok: false, error: "Payload must be an object" };
  }

  const required = ["runId", "actor", "command", "cwd", "timestamp"];
  for (const field of required) {
    if (typeof payload[field] !== "string" && field !== "timestamp") {
      return { ok: false, error: `Missing required string field: ${field}` };
    }
    if (field === "timestamp" && !Number.isFinite(payload[field])) {
      return { ok: false, error: "Missing required numeric field: timestamp" };
    }
  }

  return {
    ok: true,
    value: {
      id: payload.id || `${payload.runId}-${payload.timestamp}`,
      runId: payload.runId,
      actor: payload.actor,
      command: payload.command,
      cwd: payload.cwd,
      timestamp: payload.timestamp,
      args: Array.isArray(payload.args) ? payload.args.slice(0, 32) : [],
      notes: typeof payload.notes === "string" ? payload.notes : ""
    }
  };
}
