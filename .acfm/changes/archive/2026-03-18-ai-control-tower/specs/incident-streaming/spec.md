## ADDED Requirements

### Requirement: Real-time incident stream
The system MUST stream AI security and runtime incidents to operator clients in real time.

#### Scenario: stream new incident to operator
- WHEN a new high or critical AI event is recorded
- THEN operator websocket clients receive incident payload within poll cycle
- AND payload includes risk level and mitigation status

### Requirement: Read-only consult incident visibility
Consult clients MUST receive sanitized incident summaries without privileged details.

#### Scenario: consult receives redacted incident
- WHEN consult link has incident widget scope
- THEN incident payload omits sensitive command arguments and file paths
- AND includes risk level, category, and timestamp only
