import test from "node:test";
import assert from "node:assert/strict";
import { createSignedConsultToken, verifySignedConsultToken } from "../src/share-links.js";

test("signed consult token roundtrip succeeds", () => {
  const secret = "super-secret";
  const token = createSignedConsultToken({
    secret,
    scope: ["system", "incidents"],
    expiresInSec: 300
  });
  const payload = verifySignedConsultToken(token, secret);
  assert.equal(Array.isArray(payload.scope), true);
  assert.equal(payload.scope.includes("incidents"), true);
});

test("signed consult token fails with wrong secret", () => {
  const token = createSignedConsultToken({
    secret: "secret-a",
    scope: ["system"],
    expiresInSec: 300
  });

  assert.throws(() => verifySignedConsultToken(token, "secret-b"));
});
