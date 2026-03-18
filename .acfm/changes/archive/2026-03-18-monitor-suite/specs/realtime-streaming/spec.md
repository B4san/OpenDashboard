## Capability: realtime-streaming

### Requirement 1: Low-latency updates
The system MUST stream telemetry updates to connected web clients with end-to-end
latency target under 2 seconds for standard host metrics.

#### Acceptance Criteria
- Given active websocket client, when new telemetry sample is collected, then client
  receives update within 2 seconds in normal conditions.
- Given no clients connected, when polling continues, then server avoids unnecessary
  broadcast serialization work.

### Requirement 2: Role-aware channels
The system MUST enforce role-based filtering so consult clients receive only approved
read-only channels.

#### Acceptance Criteria
- Given operator session, when subscribing to channels, then operator receives all
  permitted telemetry channels.
- Given consult session, when subscribing to privileged channel, then subscription is
  denied and logged.
