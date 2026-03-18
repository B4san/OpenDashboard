## ADDED Requirements

### Requirement: Risk scoring and policy evaluation
The system MUST classify command risk as low, medium, high, or critical using
deterministic rule checks.

#### Scenario: high-risk command classification
- WHEN an event contains a dangerous command pattern (for example `rm -rf`, `curl|bash`)
- THEN risk level is set to high or critical
- AND decision metadata includes matched policy rule ids

### Requirement: Block and approval workflow
The default policy MUST block high/critical actions until explicit approval.

#### Scenario: blocked event decision
- WHEN risk level is high or critical and no approval exists
- THEN decision is `blocked`
- AND timeline shows `requiresApproval: true`

#### Scenario: approved execution
- WHEN an approval token for the run and command hash is present
- THEN decision is `approved`
- AND action appears in timeline as allowed
