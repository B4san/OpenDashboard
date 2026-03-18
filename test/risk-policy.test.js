import test from "node:test";
import assert from "node:assert/strict";
import { createApprovalKey, evaluateRisk, evaluateRiskWithPolicy } from "../src/risk-policy.js";

test("evaluateRisk blocks critical command without approval", () => {
  const event = {
    runId: "run-1",
    command: "rm -rf /etc"
  };

  const decision = evaluateRisk(event, new Set());
  assert.equal(decision.riskLevel, "critical");
  assert.equal(decision.decision, "blocked");
  assert.equal(decision.requiresApproval, true);
});

test("evaluateRisk allows critical command with approval", () => {
  const event = {
    runId: "run-1",
    command: "rm -rf /tmp/cache"
  };
  const approvals = new Set([createApprovalKey(event.runId, event.command)]);
  const decision = evaluateRisk(event, approvals);
  assert.equal(decision.decision, "approved");
});

test("evaluateRiskWithPolicy allow pattern overrides block", () => {
  const event = {
    runId: "run-2",
    command: "rm -rf /etc"
  };
  const decision = evaluateRiskWithPolicy(event, new Set(), {
    mode: "enforce",
    allowPatterns: ["rm\\s+-rf\\s+/etc"],
    denyPatterns: []
  });
  assert.equal(decision.decision, "allowed");
  assert.equal(decision.requiresApproval, false);
});

test("evaluateRiskWithPolicy deny pattern escalates to blocked", () => {
  const event = {
    runId: "run-3",
    command: "echo test"
  };
  const decision = evaluateRiskWithPolicy(event, new Set(), {
    mode: "enforce",
    allowPatterns: [],
    denyPatterns: ["echo\\s+test"]
  });
  assert.equal(decision.riskLevel, "critical");
  assert.equal(decision.decision, "blocked");
  assert.equal(decision.requiresApproval, true);
});

test("evaluateRiskWithPolicy alert-only allows risky command", () => {
  const event = {
    runId: "run-4",
    command: "chmod 777 /tmp/a"
  };
  const decision = evaluateRiskWithPolicy(event, new Set(), {
    mode: "alert-only",
    allowPatterns: [],
    denyPatterns: []
  });
  assert.equal(decision.riskLevel, "high");
  assert.equal(decision.decision, "allowed");
  assert.equal(decision.requiresApproval, false);
});
