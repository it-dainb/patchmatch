# Testing Verification Analysis

## Purpose
This analysis documents the OpenCode app e2e smoke testing scope and the Beads testing philosophy to clarify what the smoke suite validates and how Beads prioritizes test tiers and coverage. `references/opencode/specs/08-app-e2e-smoke-suite.md:3-43` `references/beads/docs/TESTING_PHILOSOPHY.md:1-64`

### Not observed
- No explicit stakeholder personas or success metrics beyond test scope and philosophy framing are defined. `references/opencode/specs/08-app-e2e-smoke-suite.md:3-67` `references/beads/docs/TESTING_PHILOSOPHY.md:1-74`

## Flow
OpenCode smoke tests are structured as explicit UI flows (open dialogs, type commands, assert UI state, close) for settings, prompt slash commands, @mentions, model selection, file viewer, and terminal creation, with step-by-step sequences and acceptance criteria per test. `references/opencode/specs/08-app-e2e-smoke-suite.md:11-211`

Beads organizes testing by pyramid tiers (fast unit tests on every save, integration on pre-push/PR, and e2e/smoke on merge/deploy), while its testing guide emphasizes running tests via the shared script and targeting specific tests to reduce compilation overhead. `references/beads/docs/TESTING_PHILOSOPHY.md:5-53` `references/beads/docs/TESTING.md:14-93`

### Not observed
- No explicit end-to-end flow diagrams or sequence charts are provided beyond the written steps. `references/opencode/specs/08-app-e2e-smoke-suite.md:11-211` `references/beads/docs/TESTING_PHILOSOPHY.md:5-53`

## Data
OpenCode smoke tests use deterministic inputs like explicit file paths (`packages/app/package.json`), data attributes for prompt file pills, and stable selectors (roles and `[data-component]`) to assert UI state rather than model output. `references/opencode/specs/08-app-e2e-smoke-suite.md:135-189` `references/opencode/specs/08-app-e2e-smoke-suite.md:215-228`

Beads test execution data includes environment variables for timeouts/verbosity and a skip list (`.test-skip`) that auto-excludes known broken tests, shaping how the test runner filters inputs. `references/beads/docs/TESTING.md:35-68`

### Not observed
- No explicit data transformation pipelines or schemas are described beyond test inputs and assertions. `references/opencode/specs/08-app-e2e-smoke-suite.md:11-232` `references/beads/docs/TESTING.md:14-113`

## Style / UI
The OpenCode smoke suite focuses on UI elements like dialogs, tabs, prompt editor interactions, file viewer rendering, and terminal panes, with guidance to prefer role-based and stable data-attribute selectors for UI stability. `references/opencode/specs/08-app-e2e-smoke-suite.md:5-103` `references/opencode/specs/08-app-e2e-smoke-suite.md:176-228`

### Not observed
- No explicit tone or presentation style guidelines are provided beyond UI interaction and selector stability guidance. `references/opencode/specs/08-app-e2e-smoke-suite.md:91-109` `references/opencode/specs/08-app-e2e-smoke-suite.md:215-232`

## Class / Function Structure
OpenCode’s smoke plan references shared e2e fixtures/utilities (e.g., `fixtures.ts`, `utils.ts`) that supply helpers like `gotoSession`, `modKey`, and selectors, indicating a shared helper layer for test functions. `references/opencode/specs/08-app-e2e-smoke-suite.md:71-77`

### Not observed
- No class definitions or detailed function APIs are specified beyond fixture/util references; the documents focus on test intent and practices. `references/opencode/specs/08-app-e2e-smoke-suite.md:3-77` `references/beads/docs/TESTING_PHILOSOPHY.md:1-64`

## File Structure
OpenCode’s smoke tests are scoped to `packages/app/e2e/` with a proposed spec file layout for each smoke scenario, and shared fixtures/utilities in the same directory. `references/opencode/specs/08-app-e2e-smoke-suite.md:11-87`

Beads test coverage is spread across `cmd/bd/` and internal packages such as `internal/beads/`, `internal/storage/`, and `internal/rpc/`, reflecting a wide test surface area. `references/beads/docs/TESTING.md:125-133`

### Not observed
- No repository-wide test directory map or diagram is included beyond the listed paths. `references/opencode/specs/08-app-e2e-smoke-suite.md:11-87` `references/beads/docs/TESTING.md:125-133`

## Strengths
OpenCode’s smoke suite targets high-signal UI regressions without relying on model output and emphasizes deterministic selectors and isolation to keep tests low-flake and fast. `references/opencode/specs/08-app-e2e-smoke-suite.md:3-43` `references/opencode/specs/08-app-e2e-smoke-suite.md:215-228`

Beads’ philosophy prioritizes fast tests, clear expectations, and non-duplication across tiers, with explicit guidance on what constitutes a “right” test and where to focus effort. `references/beads/docs/TESTING_PHILOSOPHY.md:24-74`

### Not observed
- No quantitative test effectiveness outcomes (e.g., defect detection rates) are reported. `references/opencode/specs/08-app-e2e-smoke-suite.md:3-67` `references/beads/docs/TESTING_PHILOSOPHY.md:56-74`

## Weaknesses
OpenCode’s smoke plan explicitly excludes deeper model behavior, provider auth flows, and certain features like share/MCP/LSP download flows, leaving gaps outside the core shell coverage. `references/opencode/specs/08-app-e2e-smoke-suite.md:46-50`

Beads notes areas needing attention (daemon lifecycle, concurrency stress, boundary validation), indicating acknowledged testing gaps. `references/beads/docs/TESTING_PHILOSOPHY.md:240-246`

### Not observed
- No formal risk register or prioritized defect backlog is documented in these sources. `references/opencode/specs/08-app-e2e-smoke-suite.md:46-67` `references/beads/docs/TESTING_PHILOSOPHY.md:229-247`

## Capacity
OpenCode keeps the smoke suite lightweight (“smoke” not full workflows) and fully parallel to minimize runtime while avoiding time-based waits in favor of visibility checks. `references/opencode/specs/08-app-e2e-smoke-suite.md:42-43` `references/opencode/specs/08-app-e2e-smoke-suite.md:215-228`

Beads reports a ~3 minute test suite with a large compilation overhead and target performance metrics for fast and integration tiers, highlighting runtime constraints. `references/beads/docs/TESTING.md:9-13` `references/beads/docs/TESTING_PHILOSOPHY.md:211-218`

### Not observed
- No explicit scalability limits or hardware requirements for CI runners are specified. `references/opencode/specs/08-app-e2e-smoke-suite.md:215-249` `references/beads/docs/TESTING.md:7-13`

## References
- None.
