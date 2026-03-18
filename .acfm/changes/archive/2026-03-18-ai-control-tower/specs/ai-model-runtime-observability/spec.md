## ADDED Requirements

### Requirement: Identify model runtime processes
The system MUST surface likely AI model/runtime processes from host and Docker telemetry.

#### Scenario: host model process detection
- WHEN process collector returns command names containing model runtime keywords
- THEN process entries are tagged with `isModelRuntime: true`
- AND model list endpoint includes these entries

#### Scenario: container model process detection
- WHEN docker containers match model/runtime image patterns
- THEN container entries are tagged with `isModelContainer: true`
- AND dashboard model runtime panel reflects container state
