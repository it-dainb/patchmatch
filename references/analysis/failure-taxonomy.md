# Failure Taxonomy + Recovery Mapping (working doc)

## Scope & Identity
This document defines the cross-cutting failure taxonomy and recovery mappings used by all analysis documents. The taxonomy is evidence-first and grounded in observed failures from the frozen inventory. (`references/analysis/index.md:9-16`, `references/analysis/index.md:81-127`)

## Repository Layout
Failure evidence is drawn from repositories in the frozen inventory, with citations referencing file:line evidence in those repositories. (`references/analysis/index.md:30-56`, `references/analysis/index.md:60-73`)

## Execution Flow
Failure handling follows a root-cause-first flow: investigate, map to category, and apply recovery rules based on evidence. (`references/analysis/superpowers-debugging-tdd.md:50-90`, `references/analysis/superpowers-debugging-tdd.md:172-190`)

## Data Flow
Evidence is collected as file:line citations and mapped to recovery rules (retry/backoff/replan/escalate/abort). (`references/analysis/index.md:130-178`, `references/analysis/index.md:183-202`)

## Context-Control Mechanisms
Ambiguity or missing information forces escalation before action, preventing speculative fixes. (`references/analysis/ohmyopencode-context-recovery.md:119-154`, `references/analysis/superpowers-debugging-tdd.md:164-168`)

## Tool / Agent Composition
Recovery actions assume toolchains and agents can replan, retry, or escalate to human intervention as exception-only pathways. (`references/analysis/opencode-session-runtime.md:156-167`, `references/analysis/superpowers-sdd-review-loops.md:87-116`)

## Error Paths & Recovery

### Principles (root-cause first)
- "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST" before applying recovery actions. (`references/superpowers/skills/systematic-debugging/SKILL.md:16-20`)

### Recovery rule definitions
- **retry**: immediate re-attempt for transient failures.
- **backoff**: delayed retry with increasing intervals and jitter to reduce contention.
- **replan**: invalidate assumptions/inputs and regenerate the approach.
- **escalate**: require human decision or environment change.
- **abort**: fail fast to prevent wasted work or data loss.

### Failure categories (evidence-first)

1) **Network/RPC timeouts & transient connectivity**
**Evidence**
- PaymentError timeout to external API. (`references/superpowers/skills/systematic-debugging/test-pressure-1.md:16-19`)
- Network down/timeout handled as non-blocking in update check. (`references/superpowers/docs/plans/2025-11-22-opencode-support-implementation.md:282-301`)

**Recovery mapping**
- **retry**: 1-2 immediate retries on timeout/connection reset.
- **backoff**: exponential backoff with jitter if failures persist.
- **replan**: skip or defer non-critical network checks.
- **escalate**: after N retries or sustained outage.
- **abort**: if the operation is mandatory and connectivity does not recover.

2) **Resource contention / database locks**
**Evidence**
- "database is locked" due to SQLite single-writer constraint. (`references/memU/docs/sqlite.md:208-214`)
- "database is locked" under extreme concurrent load. (`references/beads/docs/TROUBLESHOOTING.md:248-249`)

**Recovery mapping**
- **backoff**: add retry delay with jitter to reduce contention.
- **retry**: bounded retries after backoff.
- **replan**: reduce concurrency or switch storage (e.g., Postgres/CGO driver).
- **escalate**: persistent locking in production or high-concurrency environments.
- **abort**: stop write operations if contention persists and risks data integrity.

3) **Schema/validation & parse failures**
**Evidence**
- Validation fails when deltas are missing required headers. (`references/OpenSpec/openspec/specs/cli-validate/spec.md:9-15`)
- Spec file cannot be parsed. (`references/OpenSpec/openspec/specs/cli-view/spec.md:81-82`)

**Recovery mapping**
- **replan**: fix schema/section structure and rerun validation.
- **abort**: halt pipeline on validation failure to avoid invalid output.
- **escalate**: if parse errors are unclear or repeat after fixes.

4) **Unsupported environment / feature not supported**
**Evidence**
- Unsupported shell throws explicit error. (`references/OpenSpec/openspec/specs/cli-completion/spec.md:91-94`)
- IDE integration not supported in current environment. (`references/qwen-code/docs/users/ide-integration/ide-integration.md:136-140`)

**Recovery mapping**
- **abort**: fail fast with clear unsupported message.
- **replan**: move to a supported environment or alternate workflow.
- **escalate**: human decision required to select tooling/target environment.

