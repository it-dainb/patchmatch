# PatchMatch References Analysis: Index & Governance

**Status:** Foundation document (Task 1 of 8)  
**Last Updated:** 2026-01-29  
**Schema Version:** 1.0

---

## 1. Purpose & Scope

This document establishes the **frozen inventory** and **evidence rules** for systematic analysis of the `/storages/research/patchmatch/references/` corpus. All subsequent analysis documents (Tasks 3-8) MUST reference this inventory and adhere to the evidence standards defined here.

**Analysis Goal:** Extract architectural patterns, agent workflow conventions, and observed failure modes from reference repositories to inform PatchMatch's multi-agent orchestration design.

**Evidence-First Principle:** All normative judgments require file:line citations from the frozen inventory. Subjective interpretations without evidence are prohibited.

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

---

## 7. Revision History

| Date | Version | Author | Changes |
|------|---------|--------|---------|
| 2026-01-29 | 1.0 | Sisyphus-Junior | Initial inventory freeze and evidence rules |

---

## 8. Appendix: Citation Pattern Reference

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
