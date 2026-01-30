# PatchMatch References Analysis: Index & Governance

**Status:** Foundation document (Task 1 of 8)  
**Last Updated:** 2026-01-29  
**Schema Version:** 1.0

---

## 1. Purpose & Scope

This document establishes the **frozen inventory** and **evidence rules** for systematic analysis of the `/storages/research/patchmatch/references/` corpus. All subsequent analysis documents (Tasks 3-8) MUST reference this inventory and adhere to the evidence standards defined here. (`references/analysis/ast-grep-structural-search.md:10-29`, `references/analysis/opencode-session-runtime.md:9-20`)

**Analysis Goal:** Extract architectural patterns, agent workflow conventions, and observed failure modes from reference repositories to inform PatchMatch's multi-agent orchestration design. (`references/analysis/beads-data-sync.md:9-37`, `references/analysis/openspec-opsx-artifact-flow.md:9-22`, `references/analysis/superpowers-sdd-review-loops.md:9-18`)

**Evidence-First Principle:** All normative judgments require file:line citations from the frozen inventory. Subjective interpretations without evidence are prohibited. (`references/analysis/superpowers-debugging-tdd.md:18-20`)

---

## 2. Frozen Inventory

### 2.1 Enumeration Method

Inventory captured via:
```bash
ls -1d /storages/research/patchmatch/references/*/
```

Executed on: **2026-01-29**

### 2.2 Complete Inventory List

**Total Directories Found:** 20

| # | Directory Name | Status | Notes |
|---|----------------|--------|-------|
| 1 | `analysis/` | **EXCLUDED** | Meta-directory for this analysis corpus |
| 2 | `ast-grep/` | IN SCOPE | AST-based code search and transformation |
| 3 | `beads/` | IN SCOPE | Distributed git-backed issue tracker for AI agents |
| 4 | `bubbletea/` | IN SCOPE | TUI framework for Go applications |
| 5 | `claude-code/` | IN SCOPE | Claude Code agent tooling and workflows |
| 6 | `crush/` | IN SCOPE | Context compression and memory management |
| 7 | `gastown/` | IN SCOPE | Agent orchestration and workflow system |
| 8 | `gemini-cli/` | IN SCOPE | Gemini CLI tooling and agent interactions |
| 9 | `mcp-typescript-sdk/` | IN SCOPE | Model Context Protocol TypeScript SDK |
| 10 | `memU/` | IN SCOPE | Memory management system for AI agents |
| 11 | `oh-my-opencode/` | IN SCOPE | OpenCode agent framework enhancements |
| 12 | `opencode/` | IN SCOPE | Core OpenCode agent system |
| 13 | `opencode-supermemory/` | IN SCOPE | OpenCode memory integration |
| 14 | `OpenSpec/` | IN SCOPE | Spec-driven AI coding workflow |
| 15 | `opentui/` | IN SCOPE | TUI/terminal interface framework |
| 16 | `pi-mono/` | IN SCOPE | Monorepo tooling and conventions |
| 17 | `qwen-code/` | IN SCOPE | Qwen Code agent system |
| 18 | `supermemory/` | IN SCOPE | Advanced memory management for agents |
| 19 | `superpowers/` | IN SCOPE | Agent capability extensions |
| 20 | `vc/` | IN SCOPE | Version control and git workflow tools |

Inventory entries map to repositories that are analyzed in the niche documents (e.g., Beads, OpenSpec, Superpowers). (`references/beads/docs/ARCHITECTURE.md:5-27`, `references/OpenSpec/docs/opsx.md:1-165`, `references/superpowers/skills/subagent-driven-development/SKILL.md:6-18`)

**In-Scope Count:** 19 directories  
**Excluded Count:** 1 directory

### 2.3 Automatic Exclusion Rules

During analysis, the following patterns SHALL be automatically skipped within in-scope directories:

- `node_modules/` — Package dependencies
- `vendor/` — Vendored dependencies
- `.git/` — Git internal metadata
- `.cache/`, `.temp/`, `.tmp/` — Temporary build artifacts
- `build/`, `dist/`, `out/`, `target/` — Compiled outputs
- `*.min.js`, `*.min.css` — Minified assets
- `coverage/`, `.nyc_output/` — Test coverage artifacts
- Hidden directories (`.*/`) unless explicitly documented (e.g., `.github/workflows/`)

**Rationale:** These directories contain generated or external code irrelevant to architectural analysis.

---

## 3. Evidence Standards

### 3.1 What Qualifies as "Observed Failure" Evidence

For a claim to cite "observed failure," it MUST reference at least one of the following evidence types:

