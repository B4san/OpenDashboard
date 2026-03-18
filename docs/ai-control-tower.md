# AI Control Tower

Dashmon AI Control Tower adds real-time observability for machine-control agents.

## Capabilities

- Command flight recorder with correlation fields (`runId`, `actor`, `cwd`, command).
- Deterministic risk policy engine with default block + approval for high/critical events.
- Policy versioning (mode + allow/deny regex lists) with operator-only update APIs.
- Signed consult links with expiration and scoped widget visibility.
- Incident streaming to operator and scoped consult dashboards.
- Model runtime detection flags on process and Docker data.
- Local SQLite persistence for AI events with 30-day retention pruning.
- Audit log fallback parsing (`auditd EXECVE`) for command execution evidence.

## API

### POST `/api/ai/events`

Ingest AI command event.

Required payload:

```json
{
  "runId": "run-123",
  "actor": "openclaw",
  "command": "ls -la",
  "cwd": "/home/sebas",
  "timestamp": 1710700000000
}
```

Response includes decision metadata:

```json
{
  "decision": {
    "riskLevel": "low",
    "decision": "allowed",
    "requiresApproval": false,
    "matchedRules": []
  }
}
```

### POST `/api/ai/approve`

Approve previously blocked command for a specific run.

### GET `/api/ai/timeline`

- Operator: full timeline + incidents + risk counters.
- Consult: incident summaries only when scope includes `incidents`.

### GET `/api/policy/active`

Returns current policy object:

```json
{
  "version": 2,
  "mode": "enforce",
  "allowPatterns": [],
  "denyPatterns": []
}
```

### GET `/api/policy/history`

Returns recent policy versions (newest first).

### POST `/api/policy/version`

Creates a new policy version.

Required payload:

```json
{
  "mode": "enforce",
  "allowPatterns": ["^ls\\s"],
  "denyPatterns": ["rm\\s+-rf"]
}
```

### GET `/api/forensics/export`

Exports persisted AI events, optional `since` query in unix milliseconds.

### GET `/api/forensics/audit-events`

Reads and parses `audit.log` for `EXECVE` entries:

```json
{
  "available": true,
  "events": [
    {
      "source": "auditd",
      "timestamp": 1710000000123,
      "command": "ls -la",
      "argv": ["ls", "-la"]
    }
  ]
}
```

## CLI

Generate consult share link:

```bash
node ./bin/dashmon.js share-consult --scope system,docker,incidents --expires 3600 --config /etc/dashmon/config.json
```

View active policy:

```bash
node ./bin/dashmon.js policy-show --config /etc/dashmon/config.json
```

Create new policy version:

```bash
node ./bin/dashmon.js policy-set --mode enforce --allow '^ls\\s' --deny 'rm\\s+-rf' --config /etc/dashmon/config.json
```

## Security Notes

- Signed consult tokens are HMAC-validated and expiration-enforced.
- Scope claims are applied to API and websocket payloads.
- High/critical actions default to block until explicit approval.
- Forensics and policy APIs are restricted to operator role.

## Architecture

```mermaid
flowchart LR
  A[AI Agent] --> B[/api/ai/events]
  B --> C[Risk Policy Engine]
  C --> D[State Timeline + Incidents]
  D --> E[Operator WebSocket]
  D --> F[Consult Scoped WebSocket]
  G[share-consult CLI] --> H[Signed Token]
  H --> F
```
