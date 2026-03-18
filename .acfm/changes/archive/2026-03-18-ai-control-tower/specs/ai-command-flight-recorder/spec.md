## ADDED Requirements

### Requirement: Capture AI command execution events
The system MUST ingest structured AI execution events and persist a timeline window of
30 days for operator forensics.

#### Scenario: ingest valid command event
- WHEN a client sends a valid AI command event payload
- THEN the event is accepted and assigned a unique id
- AND the event is available via timeline API and websocket stream

#### Scenario: reject invalid event payload
- WHEN a client sends event data without required fields
- THEN the request returns 400 with validation details
- AND no event is persisted

### Requirement: Correlate command context
Each command event MUST include correlation metadata to trace who executed what and why.

#### Scenario: correlation metadata required
- WHEN an event is ingested
- THEN payload contains runId, actor, command, cwd, and timestamp
- AND optional fields are normalized to safe defaults
