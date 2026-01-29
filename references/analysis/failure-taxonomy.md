# Failure Taxonomy + Recovery Mapping (working doc)

## Principles (root-cause first)
- "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST" before applying recovery actions. [references/superpowers/skills/systematic-debugging/SKILL.md:16-20]

## Recovery rule definitions
- **retry**: immediate re-attempt for transient failures.
- **backoff**: delayed retry with increasing intervals and jitter to reduce contention.
- **replan**: invalidate assumptions/inputs and regenerate the approach.
- **escalate**: require human decision or environment change.
- **abort**: fail fast to prevent wasted work or data loss.

## Failure categories (evidence-first)

### 1) Network/RPC timeouts & transient connectivity
**Evidence**
- PaymentError timeout to external API. [references/superpowers/skills/systematic-debugging/test-pressure-1.md:16-19]
- Network down/timeout handled as non-blocking in update check. [references/superpowers/docs/plans/2025-11-22-opencode-support-implementation.md:282-301]

**Recovery mapping**
- **retry**: 1-2 immediate retries on timeout/connection reset.
- **backoff**: exponential backoff with jitter if failures persist.
- **replan**: skip or defer non-critical network checks.
- **escalate**: after N retries or sustained outage.
- **abort**: if the operation is mandatory and connectivity does not recover.

### 2) Resource contention / database locks
**Evidence**
- "database is locked" due to SQLite single-writer constraint. [references/memU/docs/sqlite.md:208-214]
- "database is locked" under extreme concurrent load. [references/beads/docs/TROUBLESHOOTING.md:248-249]

**Recovery mapping**
- **backoff**: add retry delay with jitter to reduce contention.
- **retry**: bounded retries after backoff.
- **replan**: reduce concurrency or switch storage (e.g., Postgres/CGO driver).
- **escalate**: persistent locking in production or high-concurrency environments.
- **abort**: stop write operations if contention persists and risks data integrity.

### 3) Schema/validation & parse failures
**Evidence**
- Validation fails when deltas are missing required headers. [references/OpenSpec/openspec/specs/cli-validate/spec.md:9-15]
- Spec file cannot be parsed. [references/OpenSpec/openspec/specs/cli-view/spec.md:81-82]

**Recovery mapping**
- **replan**: fix schema/section structure and rerun validation.
- **abort**: halt pipeline on validation failure to avoid invalid output.
- **escalate**: if parse errors are unclear or repeat after fixes.

### 4) Unsupported environment / feature not supported
**Evidence**
- Unsupported shell throws explicit error. [references/OpenSpec/openspec/specs/cli-completion/spec.md:91-94]
- IDE integration not supported in current environment. [references/qwen-code/docs/users/ide-integration/ide-integration.md:136-140]

**Recovery mapping**
- **abort**: fail fast with clear unsupported message.
- **replan**: move to a supported environment or alternate workflow.
- **escalate**: human decision required to select tooling/target environment.

### 5) State sync divergence / parallel edit conflicts
**Evidence**
- Parallel changes can silently drop content; no warning on archive. [references/OpenSpec/openspec-parallel-merge-plan.md:5-13]
- 2-way merge cannot disambiguate missing items. [references/beads/docs/SYNC.md:29-33]

**Recovery mapping**
- **replan**: refresh base state and perform conflict-aware merge (3-way).
- **escalate**: human conflict resolution when diverged edits conflict.
- **abort**: block archive/sync when divergence is detected to prevent data loss.

### 6) Runaway loops / missing timeouts
**Evidence**
- No timeout leads to infinite waiting loops. [references/superpowers/skills/systematic-debugging/condition-based-waiting.md:89-90]
- Require max-iterations safety net to prevent infinite loops. [references/claude-code/plugins/ralph-wiggum/README.md:121-125]

**Recovery mapping**
- **abort**: enforce timeout/max-iterations and stop.
- **replan**: add condition-based waiting with explicit timeout.
- **escalate**: repeated timeouts signal deeper defects that need review.

### 7) Permissions / filesystem access blocked
**Evidence**
- Permission denied for SQLite directory. [references/memU/docs/sqlite.md:216-218]
- Controlled Folder Access blocks creation of `.beads` directory. [references/beads/docs/TROUBLESHOOTING.md:890-899]

**Recovery mapping**
- **escalate**: user must adjust permissions/whitelist.
- **replan**: relocate data directory or change runtime context.
- **abort**: stop until permissions are resolved (retry/backoff ineffective).

### 8) Missing critical info / ambiguous instructions
**Evidence**
- Missing critical info requires asking before proceeding. [references/oh-my-opencode/sisyphus-prompt.md:101-108]
- Stop execution when instruction is unclear. [references/superpowers/skills/executing-plans/SKILL.md:54-58]

**Recovery mapping**
- **escalate**: ask for missing file/error/context.
- **replan**: update plan after clarification.
- **abort**: pause execution until ambiguity is resolved.
