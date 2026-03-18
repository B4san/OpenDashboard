## Tasks

- [x] Task 1: Add AI event schema validation and ingestion endpoint.
- [x] Task 2: Implement risk policy engine with block/approval decisions.
- [x] Task 3: Extend state manager with AI timeline, incidents, and counters.
- [x] Task 4: Add signed consult link generation and verification.
- [x] Task 5: Add scoped/redacted payload shaping for consult API and websocket.
- [x] Task 6: Add model runtime detection tags for host processes and containers.
- [x] Task 7: Add operator UI panels for AI timeline and risk metrics.
- [x] Task 8: Add consult UI panels for scoped incident summaries.
- [x] Task 9: Add automated tests for AI ingestion, risk blocking, and signed consult links.
- [x] Task 10: Update docs for AI control tower workflow and security model.

## Microtasks

- [x] MT1.1 (`src/ai-events.js`): define payload validator and normalizer.
- [x] MT1.2 (`src/server.js`): add `/api/ai/events` and `/api/ai/timeline` routes.
- [x] MT2.1 (`src/risk-policy.js`): implement deterministic risk rules and decision output.
- [x] MT2.2 (`src/server.js`): wire risk-policy output into ingestion response.
- [x] MT3.1 (`src/state.js`): add aiTimeline, incidents, riskCounters stores.
- [x] MT3.2 (`src/state.js`): add bounded retention helpers for event buffers.
- [x] MT4.1 (`src/share-links.js`): add HMAC signed consult token generation/verification.
- [x] MT4.2 (`src/cli.js`): add `share-consult` command to issue signed links.
- [x] MT5.1 (`src/server.js`): enforce consult scope in API payloads.
- [x] MT5.2 (`src/server.js`): enforce consult scope in websocket payload shaping.
- [x] MT6.1 (`src/collectors/processes.js`): tag model runtime processes.
- [x] MT6.2 (`src/collectors/docker.js`): tag model runtime containers.
- [x] MT7.1 (`web/index.html`): add AI risk and incident UI sections.
- [x] MT7.2 (`web/operator.js`): render timeline events and risk counters.
- [x] MT8.1 (`web/consult.html`): add consult incident summary section.
- [x] MT8.2 (`web/consult.js`): render scoped incident summaries.
- [x] MT9.1 (`test/ai-events.test.js`): validate ingestion and schema behavior.
- [x] MT9.2 (`test/risk-policy.test.js`): test blocking and approval paths.
- [x] MT9.3 (`test/share-links.test.js`): test signed consult link expiry/scope.
- [x] MT10.1 (`README.md`): document AI event ingestion and share-consult command.
- [x] MT10.2 (`docs/ai-control-tower.md`): add architecture and incident workflow docs.
