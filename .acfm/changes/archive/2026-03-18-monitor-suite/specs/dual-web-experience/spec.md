## Capability: dual-web-experience

### Requirement 1: Operator dashboard
The system MUST expose a modern, intuitive operator UI with modules for host
resources, process list, and Docker monitoring controls.

#### Acceptance Criteria
- Given operator auth, when user opens `/`, then dashboard renders cards, trends,
  process table, and Docker panels.
- Given data stream interruption, when websocket disconnects, then UI shows clear
  degraded-state banner and auto-reconnect behavior.

### Requirement 2: Read-only consult dashboard
The system MUST expose a consult UI at `/consult` with read-only permissions and a
limited set of shareable telemetry widgets.

#### Acceptance Criteria
- Given consult token, when user opens `/consult`, then UI renders real-time data and
  blocks any mutating actions.
- Given invalid token, when consult UI or API is accessed, then request is rejected
  with 401 and no internal data leakage.

### Requirement 3: UX quality and accessibility
The interface MUST maintain a modern minimal style, responsive layout, and keyboard
accessible controls for core monitoring interactions.

#### Acceptance Criteria
- Given mobile viewport, when dashboard loads, then layout reflows without horizontal
  overflow and preserves metric readability.
- Given keyboard-only navigation, when user tabs through controls, then visible focus
  states are present and navigation order is logical.
