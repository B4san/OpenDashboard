import test from "node:test";
import assert from "node:assert/strict";
import { parseArgs } from "../src/args.js";

test("parseArgs parses command and options", () => {
  const parsed = parseArgs(["start", "--config", "/tmp/cfg.json", "--force"]);
  assert.equal(parsed.command, "start");
  assert.equal(parsed.options.config, "/tmp/cfg.json");
  assert.equal(parsed.options.force, true);
});

test("parseArgs supports scope and expires for share-consult", () => {
  const parsed = parseArgs(["share-consult", "--scope", "system,incidents", "--expires", "120"]);
  assert.equal(parsed.command, "share-consult");
  assert.equal(parsed.options.scope, "system,incidents");
  assert.equal(parsed.options.expires, "120");
});
