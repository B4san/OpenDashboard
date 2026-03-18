import { readFile } from "node:fs/promises";
import { DEFAULT_AUDIT_LOG_PATH } from "./constants.js";

const EXECVE_PATTERN = /type=EXECVE\s+msg=audit\((?<seconds>\d+)\.(?<millis>\d+):\d+\):\s+(?<rest>.*)$/;
const ARG_PATTERN = /a\d+="([^"]+)"/g;

export async function readAuditExecEvents({ auditLogPath = DEFAULT_AUDIT_LOG_PATH, maxLines = 2000 } = {}) {
  let raw;
  try {
    raw = await readFile(auditLogPath, "utf8");
  } catch (error) {
    return {
      available: false,
      warning: error instanceof Error ? error.message : String(error),
      events: []
    };
  }

  const lines = raw.split("\n").slice(-maxLines);
  const events = [];
  for (const line of lines) {
    const match = line.match(EXECVE_PATTERN);
    if (!match || !match.groups) {
      continue;
    }

    const args = [];
    for (const token of match.groups.rest.matchAll(ARG_PATTERN)) {
      args.push(token[1]);
    }
    if (args.length === 0) {
      continue;
    }

    events.push({
      source: "auditd",
      timestamp: Number(match.groups.seconds) * 1000 + Number(match.groups.millis),
      command: args.join(" "),
      argv: args
    });
  }

  return {
    available: true,
    warning: null,
    events
  };
}
