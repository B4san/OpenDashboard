## Capability: host-telemetry

### Requirement 1: Core system metrics
The system MUST collect CPU, memory, disk, network, and load metrics at fixed
polling intervals and expose them through API and websocket channels.

#### Acceptance Criteria
- Given the service is running, when a client requests `/api/metrics/system`, then
  response includes cpu, memory, disk, network, and load fields.
- Given websocket subscription is active, when next poll cycle completes, then client
  receives updated metric payload.

### Requirement 2: Process visibility
The system MUST enumerate host processes with PID, command name, CPU usage, memory
usage, and owner where permissions allow.

#### Acceptance Criteria
- Given process endpoint is queried, when service has required privileges, then each
  process entry includes pid, name, cpuPercent, memPercent, and user.
- Given process inspection permissions are restricted, when endpoint is queried, then
  response includes accessible process subset and warning metadata.