5) **State sync divergence / parallel edit conflicts**
**Evidence**
- Parallel changes can silently drop content; no warning on archive. (`references/OpenSpec/openspec-parallel-merge-plan.md:5-13`)
- 2-way merge cannot disambiguate missing items. (`references/beads/docs/SYNC.md:29-33`)

**Recovery mapping**
- **replan**: refresh base state and perform conflict-aware merge (3-way).
- **escalate**: human conflict resolution when diverged edits conflict.
- **abort**: block archive/sync when divergence is detected to prevent data loss.

6) **Runaway loops / missing timeouts**
**Evidence**
- No timeout leads to infinite waiting loops. (`references/superpowers/skills/systematic-debugging/condition-based-waiting.md:89-90`)
- Require max-iterations safety net to prevent infinite loops. (`references/claude-code/plugins/ralph-wiggum/README.md:121-125`)

**Recovery mapping**
- **abort**: enforce timeout/max-iterations and stop.
- **replan**: add condition-based waiting with explicit timeout.
- **escalate**: repeated timeouts signal deeper defects that need review.

7) **Permissions / filesystem access blocked**
**Evidence**
- Permission denied for SQLite directory. (`references/memU/docs/sqlite.md:216-218`)
- Controlled Folder Access blocks creation of `.beads` directory. (`references/beads/docs/TROUBLESHOOTING.md:890-899`)

**Recovery mapping**
- **escalate**: user must adjust permissions/whitelist.
- **replan**: relocate data directory or change runtime context.
- **abort**: stop until permissions are resolved (retry/backoff ineffective).

8) **Missing critical info / ambiguous instructions**
**Evidence**
- Missing critical info requires asking before proceeding. (`references/oh-my-opencode/sisyphus-prompt.md:101-108`)
- Stop execution when instruction is unclear. (`references/superpowers/skills/executing-plans/SKILL.md:54-58`)

**Recovery mapping**
- **escalate**: ask for missing file/error/context.
- **replan**: update plan after clarification.
- **abort**: pause execution until ambiguity is resolved.

## Observability & Debuggability
Observed failures are grounded in cited error strings and troubleshooting docs, ensuring traceability. (`references/analysis/index.md:79-107`, `references/analysis/beads-daemon-rpc.md:300-336`)

## Determinism & Reproducibility
Recovery rules specify bounded retries and clear abort conditions to avoid nondeterministic failure handling. (`references/analysis/ohmyopencode-context-recovery.md:455-490`, `references/analysis/opencode-session-runtime.md:280-292`)

## Security & Trust Boundaries
Failure handling must avoid silent data loss and permission bypass; escalate on permissions and conflicting edits. (`references/analysis/ohmyopencode-context-recovery.md:757-781`, `references/analysis/beads-conflict-repair.md:159-166`)

## Verification & Evaluation Gates
Validation and verification gates block archiving or execution when schema/parse errors occur. (`references/analysis/openspec-verify-validation.md:81-92`, `references/analysis/openspec-verify-validation.md:169-189`)

## Operational Capacity
Recovery strategies must scale under load by using bounded retries and backoff for contention. (`references/analysis/beads-data-sync.md:162-171`, `references/analysis/opencode-session-runtime.md:279-292`)

## Configuration & Extensibility
Recovery rules are designed to be policy-driven and reused across niche contexts. (`references/analysis/ohmyopencode-context-recovery.md:999-1010`, `references/analysis/mcp-protocol-tooling.md:1232-1240`)

## Human Control Surfaces (Exception-Only)
Escalation is reserved for missing critical info and conflict resolution; human intervention is exception-only. (`references/analysis/superpowers-sdd-review-loops.md:87-116`)

## Failure Taxonomy Mapping
Each category above maps to concrete evidence and recovery rules, ensuring taxonomy-to-recovery traceability. (`references/analysis/failure-taxonomy.md:15-97`)

## Normative Assessment
Evidence-first failure handling and bounded recovery loops are required to prevent silent data loss and runaway retries. (`references/analysis/superpowers-debugging-tdd.md:192-213`, `references/analysis/ohmyopencode-context-recovery.md:439-485`)

## Citations
Primary references include the taxonomy evidence sources and the evidence standards defined in the index. (`references/analysis/index.md:77-127`, `references/analysis/index.md:130-178`)
