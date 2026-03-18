## Why

Administrators of NAS, VPS, and homelab nodes need a single, local-first monitoring
tool they can install from terminal and operate without cloud dependency. Existing
tools are often fragmented, too heavy, or difficult to share safely with third
parties that only need read-only visibility.

## What Changes

Build a terminal-first monitoring platform that installs with sudo, initializes via
CLI, and launches a local web server with two experiences: a full operator dashboard
and a read-only consult dashboard for sharing real-time status.

## Capabilities

### New Capabilities
- `cli-lifecycle`: install, initialize, configure, and run the monitor service from terminal.
- `host-telemetry`: collect CPU, memory, disk, network, process, and uptime metrics.
- `docker-observability`: inspect container state, resource usage, and runtime metadata.
- `dual-web-experience`: provide operator UI and read-only consult UI with scoped access.
- `realtime-streaming`: push live telemetry updates to browsers with low-latency transport.

### Modified Capabilities
- `<existing-name>`: none; this is a new project.

## Impact

- New Node.js TypeScript codebase with CLI, collector layer, API server, and web frontend.
- Local configuration and auth artifacts under `/etc/dashmon/`.
- Optional systemd integration for persistent service execution.
- Elevated installation flow with root checks and post-install guidance.
