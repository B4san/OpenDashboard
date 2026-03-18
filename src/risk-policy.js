import { createHash } from "node:crypto";

const RISK_RULES = [
  { id: "critical-rm-root", pattern: /rm\s+-rf\s+\/$/, level: "critical" },
  { id: "critical-rm-etc", pattern: /rm\s+-rf\s+\/etc/, level: "critical" },
  { id: "high-curl-bash", pattern: /curl[^|]*\|\s*bash/, level: "high" },
  { id: "high-chmod-all", pattern: /chmod\s+777/, level: "high" }
];

const WEIGHT = { low: 1, medium: 2, high: 3, critical: 4 };

export function evaluateRisk(event, approvals) {
  const command = String(event.command || "");
  const matchedRules = RISK_RULES.filter((rule) => rule.pattern.test(command));
  const riskLevel = matchedRules.reduce((max, current) => (WEIGHT[current.level] > WEIGHT[max] ? current.level : max), "low");
  const approvalKey = createApprovalKey(event.runId, command);
  const approved = approvals.has(approvalKey);

  if ((riskLevel === "high" || riskLevel === "critical") && !approved) {
    return {
      riskLevel,
      matchedRules: matchedRules.map((rule) => rule.id),
      decision: "blocked",
      requiresApproval: true,
      approvalKey
    };
  }

  return {
    riskLevel,
    matchedRules: matchedRules.map((rule) => rule.id),
    decision: approved ? "approved" : "allowed",
    requiresApproval: false,
    approvalKey
  };
}

export function evaluateRiskWithPolicy(event, approvals, policy) {
  const base = evaluateRisk(event, approvals);
  const command = String(event.command || "");
  const allowPatterns = Array.isArray(policy?.allowPatterns) ? policy.allowPatterns : [];
  const denyPatterns = Array.isArray(policy?.denyPatterns) ? policy.denyPatterns : [];

  for (const pattern of allowPatterns) {
    const regex = safeRegex(pattern);
    if (regex && regex.test(command)) {
      return {
        ...base,
        decision: "allowed",
        requiresApproval: false,
        matchedRules: [...base.matchedRules, `allow:${pattern}`]
      };
    }
  }

  for (const pattern of denyPatterns) {
    const regex = safeRegex(pattern);
    if (regex && regex.test(command)) {
      return {
        ...base,
        riskLevel: "critical",
        decision: "blocked",
        requiresApproval: true,
        matchedRules: [...base.matchedRules, `deny:${pattern}`]
      };
    }
  }

  if (policy?.mode === "alert-only" && (base.riskLevel === "high" || base.riskLevel === "critical")) {
    return {
      ...base,
      decision: "allowed",
      requiresApproval: false,
      matchedRules: [...base.matchedRules, "mode:alert-only"]
    };
  }

  return base;
}

export function createApprovalKey(runId, command) {
  return createHash("sha256").update(`${runId}:${command}`).digest("hex");
}

function safeRegex(pattern) {
  try {
    return new RegExp(pattern, "i");
  } catch {
    return null;
  }
}
