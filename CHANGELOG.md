# Changelog

## Unreleased

### Added

- Persistent SQLite-backed AI event retention with rolling 30-day pruning.
- Policy versioning APIs (`/api/policy/active`, `/api/policy/history`, `/api/policy/version`).
- Forensics endpoints (`/api/forensics/export`, `/api/forensics/audit-events`).
- CLI policy helpers: `policy-show` and `policy-set`.

### Security

- Operator-only enforcement for policy and forensics endpoints.

### Quality

- Expanded server tests for policy and forensics flows.
- Added risk-policy tests for allow/deny patterns and alert-only mode.

## 0.2.0 - 2026-03-18

### Added

- AI control tower capability for real-time command event monitoring.
- New AI ingestion API (`/api/ai/events`) and approval endpoint (`/api/ai/approve`).
- Risk policy engine with default block + approval for high/critical commands.
- Timeline and incident APIs (`/api/ai/timeline`) with consult-safe summaries.
- Signed consult sharing with expiry and scoped widget claims.
- CLI command `share-consult` for generating temporary read-only links.
- Dashboard panels for AI risk counters, timeline events, and consult incident summary.
- Model runtime detection tags for host processes and Docker containers.

### Security

- Consult share tokens now use HMAC signatures and expiration validation.
- Scope checks enforced for consult API routes and websocket payloads.
- High-risk command patterns now trigger deterministic block decisions.

### Quality

- Added new test suites for AI event validation, risk policy, and share-link signing.
- Extended server integration tests for AI ingestion and consult scope enforcement.

## 0.1.0 - 2026-03-18

### Added

- New `dashmon` CLI with `install`, `init`, and `start` commands.
- Local monitoring server with REST and WebSocket endpoints.
- Operator dashboard (`/`) for full infrastructure visibility.
- Read-only consult dashboard (`/consult`) for live sharing.
- Host metric collection (CPU, memory, uptime), process listing, and Docker inventory.
- Role-based access model with operator/consult tokens stored as hashed values.
- Initial automated test suite for CLI parsing, auth behavior, and server authorization.

### Security

- Elevated privilege checks for install/init lifecycle.
- Token hashing and route-level authorization enforcement.
- Fastify stack upgraded to patched versions to remove known high severity vulnerability.

### Documentation

- Added `README.md` with install/init/start workflow and security model.
- Added project index and requirement quality artifacts.
