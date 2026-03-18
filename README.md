# Dashmon

Dashmon is a terminal-first monitoring tool for NAS, VPS, and homelab servers.
It installs with elevated permissions, initializes local secure config, and exposes
two live web dashboards:

- Operator UI (`/`): full monitoring visibility.
- Consult UI (`/consult`): read-only live sharing.

## Features

- Sudo-aware install and initialization flow.
- Live host metrics (CPU, memory, uptime).
- Process monitoring for active system processes.
- Docker visibility for container state and metadata.
- Role-aware websocket streaming for operator vs consult viewers.
- AI command flight recorder with timeline and risk decisions.
- Block + approval policy for high/critical AI commands.
- Persistent local SQLite event retention (30-day window) for forensics.
- Policy versioning and runtime policy APIs.
- Audit log fallback reader for command execution evidence.
- Signed consult share links with expiration and widget scopes.

## Install

```bash
npm install
```

## Initialize (requires sudo)

```bash
sudo node ./bin/dashmon.js install
sudo node ./bin/dashmon.js init
```

`dashmon init` prints two tokens:
- operator token
- consult token

Store them in a secure password manager.

## Start

```bash
node ./bin/dashmon.js start --config /etc/dashmon/config.json
```

Then open:
- `http://127.0.0.1:4370/`
- `http://127.0.0.1:4370/consult`

## AI Control Tower

### Ingest AI command events

`POST /api/ai/events` with operator bearer token and payload containing:

- `runId`
- `actor`
- `command`
- `cwd`
- `timestamp`

### Approval flow

For blocked high/critical commands, call `POST /api/ai/approve` with:

- `runId`
- `command`

### Policy management

- `GET /api/policy/active` returns the currently active policy version.
- `GET /api/policy/history` returns recent policy versions.
- `POST /api/policy/version` saves a new policy version.

Example payload:

```json
{
  "mode": "enforce",
  "allowPatterns": [],
  "denyPatterns": ["rm\\s+-rf\\s+/etc"]
}
```

CLI helpers:

```bash
node ./bin/dashmon.js policy-show --config /etc/dashmon/config.json
node ./bin/dashmon.js policy-set --mode alert-only --allow '^ls\\s' --deny 'rm\\s+-rf' --config /etc/dashmon/config.json
```

### Forensics export

- `GET /api/forensics/export?since=<unix-ms>` returns persisted AI events.
- `GET /api/forensics/audit-events` returns parsed auditd `EXECVE` events when available.

### Signed consult sharing

```bash
node ./bin/dashmon.js share-consult --scope system,docker,incidents --expires 3600 --config /etc/dashmon/config.json
```

This returns a temporary share URL for read-only consult access.

## Security Model

- Install/init commands require root privileges.
- API endpoints enforce role checks.
- Operator and consult tokens are stored as SHA-256 hashes.
- Consult mode is read-only and does not expose privileged process endpoints.
- Consult share links are HMAC-signed and expiry enforced.
- High/critical AI commands default to blocked until approved.
- Policy mode and regex allow/deny lists are operator-only.
- Forensics APIs are operator-only and not exposed to consult shares.

## Tests

```bash
npm test
```

## Architecture

```text
CLI (install/init/start)
  -> Fastify server
     -> collectors (system/process/docker)
     -> REST + websocket
        -> operator web UI
        -> consult web UI
```
# OpenDashboard
