# Project Index

## Overview

This repository is initialized for an AC Framework spec-driven project. The active
workstream is a terminal-installed monitoring platform that runs a local web server
and exposes two web experiences:

1. Full Web UI for operators (read/write operations with privileged monitoring).
2. Web Consult mode for read-only real-time sharing.

## Current Structure

- `.acfm/config.yaml`: schema selection and workflow config.
- `.acfm/changes/`: active change artifacts.
- `.acfm/specs/`: canonical specs (currently empty).
- `.opencode/skills/`: local skill library.
- `.specify/memory/constitution.md`: governance principles.
- `src/`: CLI, auth, config, server, and telemetry collectors.
- `web/`: operator and consult static web clients.
- `test/`: node test coverage for CLI, auth, and server access rules.
- `README.md`: install and usage documentation.

## Active Change

- Name: `ai-control-tower`
- Schema: `spec-driven`
- Status: implementation complete, ready for archive.

## Initial Domain Map

- **CLI Domain**: installer, init command, runtime command, service management.
- **Collector Domain**: host metrics, process inspection, Docker inspection.
- **Backend Domain**: local API server, auth and RBAC, websocket streaming.
- **Frontend Domain**: operator dashboard and consult dashboard.
- **Security Domain**: sudo install boundaries, least privilege runtime, read-only
  sharing permissions.
- **AI Control Domain**: command event ingestion, risk policy decisions, incident stream,
  signed consult sharing.

## Technology Direction (Initial)

- Runtime: Node.js + TypeScript
- API: Fastify + WebSocket streams
- Frontend: React + Vite
- Host metrics: systeminformation
- Process stats: ps-list and native OS adapters
- Docker metrics: dockerode (daemon socket with strict read-only mode for consult)
- Storage: SQLite for local configuration, users, sessions, and dashboard presets

## Implemented Direction (MVP)

- Runtime: Node.js (ESM JavaScript)
- API: Fastify + `@fastify/websocket`
- Frontend: static HTML/CSS/JS dashboards
- Host metrics: native OS module sampling
- Process stats: `ps` command adapter
- Docker stats: `docker ps` adapter
- Auth: hashed bearer tokens for operator and consult roles
- AI monitoring: event timeline, deterministic risk policy, approval flow,
  signed scoped consult sharing

## Exploration Notes

- The product must be installable with sudo to collect complete host visibility.
- Runtime should drop privileges where possible after startup.
- Two web endpoints are needed:
  - `/` full operator UI
  - `/consult` read-only dashboard
- A share link model should permit read-only access with scoped widgets.

## Open Questions

- Supported distros and init systems for service registration.
- Authentication strategy for local-first deployments.
- How to securely expose consult mode beyond localhost.

## Sync Status

- Documentation refreshed after MVP implementation.
- Architecture notes now reflect actual implementation stack.
- AI control tower docs added under `docs/ai-control-tower.md`.
