## Context

Dashmon currently monitors host/process/docker resources but lacks high-fidelity AI
action observability. This change introduces an AI control tower model where every AI
command can be traced, risk-scored, and surfaced in real time for operator oversight.

## Goals

1. Provide a command flight recorder for AI actions with 30-day retention.
2. Enforce default block + approval for high/critical command risk.
3. Add signed consult sharing links with expiry and widget scope.
4. Expose AI model runtime visibility from host and Docker process data.
5. Stream incident-level events in near real time.

## Non-Goals

1. Full historical SIEM integration in MVP.
2. Distributed cluster correlation outside single host + local Docker.
3. Automatic remediation actions beyond block/approve policy decisions.

## Design Decisions

### Decision: Event ingestion API for AI actions
- **Approach:** Add authenticated `/api/ai/events` endpoint that accepts structured
  command/process events.
- **Rationale:** Works with multiple AI agents without tight coupling to one runtime.
- **Alternatives considered:** Direct OS hook only (rejected due to integration friction).

### Decision: Deterministic policy engine first
- **Approach:** Implement deterministic risk rules by regex/pattern and command class,
  with explicit decision output.
- **Rationale:** Predictable behavior is essential for security reviews and approvals.
- **Alternatives considered:** ML-based anomaly scoring first (rejected due to opacity).

### Decision: Signed consult token claims
- **Approach:** HMAC-signed compact token with `exp`, `scope`, and `mode` claims.
- **Rationale:** Enables revocable, time-bound, read-only sharing without static secrets.
- **Alternatives considered:** Permanent consult token reuse (rejected for security risk).

### Decision: In-memory retention for MVP with bounded window
- **Approach:** Keep timeline/events in bounded in-memory ring buffer respecting 30-day
  policy placeholder and max event count cap.
- **Rationale:** Fast implementation for MVP and no schema migration overhead.
- **Alternatives considered:** SQLite retention right away (deferred to next iteration).

### Decision: UI-first incident visibility
- **Approach:** Add operator cards for risk counts and AI timeline; consult receives
  redacted incident summaries based on scope.
- **Rationale:** Immediate operational value for real-time machine-control oversight.
- **Alternatives considered:** API-only release (rejected due to lower operator value).

## Architecture

```text
AI Agent (OpenClaw, others)
  -> POST /api/ai/events (Bearer operator token)
      -> Validation
      -> Risk policy engine
      -> Event store (ring buffer)
      -> Incident derivation
      -> WebSocket broadcast

Operator UI (/)
  -> receives full aiTimeline + incidents + risk counters

Consult UI (/consult)
  -> authenticated via signed consult link token
  -> receives scoped/redacted incident + telemetry subsets
```

Security and reliability details:
- Fail-closed risk decisions on malformed AI event payloads.
- Signed consult tokens validated on each request and websocket upgrade.
- Redaction layer strips sensitive command args for consult payloads.
- Policy decisions include matched rule ids for audit transparency.
