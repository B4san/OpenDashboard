import { randomBytes, createHash } from "node:crypto";
import { dirname } from "node:path";
import { mkdir } from "node:fs/promises";

export function requireRoot() {
  if (typeof process.getuid === "function" && process.getuid() !== 0) {
    throw new Error("This command requires sudo/root privileges.");
  }
}

export function createToken() {
  return randomBytes(24).toString("hex");
}

export function hashToken(raw) {
  return createHash("sha256").update(raw).digest("hex");
}

export function nowIso() {
  return new Date().toISOString();
}

export async function ensureParentDir(filePath) {
  await mkdir(dirname(filePath), { recursive: true, mode: 0o750 });
}
