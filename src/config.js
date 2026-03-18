import { mkdir, readFile, writeFile, chmod } from "node:fs/promises";
import { dirname } from "node:path";
import { CONFIG_PATH, CONFIG_DIR, STATE_DIR } from "./constants.js";
import { createToken, hashToken, nowIso } from "./utils.js";

export async function ensureInstallLayout() {
  await mkdir(CONFIG_DIR, { recursive: true, mode: 0o750 });
  await mkdir(STATE_DIR, { recursive: true, mode: 0o750 });
}

export async function initConfig(configPath = CONFIG_PATH, { force = false } = {}) {
  const exists = await canRead(configPath);
  if (exists && !force) {
    return { created: false, configPath };
  }

  const operatorToken = createToken();
  const consultToken = createToken();

  const payload = {
    version: 1,
    host: "127.0.0.1",
    port: 4370,
    createdAt: nowIso(),
    tokens: {
      operator: hashToken(operatorToken),
      consult: hashToken(consultToken)
    },
    consultShareSecret: createToken(),
    storagePath: STATE_DIR + "/dashmon.db",
    auditLogPath: "/var/log/audit/audit.log",
    pollIntervalMs: 2000
  };

  await mkdir(dirname(configPath), { recursive: true, mode: 0o750 });
  await writeFile(configPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  await chmod(configPath, 0o640);

  return {
    created: true,
    configPath,
    operatorToken,
    consultToken,
    config: payload
  };
}

export async function readConfig(configPath = CONFIG_PATH) {
  const raw = await readFile(configPath, "utf8");
  const parsed = JSON.parse(raw);
  validateConfig(parsed);
  return parsed;
}

function validateConfig(config) {
  if (!config || typeof config !== "object") {
    throw new Error("Config is not a valid object");
  }
  if (!config.tokens || !config.tokens.operator || !config.tokens.consult) {
    throw new Error("Config tokens are missing");
  }
  if (!config.consultShareSecret || typeof config.consultShareSecret !== "string") {
    throw new Error("Config consultShareSecret is missing");
  }
  if (!config.storagePath || typeof config.storagePath !== "string") {
    throw new Error("Config storagePath is missing");
  }
  if (!config.auditLogPath || typeof config.auditLogPath !== "string") {
    throw new Error("Config auditLogPath is missing");
  }
  if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
    throw new Error("Config port is invalid");
  }
}

async function canRead(path) {
  try {
    await readFile(path, "utf8");
    return true;
  } catch {
    return false;
  }
}
