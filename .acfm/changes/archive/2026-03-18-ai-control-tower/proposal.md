## Why

Dashmon needs to evolve from infrastructure monitoring into an AI control tower for
machine-control agents (for example OpenClaw) running on VPS/NAS. Operators need
real-time visibility of which commands an AI executes, what files or services are
impacted, and whether risky actions are blocked or require approval.

## What Changes

Add AI-oriented monitoring primitives: command flight recorder, risk scoring with
policy guardrails, signed read-only consult sharing, and runtime model observability.
Expose these capabilities in API, websocket streams, and dashboard panels.

## Clarifications

- Q: Default mode for high-risk commands? -> A: Block + approval.
- Q: Initial telemetry scope? -> A: Host + Docker.
- Q: Forensic retention window? -> A: 30 days.
- Q: Consult auth model? -> A: Signed expiring links with widget scope.
- Q: MVP instrumentation depth? -> A: Full audit with optional eBPF and fallback tools.

## Capabilities

### New Capabilities
- `ai-command-flight-recorder`: capture and stream AI command execution timeline.
- `risk-policy-guardrails`: classify command risk and enforce block + approval policy.
- `consult-signed-sharing`: issue expiring signed consult links with scoped visibility.
- `ai-model-runtime-observability`: monitor model-related processes on host and Docker.
- `incident-streaming`: realtime event feed for operator and read-only consult views.

### Modified Capabilities
- `dual-web-experience`: add AI activity and risk widgets to operator and consult UI.

## Impact

- Server API adds AI event ingestion/query endpoints and signed consult verification.
- State manager adds AI timeline, risk counters, and model process snapshots.
- CLI adds consult-share generation command.
- Web dashboards add live AI command and risk panels.
- Tests expand for risk engine, share-token verification, and AI event API behavior.
