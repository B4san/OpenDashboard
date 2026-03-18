import { hashToken } from "./utils.js";
import { verifySignedConsultToken } from "./share-links.js";

export function resolveRoleFromToken(rawToken, config) {
  if (!rawToken || !config?.tokens) {
    return null;
  }

  const digest = hashToken(rawToken);
  if (digest === config.tokens.operator) {
    return "operator";
  }
  if (digest === config.tokens.consult) {
    return "consult";
  }
  return null;
}

export function authFromRequest(request, config) {
  const context = authContextFromRequest(request, config);
  return context ? context.role : null;
}

export function authContextFromRequest(request, config) {
  const header = request.headers["authorization"];
  if (header && header.toLowerCase().startsWith("bearer ")) {
    const role = resolveRoleFromToken(header.slice(7).trim(), config);
    if (role) {
      return { role, consultScope: null, authMode: "bearer" };
    }
  }

  const protocolHeader = request.headers["sec-websocket-protocol"];
  if (typeof protocolHeader === "string") {
    const candidates = protocolHeader.split(",").map((item) => item.trim());
    const tokenProtocol = candidates.find((item) => item.startsWith("dashmon-token-"));
    if (tokenProtocol) {
      const rawToken = tokenProtocol.slice("dashmon-token-".length);
      const role = resolveRoleFromToken(rawToken, config);
      if (role) {
        return { role, consultScope: null, authMode: "ws-token" };
      }
    }

    const shareProtocol = candidates.find((item) => item.startsWith("dashmon-share-"));
    if (shareProtocol) {
      const rawShare = shareProtocol.slice("dashmon-share-".length);
      try {
        const payload = verifySignedConsultToken(rawShare, config.consultShareSecret);
        return { role: "consult", consultScope: payload.scope, authMode: "ws-share" };
      } catch {
        return null;
      }
    }
  }

  const shareToken = request.query?.share;
  if (typeof shareToken === "string") {
    try {
      const payload = verifySignedConsultToken(shareToken, config.consultShareSecret);
      return { role: "consult", consultScope: payload.scope, authMode: "share" };
    } catch {
      return null;
    }
  }

  return null;
}

export function requireRole(acceptedRoles, request, reply, config) {
  const context = authContextFromRequest(request, config);
  if (!context || !acceptedRoles.includes(context.role)) {
    reply.status(401).send({ error: "Unauthorized" });
    return null;
  }
  return context;
}
