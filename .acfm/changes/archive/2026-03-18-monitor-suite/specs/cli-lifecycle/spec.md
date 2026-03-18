## Capability: cli-lifecycle

### Requirement 1: Install with elevated privileges
The system MUST provide a CLI install command that verifies root privileges and
creates required runtime directories and configuration under `/etc/dashmon/`.

#### Acceptance Criteria
- Given a non-root shell, when `dashmon install` runs, then installation fails with
  a clear message indicating sudo is required.
- Given a root shell, when `dashmon install` runs, then `/etc/dashmon/config.json`
  and `/var/lib/dashmon/` are created with restrictive permissions.

### Requirement 2: Initialization workflow
The system MUST provide `dashmon init` to generate runtime tokens and default
settings for operator and consult access.

#### Acceptance Criteria
- Given no existing config, when `dashmon init` runs, then a config is written with
  generated operator and consult tokens.
- Given existing config, when `dashmon init` runs without force, then command exits
  without destructive overwrite.

### Requirement 3: Local web server startup
The system MUST provide `dashmon start` to launch the local monitoring server.

#### Acceptance Criteria
- Given valid config, when `dashmon start` runs, then HTTP server starts and serves
  UI routes.
- Given invalid config path, when `dashmon start` runs, then command fails with
  actionable error details.
