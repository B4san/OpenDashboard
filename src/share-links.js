import { createHmac, timingSafeEqual } from "node:crypto";

function base64UrlEncode(input) {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input) {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function createSignedConsultToken({ secret, scope, expiresInSec }) {
  const payload = {
    mode: "consult",
    scope,
    exp: Math.floor(Date.now() / 1000) + expiresInSec
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySignedConsultToken(token, secret) {
  const [encoded, signature] = String(token).split(".");
  if (!encoded || !signature) {
    throw new Error("Invalid consult token format");
  }

  const expected = createHmac("sha256", secret).update(encoded).digest("base64url");
  const match = timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!match) {
    throw new Error("Consult token signature invalid");
  }

  const payload = JSON.parse(base64UrlDecode(encoded));
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error("Consult token expired");
  }
  if (payload.mode !== "consult" || !Array.isArray(payload.scope)) {
    throw new Error("Consult token claims invalid");
  }

  return payload;
}
