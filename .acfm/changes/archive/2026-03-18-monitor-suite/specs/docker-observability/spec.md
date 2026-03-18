## Capability: docker-observability

### Requirement 1: Container inventory and status
The system MUST discover Docker containers and expose status, image, ports, restart
policy, and uptime for each running and stopped container.

#### Acceptance Criteria
- Given Docker daemon is reachable, when `/api/docker/containers` is called, then
  response returns list of containers with id, name, image, state, status, ports.
- Given Docker daemon is unavailable, when endpoint is called, then response returns
  structured error indicating daemon reachability issue.

### Requirement 2: Container insights
The system MUST provide per-container metrics and metadata describing observed
behavior so operators can understand each container's purpose and runtime health.

#### Acceptance Criteria
- Given a container id, when `/api/docker/containers/:id` is called, then response
  includes cpu, memory, network IO, mounted volumes, and configured command.
- Given consult mode token, when the same endpoint is called, then sensitive fields
  (environment values and secret mounts) are omitted.
