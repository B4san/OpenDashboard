import fastifyStatic from "@fastify/static";
import fastifyWebsocket from "@fastify/websocket";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import { createStateManager } from "./state.js";
import { requireRole, authContextFromRequest } from "./auth.js";
import { validateAiEvent } from "./ai-events.js";
import { evaluateRisk, evaluateRiskWithPolicy } from "./risk-policy.js";
import { createStorage } from "./storage.js";
import { readAuditExecEvents } from "./audit-log-reader.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, "..", "web");

export async function startServer(config) {
  const { app, state } = await buildServer(config);
  await state.start();
  await app.listen({ host: config.host, port: config.port });

  return {
    close: async () => {
      state.stop();
      await app.close();
    }
  };
}

export async function buildServer(config) {
  const app = Fastify({ logger: false });
  const storage = await createStorage({ storagePath: config.storagePath });
  const state = createStateManager({ pollIntervalMs: config.pollIntervalMs || 2000, storage });
  const approvals = new Set();

  function assertConsultScope(scope, key, reply) {
    if (!Array.isArray(scope) || !scope.includes(key)) {
      reply.status(403).send({ error: `Consult scope does not include ${key}` });
      return false;
    }
    return true;
  }

  await app.register(fastifyWebsocket);
  await app.register(fastifyStatic, {
    root: publicDir,
    prefix: "/"
  });

  app.get("/health", async () => ({ ok: true, timestamp: Date.now() }));

  app.get("/api/metrics/system", async (request, reply) => {
    const auth = requireRole(["operator", "consult"], request, reply, config);
    if (!auth) {
      return;
    }
    if (auth.role === "consult" && auth.consultScope && !assertConsultScope(auth.consultScope, "system", reply)) {
      return;
    }
    return state.snapshot().system;
  });

  app.get("/api/processes", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }
    return state.snapshot().processes;
  });

  app.get("/api/docker/containers", async (request, reply) => {
    const auth = requireRole(["operator", "consult"], request, reply, config);
    if (!auth) {
      return;
    }
    if (auth.role === "consult" && auth.consultScope && !assertConsultScope(auth.consultScope, "docker", reply)) {
      return;
    }
    return state.snapshot().docker;
  });

  app.post("/api/ai/events", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }

    const parsed = validateAiEvent(request.body);
    if (!parsed.ok) {
      reply.status(400).send({ error: parsed.error });
      return;
    }

    const event = parsed.value;
    const activePolicy = storage.getActivePolicy();
    const decision = evaluateRiskWithPolicy(event, approvals, activePolicy);
    state.pushAiEvent(event, decision);
    reply.send({ event, decision });
  });

  app.post("/api/ai/approve", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }
    const runId = request.body?.runId;
    const command = request.body?.command;
    if (typeof runId !== "string" || typeof command !== "string") {
      reply.status(400).send({ error: "runId and command are required" });
      return;
    }
    const approval = evaluateRisk({ runId, command }, new Set()).approvalKey;
    approvals.add(approval);
    reply.send({ approved: true, approvalKey: approval });
  });

  app.get("/api/policy/active", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }
    return storage.getActivePolicy();
  });

  app.get("/api/policy/history", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }
    return storage.listPolicyHistory(20);
  });

  app.post("/api/policy/version", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }

    const mode = request.body?.mode;
    const allowPatterns = request.body?.allowPatterns;
    const denyPatterns = request.body?.denyPatterns;
    if (mode !== "enforce" && mode !== "alert-only") {
      reply.status(400).send({ error: "mode must be enforce or alert-only" });
      return;
    }
    if (!Array.isArray(allowPatterns) || !Array.isArray(denyPatterns)) {
      reply.status(400).send({ error: "allowPatterns and denyPatterns must be arrays" });
      return;
    }

    const saved = storage.savePolicy({ mode, allowPatterns, denyPatterns });
    reply.send(saved);
  });

  app.get("/api/forensics/export", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }
    const since = Number(request.query?.since || 0);
    const events = storage.exportAiEvents({ since: Number.isFinite(since) ? since : 0 });
    return {
      exportedAt: Date.now(),
      count: events.length,
      events
    };
  });

  app.get("/api/forensics/audit-events", async (request, reply) => {
    const auth = requireRole(["operator"], request, reply, config);
    if (!auth) {
      return;
    }
    return readAuditExecEvents({ auditLogPath: config.auditLogPath, maxLines: 2000 });
  });

  app.get("/api/ai/timeline", async (request, reply) => {
    const auth = requireRole(["operator", "consult"], request, reply, config);
    if (!auth) {
      return;
    }

    const snapshot = state.snapshot();
    const limit = Number(request.query?.limit || 300);
    const boundedLimit = Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 2000) : 300;
    const persistentTimeline = storage
      .listRecentAiEvents(boundedLimit)
      .map((entry) => ({
        id: entry.id,
        runId: entry.runId,
        actor: entry.actor,
        command: entry.command,
        cwd: entry.cwd,
        timestamp: entry.timestamp,
        args: entry.args,
        notes: entry.notes,
        decision: entry.decision
      }));
    if (auth.role === "consult") {
      if (auth.consultScope && !assertConsultScope(auth.consultScope, "incidents", reply)) {
        return;
      }
      return {
        incidents: snapshot.incidents.map((item) => ({
          id: item.id,
          timestamp: item.timestamp,
          actor: item.actor,
          runId: item.runId,
          riskLevel: item.riskLevel,
          decision: item.decision
        })),
        riskCounters: snapshot.riskCounters
      };
    }

    return {
      aiTimeline: persistentTimeline,
      incidents: snapshot.incidents,
      riskCounters: snapshot.riskCounters
    };
  });

  app.get("/api/docker/containers/:id", async (request, reply) => {
    const auth = requireRole(["operator", "consult"], request, reply, config);
    if (!auth) {
      return;
    }
    if (auth.role === "consult" && auth.consultScope && !assertConsultScope(auth.consultScope, "docker", reply)) {
      return;
    }
    const container = state.snapshot().docker.containers.find((item) => item.id.startsWith(request.params.id));
    if (!container) {
      reply.status(404).send({ error: "Container not found" });
      return;
    }
    return {
      ...container,
      command: auth.role === "operator" ? "inspect command unavailable in MVP" : undefined
    };
  });

  app.get("/ws", { websocket: true }, (socket, request) => {
    const auth = authContextFromRequest(request, config);
    if (!auth) {
      socket.close(1008, "unauthorized");
      return;
    }

    const un = state.onUpdate((snapshot) => {
      const payload = auth.role === "consult"
        ? {
            ...(auth.consultScope?.includes("system") ? { system: snapshot.system } : {}),
            ...(auth.consultScope?.includes("docker") ? { docker: snapshot.docker } : {}),
            ...(auth.consultScope?.includes("incidents")
              ? {
                  incidents: snapshot.incidents.map((item) => ({
                    id: item.id,
                    timestamp: item.timestamp,
                    actor: item.actor,
                    runId: item.runId,
                    riskLevel: item.riskLevel,
                    decision: item.decision
                  })),
                  riskCounters: snapshot.riskCounters
                }
              : {})
          }
        : snapshot;
      socket.send(JSON.stringify(payload));
    });

    socket.on("close", () => {
      un();
    });
  });

  app.get("/consult", async (_, reply) => {
    return reply.sendFile("consult.html");
  });

  app.get("/", async (_, reply) => {
    return reply.sendFile("index.html");
  });

  app.addHook("onClose", async () => {
    storage.close();
  });

  return { app, state };
}
