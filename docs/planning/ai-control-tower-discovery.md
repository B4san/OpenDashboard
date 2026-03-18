# AI Control Tower Discovery Notes

Date: 2026-03-18
Session goal: evolve Dashmon into an AI-oriented real-time machine-control monitor.

## Context Summary

Existing Dashmon provides host/process/docker metrics with operator and consult UI.
Missing capability is deep observability for autonomous AI actions on the machine.

## Brainstorming Questions and Answers

1. High-risk command default mode?
   - Answer: block and require explicit approval.
2. Telemetry scope for MVP?
   - Answer: host + Docker.
3. Forensic retention window?
   - Answer: 30 days.
4. Read-only consult authentication?
   - Answer: signed links with expiration and scope.
5. Instrumentation depth priority?
   - Answer: full audit with optional eBPF and fallback tools.

## Architecture Direction

- Keep local-first architecture.
- Add AI event ingestion API for agent integrations.
- Add risk engine to classify/flag/block dangerous commands.
- Add signed consult links for time-bound read-only sharing.
- Add model-process view for AI workload visibility.

## Constraints

- Security-first defaults.
- No cloud dependency in MVP.
- Backward compatible with current operator/consult token flow.
