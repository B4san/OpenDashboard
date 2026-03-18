import test from "node:test";
import assert from "node:assert/strict";
import { validateAiEvent } from "../src/ai-events.js";

test("validateAiEvent accepts valid payload", () => {
  const result = validateAiEvent({
    runId: "run-123",
    actor: "openclaw",
    command: "ls -la",
    cwd: "/home/sebas",
    timestamp: Date.now()
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.runId, "run-123");
});

test("validateAiEvent rejects missing required fields", () => {
  const result = validateAiEvent({ runId: "run-123" });
  assert.equal(result.ok, false);
  assert.match(result.error, /actor/i);
});
