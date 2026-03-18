## Context

The project is a new terminal-first monitoring tool for NAS/VPS environments. The
product needs privileged host visibility while still offering a secure read-only mode
for shared dashboards.

## Goals

1. Provide a one-command install/init/start lifecycle for operators.
2. Collect and visualize host plus Docker telemetry in near real time.
3. Deliver two web experiences: operator and consult read-only.
4. Enforce strong security controls suitable for elevated install context.

## Non-Goals

1. Multi-node cluster orchestration in initial release.
2. Long-term TSDB retention and historical analytics beyond short local windows.
3. Write actions to Docker runtime (start/stop/restart) in consult mode.

## Design Decisions

### Decision: Monorepo TypeScript architecture
- **Approach:** Organize into `packages/cli`, `packages/server`, `packages/web`, and
  `packages/shared`.
- **Rationale:** Shared schemas and auth models reduce drift and simplify test setup.
- **Alternatives considered:** Single package app (rejected due to weak boundaries).

### Decision: Fastify + WebSocket API layer
- **Approach:** Use Fastify for REST endpoints and native websocket support for stream
  channels.
- **Rationale:** High performance with simple plugin model for auth and validation.
- **Alternatives considered:** Express + Socket.IO (rejected due to extra abstraction).

### Decision: Collector abstraction with capability adapters
- **Approach:** Implement collectors `systemCollector`, `processCollector`,
  `dockerCollector` behind a common polling scheduler.
- **Rationale:** Enables graceful degradation if one data source fails.
- **Alternatives considered:** Inline endpoint collection (rejected for reliability).

### Decision: Dual-role auth model
- **Approach:** Distinct operator and consult credentials with route/channel guards.
- **Rationale:** Read-only sharing is core requirement and must be enforced centrally.
- **Alternatives considered:** Single role with UI-only restrictions (rejected insecure).

### Decision: Minimalist operations UI language
- **Approach:** Neutral industrial palette, high-contrast data typography, compact
  cards, and process-first layout.
- **Rationale:** Operators need signal density and fast scanning over decorative UI.
- **Alternatives considered:** Generic card dashboard template (rejected too bland).

## Architecture

`dashmon` CLI controls lifecycle and launches server with validated config. Server
boots auth, collectors, REST API, and websocket broker. Web UI consumes REST for
initial snapshots and websocket for live updates.

```text
dashmon CLI
  -> install/init/start
  -> config loader (/etc/dashmon/config.json)

Fastify Server
  -> auth plugin (operator, consult)
  -> collectors scheduler
     -> system adapter
     -> process adapter
     -> docker adapter
  -> REST API (/api/*)
  -> WebSocket channels (/ws)

Web Clients
  -> / (operator UI)
  -> /consult (read-only UI)
```

Security model:
- Install-time root requirement.
- Runtime least privilege where supported.
- Signed tokens with expiration.
- Role-based channel filtering.
- Input schema validation for all API endpoints.
