## ADDED Requirements

### Requirement: Signed consult links
The system MUST issue signed consult links with expiration and widget scope.

#### Scenario: generate signed consult link
- WHEN operator requests a consult link with expiry and scope
- THEN server returns a signed token and URL
- AND token includes expiry and scope claims

#### Scenario: reject expired link
- WHEN consult request uses expired signature
- THEN server returns 401 unauthorized
- AND no telemetry payload is returned

### Requirement: Scope-limited consult payloads
Consult clients MUST only receive telemetry categories included in their scope.

#### Scenario: enforce widget scope
- WHEN consult scope excludes processes and ai timeline
- THEN websocket and API omit those fields
- AND response metadata lists allowed widgets