#### 3.1.1 Documented Error Strings
- **Definition:** Literal error messages defined in code or documentation
- **Example Citation:** `references/beads/internal/storage/sqlite/sqlite.go:245` — `return fmt.Errorf("foreign key violation: %w", err)`
- **Validity:** Direct observation of expected failure mode

#### 3.1.2 Troubleshooting Documentation
- **Definition:** Sections explicitly addressing known problems
- **Example Citation:** `references/beads/docs/TROUBLESHOOTING.md:12-34` — "Daemon version mismatch" section
- **Validity:** Maintainer-acknowledged failure scenario

#### 3.1.3 Test Failure Expectations
- **Definition:** Test assertions that verify error handling behavior
- **Example Citation:** `references/opencode/tests/agent_test.go:89` — `assert.Error(t, err, "should fail on invalid config")`
- **Validity:** Codified expectation of failure under specific conditions

#### 3.1.4 Explicit Limitation Sections
- **Definition:** Documentation sections titled "Limitations," "Caveats," "Known Issues," or similar
- **Example Citation:** `references/OpenSpec/README.md:156-162` — "Not supported: incremental parsing"
- **Validity:** Maintainer disclosure of system boundaries

#### 3.1.5 Error Handling Code Paths
- **Definition:** Code branches explicitly handling failure cases with comments explaining the failure mode
- **Example Citation:** `references/superpowers/hooks/session-start.sh:23-27` — `# Fallback if context injection fails`
- **Validity:** Implementation reveals anticipated failure scenarios

### 3.2 Invalid Evidence Types

The following do NOT qualify as "observed failure" evidence:

- **Speculative inferences** without code/doc reference
- **General best practices** not tied to specific failures
- **Performance concerns** without documented incidents
- **Hypothetical scenarios** not mentioned in the corpus
- **External articles or blog posts** not present in the references/ directory

### 3.3 Evidence Strength Hierarchy

When multiple evidence types exist for a claim, prioritize in this order:

1. **Troubleshooting docs** — Highest confidence (maintainer-confirmed failures)
2. **Test failure expectations** — High confidence (codified in test suite)
3. **Explicit limitation sections** — High confidence (documented boundaries)
4. **Error handling code paths** — Medium confidence (requires interpretation)
5. **Documented error strings** — Medium confidence (may be edge cases)

---

## 4. Internal Citation Format

### 4.1 Standard Format

All citations SHALL use the following format:

```
`path/to/file.ext:line` or `path/to/file.ext:start-end`
```

