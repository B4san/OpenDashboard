import test from "node:test";
import assert from "node:assert/strict";
import { hashToken } from "../src/utils.js";
import { resolveRoleFromToken, authContextFromRequest } from "../src/auth.js";
import { createSignedConsultToken } from "../src/share-links.js";

test("resolveRoleFromToken returns operator for valid operator token", () => {
  const raw = "operator-secret";
  const role = resolveRoleFromToken(raw, {
    tokens: {
      operator: hashToken(raw),
      consult: hashToken("consult-secret")
    }
  });
  assert.equal(role, "operator");
});

test("resolveRoleFromToken returns null for invalid token", () => {
  const role = resolveRoleFromToken("bad", {
    tokens: {
      operator: hashToken("operator-secret"),
      consult: hashToken("consult-secret")
    }
  });
  assert.equal(role, null);
});

test("authContextFromRequest resolves signed consult scope", () => {
  const consultShareSecret = "share-secret";
  const share = createSignedConsultToken({
    secret: consultShareSecret,
    scope: ["system", "incidents"],
    expiresInSec: 120
  });

  const context = authContextFromRequest(
    {
      headers: {},
      query: { share }
    },
    {
      tokens: {
        operator: hashToken("operator"),
        consult: hashToken("consult")
      },
      consultShareSecret
    }
  );

  assert.equal(context.role, "consult");
  assert.equal(context.consultScope.includes("incidents"), true);
});
