# Error Handling & Recovery (Beads)

## Purpose
This document captures Beads error-handling patterns (A/B/C), how to choose among them, and how to recover from common operational failures and troubleshooting scenarios. [references/beads/docs/ERROR_HANDLING.md:1-133] [references/beads/docs/TROUBLESHOOTING.md:1-121]

## Flow
- Use the decision flow: determine if an error occurred, then select Pattern A for fatal core failures, Pattern B for optional/auxiliary operations, or Pattern C for cleanup/best-effort steps. [references/beads/docs/ERROR_HANDLING.md:97-133]
- Pattern A exits immediately with error output; Pattern B warns and continues; Pattern C silently ignores cleanup failures. [references/beads/docs/ERROR_HANDLING.md:11-87]
- Sandbox recovery flow for stuck environments: try sandbox mode, then force import, then allow-stale as an emergency, and sync when outside the sandbox. [references/beads/docs/TROUBLESHOOTING.md:739-845]

## Data
- Pattern A writes `Error:` to stderr and returns exit code 1; Pattern B writes `Warning:` to stderr; Pattern C produces no user output. [references/beads/docs/ERROR_HANDLING.md:27-87]
- Debugging data is emitted via environment-variable controlled logs, mostly on stderr, with specific subsystems for RPC, sync, routing, and freshness. [references/beads/docs/TROUBLESHOOTING.md:17-121]
- Recovery and troubleshooting actions frequently operate on `.beads` SQLite/JSONL data (import/export, lock files, database files). [references/beads/docs/TROUBLESHOOTING.md:233-274]

## Style / UI
### Not observed
- The sources do not define UI/UX presentation rules beyond error/warning prefixes; no broader UI style guidance is provided in these documents. [references/beads/docs/ERROR_HANDLING.md:27-87] [references/beads/docs/TROUBLESHOOTING.md:1-121]

## Class / Function Structure
### Not observed
- No class or function structure is described; the sources focus on behavioral patterns and command guidance rather than API surface details. [references/beads/docs/ERROR_HANDLING.md:1-373] [references/beads/docs/TROUBLESHOOTING.md:1-121]

## File Structure
### Not observed
- The documents do not describe repository directory layout or module boundaries, aside from referencing file paths for examples. [references/beads/docs/ERROR_HANDLING.md:33-73] [references/beads/docs/TROUBLESHOOTING.md:1-121]

## Strengths
- Clear, consistent A/B/C pattern taxonomy with decision flow and example scenarios improves error-handling consistency. [references/beads/docs/ERROR_HANDLING.md:7-183]
- Anti-patterns and code review checklist provide concrete guardrails against inconsistent handling. [references/beads/docs/ERROR_HANDLING.md:184-343]
- Troubleshooting guidance includes structured debug flags and example outputs for targeted diagnosis. [references/beads/docs/TROUBLESHOOTING.md:17-121]
- Sandbox-mode recovery guidance provides a stepwise escape hatch for restricted environments. [references/beads/docs/TROUBLESHOOTING.md:739-845]

## Weaknesses
- Pattern A can leave the database/JSONL in a partial state if operations are not transactional. [references/beads/docs/ERROR_HANDLING.md:27-32]
- Under extreme concurrent load, SQLite can produce "database is locked" errors, indicating a scalability limitation. [references/beads/docs/TROUBLESHOOTING.md:235-248]

## Capacity
- High concurrency (100+ simultaneous operations) can trigger SQLite "database is locked" errors; this is a known limitation of the pure Go driver. [references/beads/docs/TROUBLESHOOTING.md:235-248]
- Large databases can slow export/import; mitigations include exporting subsets or using compaction. [references/beads/docs/TROUBLESHOOTING.md:629-674]

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content). [references/analysis/_template.md:60-66]
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence. [references/analysis/_template.md:4-64]

## References
- No external references. [references/analysis/_template.md:67-69]