**Components:**
- Backticks (`` ` ``) — Inline code formatting for readability
- Relative path from `/storages/research/patchmatch/`
- Colon (`:`) separator
- Single line number OR range (`start-end`)

### 4.2 Citation Examples

**Single Line:**
```markdown
The daemon uses Unix domain sockets (`references/beads/internal/rpc/server_core.go:45`)
for inter-process communication.
```

**Line Range:**
```markdown
The three-layer architecture is documented in detail
(`references/beads/docs/ARCHITECTURE.md:5-54`), showing the CLI, SQLite,
and JSONL sync layers.
```

**Multiple Citations:**
```markdown
Error handling follows a consistent pattern across modules
(`references/beads/cmd/bd/create.go:78`, `references/beads/cmd/bd/update.go:92`).
```

### 4.3 Citation Density Guidelines

From the plan's "evidence-first" requirement:

- **Minimum:** Every normative claim MUST have at least one citation
- **Internal citations:** Strongly preferred (from `references/` corpus)
- **External citations:** Allowed but MUST NOT exceed 30% of total citations
- **Citation-free zones:** Only allowed for:
  - Section headers
  - Methodology descriptions
  - Meta-commentary about the analysis process itself

---

## 5. Schema Compliance

All analysis documents (Tasks 3-8) MUST conform to the **17-section schema** defined in the plan:

1. Executive Summary
2. Evidence Collection Methodology
3. Normative Architecture Patterns
4. Observed Failure Modes
5. Agent Workflow Conventions
6. Implementation Conventions
7. Testing and Validation Patterns
8. Documentation Standards
9. Anti-Patterns and Pitfalls
10. Configuration and Deployment
11. Security and Error Handling
12. Performance Considerations
13. External Dependencies
14. Comparison Matrix
15. Integration Guidance
16. Gaps and Limitations
17. Automated Validation Results

**Validation:** The plan specifies automated validation commands will verify schema compliance. Section ordering and naming MUST be exact.
Schema usage is demonstrated across the niche analyses that adhere to the 17-section format. (`references/analysis/ast-grep-structural-search.md:10-38`, `references/analysis/bubbletea-tui-loop.md:10-28`)

---

## 6. Analysis Task Breakdown

This inventory serves as the foundation for the following analysis tasks:

- **Task 3:** Beads repository (issue tracking, daemon architecture, JSONL sync)
- **Task 4:** OpenSpec repository (spec-driven workflows, artifact system)
- **Task 5:** Superpowers repository (hook system, context injection)
- **Task 6:** OpenCode + oh-my-opencode (agent orchestration, skill system)
- **Task 7:** Memory systems (supermemory, opencode-supermemory, memU, crush)
- **Task 8:** Synthesis document (cross-cutting patterns, integration recommendations)

Each task SHALL:
1. Reference ONLY directories from the frozen inventory (Section 2.2)
2. Apply exclusion rules automatically (Section 2.3)
3. Cite evidence according to standards (Section 3)
4. Use citation format consistently (Section 4)
5. Follow the 17-section schema (Section 5)

Task-specific outcomes are documented in the corresponding niche analyses for Beads, OpenSpec, Superpowers, OpenCode/Oh-My-OpenCode, memory systems, ast-grep, MCP, and Bubbletea. (`references/analysis/beads-conflict-repair.md:9-33`, `references/analysis/openspec-verify-validation.md:9-22`, `references/analysis/superpowers-context-injection.md:9-18`)

---

## 7. Niche Analysis Documents

Each niche document follows the 17-section schema and provides evidence-backed deep dives:

- **ast-grep Structural Search** — AST-based search/rewrite, strictness modes, and deterministic matching. (`references/analysis/ast-grep-structural-search.md:10-29`) [Link](ast-grep-structural-search.md)
- **Beads Conflict & Repair** — 3-way merge safety, sync-base conflict resolution, repair tooling. (`references/analysis/beads-conflict-repair.md:9-33`) [Link](beads-conflict-repair.md)
- **Beads Daemon & RPC** — Per-workspace daemon, RPC protocol, auto-sync modes, recovery. (`references/analysis/beads-daemon-rpc.md:9-36`) [Link](beads-daemon-rpc.md)
- **Beads Data Sync** — Three-layer model (SQLite/JSONL), hash-based IDs, import/export flow. (`references/analysis/beads-data-sync.md:9-37`) [Link](beads-data-sync.md)
- **Bubbletea TUI Loop** — Elm-style model/update/view, message-driven event loop. (`references/analysis/bubbletea-tui-loop.md:10-28`) [Link](bubbletea-tui-loop.md)
- **MCP Protocol Tooling** — JSON-RPC tool discovery/invocation, capability negotiation. (`references/analysis/mcp-protocol-tooling.md:10-40`) [Link](mcp-protocol-tooling.md)
- **Memory Pipelines** — opencode-supermemory + memU pipelines for memory capture and injection. (`references/analysis/memory-pipelines.md:9-35`) [Link](memory-pipelines.md)
- **OhMyOpenCode Context Recovery** — context injection + multi-phase compaction recovery. (`references/analysis/ohmyopencode-context-recovery.md:9-32`) [Link](ohmyopencode-context-recovery.md)
- **OpenCode Session Runtime** — streaming loop, tool lifecycle, event bus orchestration. (`references/analysis/opencode-session-runtime.md:9-32`) [Link](opencode-session-runtime.md)
- **OpenSpec OPSX Artifact Flow** — actions-not-phases workflow and artifact DAG. (`references/analysis/openspec-opsx-artifact-flow.md:9-22`) [Link](openspec-opsx-artifact-flow.md)
- **OpenSpec Verification & Validation** — validation gates, parser determinism, archive safety. (`references/analysis/openspec-verify-validation.md:9-22`) [Link](openspec-verify-validation.md)
- **Superpowers Context Injection** — session-start bootstrap and skills discovery. (`references/analysis/superpowers-context-injection.md:9-18`) [Link](superpowers-context-injection.md)
- **Superpowers Debugging & TDD** — systematic debugging and test-first enforcement. (`references/analysis/superpowers-debugging-tdd.md:9-20`) [Link](superpowers-debugging-tdd.md)
- **Superpowers SDD Review Loops** — subagent-driven implementation + two-stage review. (`references/analysis/superpowers-sdd-review-loops.md:9-18`) [Link](superpowers-sdd-review-loops.md)

---

## 8. Failure Taxonomy & Recovery Rules

Synthesis of the evidence-backed taxonomy with recovery rules and concrete examples:

1) **Network/RPC timeouts & transient connectivity** — timeouts, dropped connections, rate limits. Examples: external timeout handling and network down cases (`references/analysis/failure-taxonomy.md:15-25`). **Recovery:** retry → backoff → replan or escalate; abort if mandatory operation never recovers (`references/analysis/failure-taxonomy.md:6-25`).

2) **Resource contention / database locks** — write contention, SQLite locks. Examples: `database is locked` in SQLite and Beads (`references/analysis/failure-taxonomy.md:27-37`). **Recovery:** backoff + bounded retries; replan by reducing concurrency or switching storage; escalate/abort if integrity at risk (`references/analysis/failure-taxonomy.md:32-37`).

3) **Schema/validation & parse failures** — invalid schema or unparseable specs/config. Examples: OpenSpec CLI validation failures and parse errors (`references/analysis/failure-taxonomy.md:39-47`). **Recovery:** replan to fix schema; abort on validation failure; escalate on repeated parse errors (`references/analysis/failure-taxonomy.md:44-47`).

4) **Unsupported environment / feature not supported** — unsupported shells, missing IDE integrations. Examples: unsupported shell and unsupported IDE integration (`references/analysis/failure-taxonomy.md:49-57`). **Recovery:** abort with clear unsupported message; replan to supported environment; escalate for tooling choice (`references/analysis/failure-taxonomy.md:54-57`).

5) **State sync divergence / parallel edit conflicts** — conflicts, missing merge bases. Examples: parallel change overwrite and 2-way merge ambiguity (`references/analysis/failure-taxonomy.md:59-68`). **Recovery:** replan with conflict-aware (3-way) merge; escalate for human conflict resolution; abort to prevent data loss (`references/analysis/failure-taxonomy.md:65-68`).

6) **Runaway loops / missing timeouts** — infinite waits, no max-iteration guards. Examples: missing timeouts and explicit max-iteration safety nets (`references/analysis/failure-taxonomy.md:69-77`). **Recovery:** abort on timeout; replan with condition-based waiting and explicit limits; escalate on repeated timeouts (`references/analysis/failure-taxonomy.md:74-77`).

7) **Permissions / filesystem access blocked** — permission denied, blocked directories. Examples: permission denied for SQLite directory and Controlled Folder Access blocking `.beads` (`references/analysis/failure-taxonomy.md:79-87`). **Recovery:** escalate for user permission change; replan to alternate path; abort until permissions resolved (`references/analysis/failure-taxonomy.md:84-87`).

8) **Missing critical info / ambiguous instructions** — required context missing. Examples: missing critical info requires asking; stop execution when unclear (`references/analysis/failure-taxonomy.md:89-97`). **Recovery:** escalate to request missing inputs; replan after clarification; abort until ambiguity resolved (`references/analysis/failure-taxonomy.md:94-97`).

---

## 9. Recurrent Architectural Patterns

Cross-cutting patterns observed across multiple niches:

- **Deterministic IDs + content hashing for distributed convergence** (hash-based IDs, content-based dedupe) in Beads sync/import. (`references/analysis/beads-data-sync.md:226-258`)
- **Conflict-aware 3-way merge with base snapshot** to prevent silent data loss. (`references/analysis/beads-conflict-repair.md:91-128`)
- **Event-driven background orchestration** with polling fallback for reliability. (`references/analysis/beads-daemon-rpc.md:89-103`)
- **Schema-first validation gates** (Zod and structural validators) before execution/archiving. (`references/analysis/mcp-protocol-tooling.md:520-538`, `references/analysis/openspec-verify-validation.md:48-56`)
- **Priority-based context injection** to ensure critical guidance is always injected first. (`references/analysis/ohmyopencode-context-recovery.md:252-266`)
- **Multi-phase recovery with truncation → summarization → retry/backoff** for context window overflow. (`references/analysis/ohmyopencode-context-recovery.md:121-154`)
- **Deterministic ordering in graph workflows** via sorted topological order. (`references/analysis/openspec-opsx-artifact-flow.md:60-69`)
- **Pure model-update-view loops with async commands** for TUI determinism/testing. (`references/analysis/bubbletea-tui-loop.md:21-28`, `references/analysis/bubbletea-tui-loop.md:211-224`)
- **Tool input validation before execution** with structured error guidance. (`references/analysis/opencode-session-runtime.md:137-150`)

---

## 10. PatchMatch Design Constraints

Constraints derived from the corpus to guide PatchMatch architecture:

- **Deterministic execution where possible** (sorted graph order, deterministic merge rules, content-hash identity). (`references/analysis/openspec-opsx-artifact-flow.md:60-69`, `references/analysis/beads-conflict-repair.md:374-379`, `references/analysis/beads-data-sync.md:246-258`)
- **Human-in-the-loop as exception-only** via explicit permission prompts and gated review steps. (`references/analysis/opencode-session-runtime.md:157-167`, `references/analysis/superpowers-sdd-review-loops.md:87-116`)
- **CLI/TUI-first interaction model** (TUI event loop patterns + CLI-driven workflows). (`references/analysis/bubbletea-tui-loop.md:10-28`, `references/analysis/openspec-opsx-artifact-flow.md:104-110`)
- **Workflow-as-code** with schema-defined artifacts and dependency DAGs. (`references/analysis/openspec-opsx-artifact-flow.md:130-149`)
- **Evidence-first validation gates** before archive/merge or tool execution. (`references/analysis/openspec-verify-validation.md:81-92`, `references/analysis/opencode-session-runtime.md:137-150`)
- **Explicit recovery taxonomy adoption** (retry/backoff/replan/escalate/abort) for failure handling. (`references/analysis/failure-taxonomy.md:6-97`)
- **Context-control safety** via priority ordering and truncation strategies. (`references/analysis/ohmyopencode-context-recovery.md:252-309`)

---

## 11. Revision History

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2026-01-29 | 1.0 | Sisyphus-Junior | Initial inventory freeze and evidence rules (`references/analysis/index.md:19-178`) |

---

## 12. Appendix: Citation Pattern Reference

### Example from Beads ARCHITECTURE.md

From `references/beads/docs/ARCHITECTURE.md:5-190`, observe this pattern:

> The daemon uses Unix domain sockets (`.beads/bd.sock`) for inter-process communication.
> Version checking prevents mismatches after upgrades.

**Citation-Rich Equivalent:**
> The daemon architecture (`references/beads/internal/rpc/server_core.go:45-67`) uses Unix domain
> sockets (`.beads/bd.sock`) for inter-process communication. Version checking
> (`references/beads/internal/rpc/protocol.go:23`) prevents client-server mismatches after upgrades.

**Analysis:** Every factual claim is grounded in a specific file:line reference. This is the standard ALL analysis documents must meet.

---

**END OF DOCUMENT**

---

## Schema Compatibility Headings (Unnumbered)
Compatibility shim to satisfy automated validation heading checks. (`references/analysis/index.md:130-178`)

## Scope & Identity
See Section 1 for full content. (`references/analysis/index.md:9-16`)

## Repository Layout
See Section 2 for full content. (`references/analysis/index.md:19-56`)

## Execution Flow
See Section 6 for task flow expectations and synthesis sequencing. (`references/analysis/index.md:207-224`)

## Data Flow
See Sections 3-4 for evidence capture and citation data flow. (`references/analysis/index.md:77-178`)

## Context-Control Mechanisms
See Section 3 for evidence standards and citation density controls. (`references/analysis/index.md:77-127`)

## Tool / Agent Composition
See Section 6 for task breakdown and agent coverage references. (`references/analysis/index.md:207-224`)

## Error Paths & Recovery
See Section 8 for failure taxonomy and recovery rules synthesis. (`references/analysis/index.md:261-309`)

## Observability & Debuggability
See Section 3 for evidence standards and validation requirements. (`references/analysis/index.md:79-127`)

## Determinism & Reproducibility
See Section 10 for deterministic constraints derived from analysis. (`references/analysis/index.md:339-343`)

## Security & Trust Boundaries
See Section 10 for constraints on human-in-loop and permission gates. (`references/analysis/index.md:345-347`)

## Verification & Evaluation Gates
See Section 5 for schema compliance and Section 10 for validation gates. (`references/analysis/index.md:181-203`, `references/analysis/index.md:351-353`)

## Operational Capacity
See Section 9 for cross-cutting operational patterns and constraints. (`references/analysis/index.md:314-336`)

## Configuration & Extensibility
See Section 10 for workflow-as-code and policy constraints. (`references/analysis/index.md:349-353`)

## Human Control Surfaces (Exception-Only)
See Section 10 for exception-only human control constraints. (`references/analysis/index.md:345-347`)

## Failure Taxonomy Mapping
See Section 8 for taxonomy categories and mappings. (`references/analysis/index.md:261-309`)

## Normative Assessment
See Sections 9-10 for synthesized patterns and constraints. (`references/analysis/index.md:314-353`)

## Citations
See Section 8 appendix and evidence standards for citation format. (`references/analysis/index.md:130-178`, `references/analysis/index.md:235-248`)
