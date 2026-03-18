import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { hashToken } from "../src/utils.js";
import { buildServer } from "../src/server.js";
import { createSignedConsultToken } from "../src/share-links.js";

async function createTestConfig({
  operatorToken = "operator-secret",
  consultToken = "consult-secret",
  auditLogContent = null
} = {}) {
  const dir = await mkdtemp(join(tmpdir(), "dashmon-test-"));
  const auditLogPath = join(dir, "audit.log");
  if (typeof auditLogContent === "string") {
    await writeFile(auditLogPath, auditLogContent, "utf8");
  }
  const config = {
    host: "127.0.0.1",
    port: 0,
    pollIntervalMs: 2000,
    consultShareSecret: "share-secret",
    storagePath: join(dir, "dashmon.db"),
    auditLogPath,
    tokens: {
      operator: hashToken(operatorToken),
      consult: hashToken(consultToken)
    }
  };

  return {
    config,
    cleanup: async () => {
      await rm(dir, { recursive: true, force: true });
    }
  };
}

test("server protects system metrics without auth", async () => {
  const { config, cleanup } = await createTestConfig();

  const { app, state } = await buildServer(config);
  await state.start();
  const response = await app.inject({ method: "GET", url: "/api/metrics/system" });
  assert.equal(response.statusCode, 401);
  state.stop();
  await app.close();
  await cleanup();
});

test("server supports policy active/version/history endpoints", async () => {
  const operatorToken = "operator-secret";
  const { config, cleanup } = await createTestConfig({ operatorToken });

  const { app, state } = await buildServer(config);
  await state.start();

  const activeBefore = await app.inject({
    method: "GET",
    url: "/api/policy/active",
    headers: { authorization: `Bearer ${operatorToken}` }
  });
  assert.equal(activeBefore.statusCode, 200);
  assert.equal(activeBefore.json().version, 1);
  assert.equal(activeBefore.json().mode, "enforce");

  const update = await app.inject({
    method: "POST",
    url: "/api/policy/version",
    headers: { authorization: `Bearer ${operatorToken}` },
    payload: {
      mode: "alert-only",
      allowPatterns: ["^ls\\s"],
      denyPatterns: ["rm\\s+-rf"]
    }
  });
  assert.equal(update.statusCode, 200);
  assert.equal(update.json().version, 2);
  assert.equal(update.json().mode, "alert-only");

  const history = await app.inject({
    method: "GET",
    url: "/api/policy/history",
    headers: { authorization: `Bearer ${operatorToken}` }
  });
  assert.equal(history.statusCode, 200);
  const historyBody = history.json();
  assert.equal(Array.isArray(historyBody), true);
  assert.equal(historyBody[0].version, 2);
  assert.equal(historyBody[1].version, 1);

  state.stop();
  await app.close();
  await cleanup();
});

test("server forensics export returns persisted events", async () => {
  const operatorToken = "operator-secret";
  const { config, cleanup } = await createTestConfig({ operatorToken });
  const { app, state } = await buildServer(config);
  await state.start();

  const now = Date.now();
  await app.inject({
    method: "POST",
    url: "/api/ai/events",
    headers: { authorization: `Bearer ${operatorToken}` },
    payload: {
      runId: "run-a",
      actor: "agent-a",
      command: "ls -la",
      cwd: "/tmp",
      timestamp: now - 10
    }
  });
  await app.inject({
    method: "POST",
    url: "/api/ai/events",
    headers: { authorization: `Bearer ${operatorToken}` },
    payload: {
      runId: "run-b",
      actor: "agent-b",
      command: "cat /etc/hosts",
      cwd: "/tmp",
      timestamp: now
    }
  });

  const exported = await app.inject({
    method: "GET",
    url: "/api/forensics/export?since=0",
    headers: { authorization: `Bearer ${operatorToken}` }
  });
  assert.equal(exported.statusCode, 200);
  const body = exported.json();
  assert.equal(body.count >= 2, true);
  assert.equal(Array.isArray(body.events), true);
  assert.equal(body.events.some((item) => item.runId === "run-a"), true);
  assert.equal(body.events.some((item) => item.runId === "run-b"), true);

  state.stop();
  await app.close();
  await cleanup();
});

test("server forensics audit endpoint parses audit EXECVE lines", async () => {
  const operatorToken = "operator-secret";
  const { config, cleanup } = await createTestConfig({
    operatorToken,
    auditLogContent: [
      'type=EXECVE msg=audit(1710000000.123:77): argc=2 a0="ls" a1="-la"',
      "type=SYSCALL msg=audit(1710000000.123:78): arch=c000003e"
    ].join("\n")
  });

  const { app, state } = await buildServer(config);
  await state.start();

  const response = await app.inject({
    method: "GET",
    url: "/api/forensics/audit-events",
    headers: { authorization: `Bearer ${operatorToken}` }
  });
  assert.equal(response.statusCode, 200);
  const body = response.json();
  assert.equal(body.available, true);
  assert.equal(Array.isArray(body.events), true);
  assert.equal(body.events.length, 1);
  assert.equal(body.events[0].command, "ls -la");

  state.stop();
  await app.close();
  await cleanup();
});

test("server allows consult token to query docker list", async () => {
  const token = "consult-secret";
  const { config, cleanup } = await createTestConfig({ consultToken: token });

  const { app, state } = await buildServer(config);
  await state.start();
  const response = await app.inject({
    method: "GET",
    url: "/api/docker/containers",
    headers: {
      authorization: `Bearer ${token}`
    }
  });
  assert.equal(response.statusCode, 200);
  state.stop();
  await app.close();
  await cleanup();
});

test("server accepts valid AI event and returns decision", async () => {
  const operatorToken = "operator-secret";
  const { config, cleanup } = await createTestConfig({ operatorToken });

  const { app, state } = await buildServer(config);
  await state.start();
  const response = await app.inject({
    method: "POST",
    url: "/api/ai/events",
    headers: { authorization: `Bearer ${operatorToken}` },
    payload: {
      runId: "run-123",
      actor: "openclaw",
      command: "ls -la",
      cwd: "/tmp",
      timestamp: Date.now()
    }
  });

  assert.equal(response.statusCode, 200);
  const body = response.json();
  assert.equal(body.decision.decision, "allowed");
  state.stop();
  await app.close();
  await cleanup();
});

test("server enforces consult incident scope for timeline", async () => {
  const { config, cleanup } = await createTestConfig();

  const share = createSignedConsultToken({
    secret: config.consultShareSecret,
    scope: ["system"],
    expiresInSec: 120
  });

  const { app, state } = await buildServer(config);
  await state.start();
  const response = await app.inject({
    method: "GET",
    url: `/api/ai/timeline?share=${encodeURIComponent(share)}`
  });
  assert.equal(response.statusCode, 403);
  state.stop();
  await app.close();
  await cleanup();
});
