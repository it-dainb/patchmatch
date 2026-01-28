# PatchMatch Reference Analysis Plan

## Context

### Original Request
Create PatchMatch, an intelligent multi-agent AI coding system designed to plan, modify, and validate software changes using structured orchestration and real developer tooling. PatchMatch combines autonomous code reasoning with programmatic control over language servers, documentation sources, and external tools to produce reliable, auditable changes across large or multi-repo codebases.

Before implementation, perform a deep analysis of existing tools and agents under `@references/` to inform the new agent design. Save the analysis in `references/analysis/` as multiple markdown files (one deep niche/corner per file) plus an `index.md` that links each doc with a short description. The analysis must be candid and comprehensive, covering flow, data, style/UI/UX, class/function structure, file structure, strengths/weaknesses, purpose, and capacity, with inline file/line citations.

### Interview Summary
**Key Decisions**:
- Include deep analysis of `references/beads/` at the same depth as opencode/oh-my-opencode, with a dedicated **Beads core architecture deep dive** doc.
- Each analysis doc focuses on a single aspect/corner; no numeric scoring/rubric.
- Local-first sourcing; external sources only when local references are insufficient.
- Include markdownlint checks (use default rules if no repo config).
- Add an external survey gate; success criteria confirmed by user.

**Scope Emphases**:
- Beads analysis must prioritize core subsystems (daemon/RPC/sync/state) for deepest coverage; integrations/UI secondary depth.
- Prompt and AST literature must be incorporated with inline citations.
- HITL control is an anti-goal/weakness if present.

### Research Findings (Context Sources)
**Local references**:
- `references/oh-my-opencode/*` (AGENTS/hook/tool/feature knowledge bases; orchestration guide; ultrawork manifesto; sisyphus prompt)
- `references/opencode/*` (README, AGENTS, CONTRIBUTING, SECURITY, specs on cache eviction/e2e smoke/i18n/modularization)
- `references/beads/*` (docs on architecture, internals, sync, routing, config, error handling, exclusive lock, UI philosophy, testing; beads-mcp docs/code/tests; core RPC/metrics/audit structs)

**External research (citations required in analysis)**:
- Prompting:
  - Wei et al., “Chain-of-Thought Prompting Elicits Reasoning in Large Language Models” (2022) https://arxiv.org/pdf/2201.11903
  - Wang et al., “Self-Consistency Improves Chain of Thought Reasoning in Language Models” (2022) https://arxiv.org/abs/2203.11171
  - “A Systematic Survey of Prompt Engineering in Large Language Models” (2024) https://arxiv.org/abs/2402.07927
  - “Instruction-Following Evaluation for Large Language Models (IFEval)” (2023) https://arxiv.org/abs/2311.07911
  - Zhang et al., “Automatic Chain of Thought Prompting in Large Language Models (Auto-CoT)” (2022) https://arxiv.org/abs/2210.03493
  - “Efficient Prompting Methods for Large Language Models: A Survey” (2024) https://arxiv.org/pdf/2404.01077
- AST/structure-aware code modeling:
  - Zeng et al., “Structure-Aware Fill-in-the-Middle Pretraining for Code” (2024) https://arxiv.org/html/2506.00204v1
  - Yuan et al., “AST-T5: Structure-Aware Pretraining for Code Generation and Understanding” (2024) https://openreview.net/forum?id=TS8PXBN6B6
  - Zeng et al., “TreeDiff: AST-Guided Code Generation with Diffusion LLMs” (2025) https://arxiv.org/html/2508.01473v1
  - Pang et al., “GNN-Coder: Boosting Semantic Code Retrieval with Combined GNNs and Transformer” (2025) https://arxiv.org/html/2502.15202v1
  - “cAST: Enhancing Code Retrieval-Augmented Generation with Structural Chunking via Abstract Syntax Tree” (2025) https://aclanthology.org/2025.findings-emnlp.430/
  - “MLCPD: A Unified Multi-Language Code Parsing Dataset with Universal AST Schema” (2025) https://arxiv.org/html/2510.16357v1
  - “IRCoder: Intermediate Representations Make Language Models Robust Multilingual Code Generators” (2024) https://aclanthology.org/2024.acl-long.802/
  - “Tree Transformers are an Ineffective Model of Syntactic Constituency” (2024) https://arxiv.org/abs/2411.16993
  - “Sneaking Syntax into Transformer Language Models with Tree Regularization” (2025) https://aclanthology.org/2025.naacl-long.407.pdf

### Metis Review (Gaps Addressed)
- Locked deliverable list and “single aspect per doc” rule.
- Set defaults for citation format and depth definition.
- Defined external survey gate criteria and markdownlint defaults.
- Explicit guardrails for scope creep and HITL framing.

### Technical Decisions
- **External survey gate criteria** (must be satisfied before finalization):
  1) External survey deliverable exists with consolidated source list and access dates.
  2) Each external source mapped to at least one analysis section with inline citation.
  3) “Gaps & limits” note explicitly states missing external info and rationale.
  4) Final summary confirms no additional external sources are required.
- **External citations precedence**: Local-first applies to all claims **except** the two research-focused docs:
  - `prompt-assembly-composition.md` and `ast-representation-guidance.md` **must** include the listed external citations regardless of local sufficiency.
  - For all other docs, external sources are used **only** when local references are insufficient.
- **Template storage**: `references/analysis/_template.md` (internal working artifact; not part of aspect docs).
- **Citation map storage**: `references/analysis/_citation-map.md` (central mapping table for traceability).
- **Citation map format**: table with columns `doc`, `section`, `claim`, `local refs (path:line)`, `external refs (URL)`, `access date`.
- **Line-range format**: local citations must include `path:lineStart-lineEnd`.
- **Conflict handling**: local references take precedence; if external conflicts, note discrepancy explicitly.
- **Missing-local rule**: if local info is insufficient, record gap and justify external source usage.
- **Missing facet rule**: if a required facet lacks evidence, include a “Not observed” subsection with a citation indicating absence or lack of coverage; do not speculate.
- **Not observed evidence rule**: cite the primary local doc(s) searched and note specific sections/line ranges that lack the facet; if no local doc exists for that aspect, state “No local sources found” and cite the nearest scope doc (e.g., `references/opencode/README.md` or `references/beads/README.md`).
- **Markdownlint**: use repo config if present, otherwise markdownlint-cli2 defaults; inline disables only when unavoidable.
- **Working notes**: store executor notes and depth-parity decisions in `references/analysis/_notes.md`.
- **Lint output**: record markdownlint results in `references/analysis/_lint-report.md`.
- **Index scope**: `index.md` links **only** the aspect docs + `external-survey.md` and `beads-core-architecture-deep-dive.md`. Internal artifacts (`_template.md`, `_notes.md`, `_citation-map.md`, `_lint-report.md`) are **excluded** from the index.
- **Access date format**: use ISO 8601 date (YYYY-MM-DD) in both `external-survey.md` and `_citation-map.md`.

---

## Work Objectives

### Core Objective
Produce a comprehensive, evidence-backed analysis set under `references/analysis/` that synthesizes opencode, oh-my-opencode, and beads references (plus targeted external research) into single-aspect docs with inline citations, culminating in a Beads core architecture deep dive and an index.

### Concrete Deliverables
**Analysis docs (single aspect each):**
- `references/analysis/orchestration-architecture.md`
- `references/analysis/agent-catalog-roles.md`
- `references/analysis/hook-system-lifecycle.md`
- `references/analysis/tooling-and-mcps.md`
- `references/analysis/background-tasks-concurrency.md`
- `references/analysis/context-scoping-control.md` (covers injection mechanics within scoping/control)
- `references/analysis/prompt-assembly-composition.md` (includes prompt research citations)
- `references/analysis/observability-telemetry.md`
- `references/analysis/error-handling-recovery.md`
- `references/analysis/state-management-persistence.md`
- `references/analysis/workflow-commands-ops-loops.md` (ulw/ralph/start-work)
- `references/analysis/ui-tui-ux-surface.md`
- `references/analysis/testing-verification.md` (e2e smoke + TDD rules)
- `references/analysis/performance-scalability.md` (cache eviction, scroll-spy, throttling)
- `references/analysis/configuration-policy.md` (schemas, JSONC, overrides)
- `references/analysis/security-risk-posture.md`
- `references/analysis/file-structure-packaging.md`
- `references/analysis/style-anti-patterns-guardrails.md`
- `references/analysis/ast-representation-guidance.md` (AST research citations)
- `references/analysis/beads-core-architecture-deep-dive.md`
- `references/analysis/external-survey.md` (source list + mapping + gaps/limits)

**Index doc:**
- `references/analysis/index.md` (links to every analysis doc + 1–2 line description)

### Aspect-to-Source Map (minimum reference set)
> Use this as the baseline evidence set for each doc; expand only if local evidence is insufficient.

- **orchestration-architecture.md**: `references/oh-my-opencode/docs/orchestration-guide.md`, `references/oh-my-opencode/docs/guide/overview.md`, `references/opencode/README.md`
- **agent-catalog-roles.md**: `references/oh-my-opencode/src/agents/AGENTS.md`, `references/oh-my-opencode/AGENTS.md`, `references/opencode/AGENTS.md`
- **hook-system-lifecycle.md**: `references/oh-my-opencode/src/hooks/AGENTS.md`, `references/oh-my-opencode/AGENTS.md`
- **tooling-and-mcps.md**: `references/oh-my-opencode/src/tools/AGENTS.md`, `references/oh-my-opencode/src/features/AGENTS.md`, `references/oh-my-opencode/src/mcp/AGENTS.md`, `references/opencode/README.md`
- **background-tasks-concurrency.md**: `references/oh-my-opencode/src/features/AGENTS.md`, `references/oh-my-opencode/src/features/background-agent/manager.ts`, `references/oh-my-opencode/docs/guide/overview.md`, `references/opencode/specs/*` (for caching/throttling guidance)
- **context-scoping-control.md**: `references/oh-my-opencode/src/features/context-injector/*`, `references/oh-my-opencode/README.md`, `references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md`
- **prompt-assembly-composition.md**: `references/oh-my-opencode/sisyphus-prompt.md`, prompt literature list (Context → Research Findings)
- **observability-telemetry.md**: `references/beads/internal/rpc/metrics.go`, `references/opencode/specs/*` (where telemetry/monitoring appears)
- **error-handling-recovery.md**: `references/beads/docs/ERROR_HANDLING.md`, `references/beads/docs/TROUBLESHOOTING.md`
- **state-management-persistence.md**: `references/beads/docs/INTERNALS.md`, `references/beads/internal/audit/audit.go`, `references/beads/internal/rpc/protocol.go`
- **workflow-commands-ops-loops.md**: `references/oh-my-opencode/docs/ultrawork-manifesto.md`, `references/oh-my-opencode/docs/orchestration-guide.md`
- **ui-tui-ux-surface.md**: `references/opencode/packages/opencode/src/cli/ui.ts`, `references/opencode/packages/opencode/src/cli/cmd/tui/*`, `references/opencode/packages/app/src/pages/session.tsx`, `references/beads/docs/UI_PHILOSOPHY.md`
- **testing-verification.md**: `references/opencode/specs/*` (e2e smoke), `references/beads/docs/TESTING.md`, `references/beads/docs/TESTING_PHILOSOPHY.md`
- **performance-scalability.md**: `references/opencode/specs/*` (cache eviction/throttling), `references/beads/docs/PERFORMANCE_TESTING.md`
- **configuration-policy.md**: `references/beads/docs/CONFIG.md`, `references/opencode/README.md`
- **security-risk-posture.md**: `references/opencode/SECURITY.md`, `references/beads/docs/ANTIVIRUS.md`, `references/beads/docs/PROTECTED_BRANCHES.md`
- **file-structure-packaging.md**: `references/opencode/README.md`, `references/opencode/CONTRIBUTING.md`, `references/beads/README.md`
- **style-anti-patterns-guardrails.md**: `references/oh-my-opencode/AGENTS.md`, `references/opencode/CONTRIBUTING.md`
- **ast-representation-guidance.md**: AST literature list (Context → Research Findings)
- **beads-core-architecture-deep-dive.md**: `references/beads/docs/ARCHITECTURE.md`, `references/beads/docs/INTERNALS.md`, `references/beads/docs/SYNC.md`, `references/beads/docs/EXCLUSIVE_LOCK.md`, `references/beads/internal/rpc/protocol.go`, `references/beads/internal/rpc/metrics.go`, `references/beads/internal/audit/audit.go`, `references/beads/cmd/bd/daemon_sync_state.go`
- **external-survey.md**: Prompt + AST literature lists (Context → Research Findings)

### Definition of Done
- Every analysis doc exists and focuses on a single aspect.
- Each doc includes required facets: **purpose, flow, data, style/UI, class/function structure, file structure, strengths, weaknesses, capacity**.
- Each section includes inline **local** file/line references where available. **External URLs are required only in the two research-focused docs** (`prompt-assembly-composition.md`, `ast-representation-guidance.md`) and where local evidence is insufficient in other docs.
- **Local citation minimum (exception)**: ≥4 local citations per doc, **except** `prompt-assembly-composition.md` and `ast-representation-guidance.md` which may be external-only if no local evidence applies (use “Not observed” with local scope citation if needed).
- Beads core architecture deep dive includes core subsystems (daemon/RPC/sync/state) with deeper evidence than other Beads sections.
- Prompt and AST literature is cited in the relevant docs.
- External survey gate criteria satisfied and recorded.
- `index.md` links all docs with short descriptions.
- markdownlint passes on `references/analysis/**/*.md`.

### Must Have
- Local-first evidence; **exception**: prompt/AST docs must include external citations regardless of local sufficiency.
- HITL framed as weakness/anti-goal when found.
- No numeric scoring/rubrics.
- Inline file/line references for all local claims.

### Must NOT Have (Guardrails)
- No code changes outside documentation.
- No new topics beyond the deliverable list.
- No broad “best practices” without citations.
- No HITL treated as desired capability.

---

## Verification Strategy (Manual + Lint)
- **Manual review**: Confirm each doc includes required facets and inline citations.
- **External survey gate**: Verify criteria (see Task 6).
- **Markdownlint**: Use repo config if present; otherwise default markdownlint-cli2 rules.

---

## Task Flow

```
Inventory & Template → Local Evidence Harvest → External Survey → Draft Docs → Beads Core Deep Dive → Index → Lint → Gate Check → Finalize
```

## Parallelization

| Group | Tasks | Reason |
|------|-------|--------|
| A | 2, 3, 4 | Independent evidence harvesting across reference sets |
| B | 7, 8 | Doc drafting can proceed in parallel once evidence is collected |
| C | 9, 10 | Index + lint after drafts |

---

## TODOs

> Each TODO includes implementation + verification in one step.

- [x] 1. **Inventory existing analysis patterns and establish doc template**

  **What to do**:
  - Check if `references/analysis/` already exists and has any templates/conventions.
  - Define a reusable doc template with required facets (purpose, flow, data, style/UI, class/function structure, file structure, strengths, weaknesses, capacity).
  - Define citation format: inline local references as `path:line-range`, external URLs in-text + “References” section with access date.
  - Define conflict handling: local references take precedence; if external conflicts, note discrepancy explicitly.
  - Define missing-local rule: if local info is insufficient, record the gap and justify external source usage.
  - Define missing facet rule (“Not observed” with evidence; no speculation).
  - Save template to `references/analysis/_template.md` and citation map skeleton to `references/analysis/_citation-map.md`.
  - Create `references/analysis/_notes.md` and `references/analysis/_lint-report.md` placeholders.
  - Define “depth parity” baseline: each doc must include ≥4 local citations; Beads core deep dive ≥8 local citations.

  **Must NOT do**:
  - Don’t create new doc topics beyond the agreed list.

  **Parallelizable**: YES (with Task 2/3)

  **References**:
  - `references/` (root) — scope of local materials to analyze.

  **Acceptance Criteria**:
  - Template defined and documented for executor use.
  - Depth parity criteria recorded in working notes.
  - Citation format + conflict/missing-local rules explicitly recorded.
  - `_template.md` and `_citation-map.md` created in `references/analysis/`.
  - `_notes.md` and `_lint-report.md` created in `references/analysis/`.

  **Manual Verification**:
  - Confirm template includes all required facets.

  **Commit**: NO

- [x] 2. **Harvest local evidence: opencode + oh-my-opencode**

  **What to do**:
  - Read relevant docs and record file/line citations for each aspect doc.
  - Map citations to the doc list (orchestration, agents, hooks, tools, background tasks, workflows, UI, testing, performance, config, security, file structure, style/guardrails).

  **Must NOT do**:
  - Do not use external sources unless local references are insufficient.

  **Parallelizable**: YES (with Tasks 3–4)

  **References**:
  - `references/opencode/README.md`
  - `references/opencode/AGENTS.md`
  - `references/opencode/SECURITY.md`
  - `references/opencode/CONTRIBUTING.md`
  - `references/opencode/specs/*`
  - `references/oh-my-opencode/AGENTS.md`
  - `references/oh-my-opencode/docs/orchestration-guide.md`
  - `references/oh-my-opencode/docs/guide/overview.md`
  - `references/oh-my-opencode/docs/ultrawork-manifesto.md`
  - `references/oh-my-opencode/src/mcp/AGENTS.md`
  - `references/oh-my-opencode/src/features/background-agent/manager.ts`
  - `references/oh-my-opencode/src/*/AGENTS.md`

  **Acceptance Criteria**:
  - Each target doc has ≥4 local citations from opencode/oh-my-opencode where applicable.
  - All citations include file + line range.

  **Manual Verification**:
  - Spot-check at least 3 aspect docs for correct line citations.

  **Commit**: NO

- [x] 3. **Harvest local evidence: Beads core + docs**

  **What to do**:
  - Read Beads docs and core code to gather line references for architecture, state, sync, locking, error handling, observability, testing, config, security, and performance.
  - Capture deeper evidence for the Beads core deep dive (RPC protocol, metrics, audit, sync state).

  **Must NOT do**:
  - Don’t dilute depth by focusing on integrations/UI first; core subsystems must lead.

  **Parallelizable**: YES (with Tasks 2 & 4)

  **References**:
  - `references/beads/docs/ARCHITECTURE.md`
  - `references/beads/docs/INTERNALS.md`
  - `references/beads/docs/CONFIG.md`
  - `references/beads/docs/TESTING.md`
  - `references/beads/docs/TESTING_PHILOSOPHY.md`
  - `references/beads/docs/UI_PHILOSOPHY.md`
  - `references/beads/docs/PERFORMANCE_TESTING.md`
  - `references/beads/docs/ANTIVIRUS.md`
  - `references/beads/docs/PROTECTED_BRANCHES.md`
  - `references/beads/docs/SYNC.md`
  - `references/beads/docs/ROUTING.md`
  - `references/beads/docs/EXCLUSIVE_LOCK.md`
  - `references/beads/docs/ERROR_HANDLING.md`
  - `references/beads/internal/rpc/protocol.go`
  - `references/beads/internal/rpc/metrics.go`
  - `references/beads/internal/audit/audit.go`
  - `references/beads/cmd/bd/daemon_sync_state.go`

  **Acceptance Criteria**:
  - Beads core deep dive has ≥8 local citations with line ranges.
  - Each Beads-related aspect doc has ≥4 local citations.

  **Manual Verification**:
  - Spot-check citations in Beads core deep dive for accuracy.

  **Commit**: NO

- [x] 4. **Harvest local evidence: Beads MCP (context management, daemon, tooling)**

  **What to do**:
  - Read beads-mcp docs and code for context scoping, set_context enforcement, daemon lifecycle, health checks, and tool wiring.
  - Map citations to relevant aspect docs (context scoping/control, tooling & MCPs, workflow/ops loops, error handling).

  **Must NOT do**:
  - Don’t over-index on MCP docs; keep core Beads as primary depth.

  **Parallelizable**: YES (with Tasks 2–3)

  **References**:
  - `references/beads/integrations/beads-mcp/README.md`
  - `references/beads/integrations/beads-mcp/CONTEXT_MANAGEMENT.md`
  - `references/beads/integrations/beads-mcp/CONTEXT_ENGINEERING.md`
  - `references/beads/integrations/beads-mcp/SETUP_DAEMON.md`
  - `references/beads/integrations/beads-mcp/src/beads_mcp/server.py`
  - `references/beads/integrations/beads-mcp/src/beads_mcp/tools.py`

  **Acceptance Criteria**:
  - Context scoping/control doc has ≥4 beads-mcp citations.
  - Tooling/MCP doc references MCP server/tool entrypoints.

  **Manual Verification**:
  - Verify each beads-mcp citation has accurate line ranges.

  **Commit**: NO

- [x] 5. **Compile external survey deliverable + map citations**

  **What to do**:
  - Create `references/analysis/external-survey.md` listing all external sources with access dates.
  - Map each external source to at least one analysis doc/section.
  - Add “gaps & limits” note and final “no additional sources required” statement.
  - Update `references/analysis/_citation-map.md` with all external mappings.

  **Must NOT do**:
  - Don’t add external sources unless local references are insufficient, **except** for prompt/AST docs which must include the listed external citations.

  **Parallelizable**: YES (with Task 6)

  **References**:
  - Prompt papers (full URLs listed in Context → Research Findings)
  - AST papers (full URLs listed in Context → Research Findings)

  **Acceptance Criteria**:
  - External survey gate criteria 1–4 met (see Technical Decisions).
  - Access date recorded for each external source.
  - Citation map includes every external source at least once.

  **Manual Verification**:
  - Review external-survey.md for mappings and gap statements.

  **Commit**: NO

- [ ] 6. **Draft analysis docs (non-Beads-core)**

  **What to do**:
  - For each aspect doc (excluding Beads core deep dive), draft analysis using the template.
  - Include cross-source synthesis: opencode + oh-my-opencode + beads (where relevant).
  - Add inline local file/line citations and external citations where needed.
  - Document HITL as weakness/anti-goal if present.
  - For each doc, append entries to `references/analysis/_citation-map.md` for traceability.

  **Must NOT do**:
  - Don’t merge multiple aspects into one doc.
  - Don’t add numeric scoring/rubrics.

  **Parallelizable**: YES (with Task 7)

  **References**:
  - Output from Tasks 2–4 (citation maps)

  **Acceptance Criteria**:
  - Each doc includes required facets and citations.
  - Each doc follows “single aspect” rule.
  - Prompt/AST research incorporated in the relevant docs.

  **Manual Verification**:
  - Sample 3 docs for completeness and citations.
  - For any “Not observed” facet, verify an explicit citation showing lack of coverage.

  **Commit**: NO

- [ ] 7. **Draft Beads core architecture deep dive**

  **What to do**:
  - Write `beads-core-architecture-deep-dive.md` with extra depth on daemon, RPC, sync, audit, metrics, and state persistence.
  - Include flow diagrams (textual), data paths, and concurrency/lock semantics.
  - Compare with opencode/oh-my-opencode architecture where relevant.
  - Add all citations to `references/analysis/_citation-map.md` for traceability.

  **Must NOT do**:
  - Don’t over-focus on MCP or UI; keep core-first.

  **Parallelizable**: YES (with Task 6)

  **References**:
  - `references/beads/docs/ARCHITECTURE.md`
  - `references/beads/docs/INTERNALS.md`
  - `references/beads/docs/SYNC.md`
  - `references/beads/docs/EXCLUSIVE_LOCK.md`
  - `references/beads/internal/rpc/protocol.go`
  - `references/beads/internal/rpc/metrics.go`
  - `references/beads/internal/audit/audit.go`
  - `references/beads/cmd/bd/daemon_sync_state.go`

  **Acceptance Criteria**:
  - ≥8 local citations with line ranges.
  - Required facets included and clearly labeled.

  **Manual Verification**:
  - Verify coverage of daemon/RPC/sync/state and concurrency.

  **Commit**: NO

- [ ] 8. **Build and finalize index.md**

  **What to do**:
  - Create `references/analysis/index.md` linking every doc with a 1–2 line description.
  - Add note on external survey gate status and finalization criteria.

  **Must NOT do**:
  - Don’t mark analysis as final until survey gate is cleared.

  **Parallelizable**: NO (depends on Tasks 5–7)

  **References**:
  - All analysis docs under `references/analysis/`

  **Acceptance Criteria**:
  - Index links every doc and describes it accurately.
  - Survey gate status is recorded.

  **Manual Verification**:
  - Open index and verify all links resolve to existing files.

  **Commit**: NO

- [ ] 9. **Run markdownlint and resolve issues**

  **What to do**:
  - Detect markdownlint config (e.g., `.markdownlint*`, `.markdownlint-cli2*`).
  - If none, run markdownlint default rules (markdownlint-cli2 defaults).
  - Fix lint errors or add inline disables only when unavoidable.
  - Record lint output (or success) in `references/analysis/_lint-report.md`.

  **Must NOT do**:
  - Don’t introduce new content while fixing lint beyond formatting.

  **Parallelizable**: NO (after docs are drafted)

  **References**:
  - `references/analysis/**/*.md`

  **Acceptance Criteria**:
  - markdownlint exits with 0 errors.

  **Manual Verification**:
  - Confirm lint output recorded in `_lint-report.md`.

  **Commit**: NO

- [ ] 10. **External survey gate check & finalize analysis**

  **What to do**:
  - Verify external survey criteria are met.
  - Record gate clearance in index and (optionally) external-survey.md.
  - Ensure all docs are final and consistent.

  **Must NOT do**:
  - Don’t finalize until all criteria are satisfied.

  **Parallelizable**: NO

  **References**:
  - `references/analysis/external-survey.md`

  **Acceptance Criteria**:
  - All four gate criteria met and recorded.
  - Index indicates analysis is finalized.

  **Manual Verification**:
  - Confirm external-survey.md lists sources with access dates and mappings.

  **Commit**: NO

---

## Success Criteria

### Verification Commands
```bash
# If markdownlint config exists:
npx markdownlint-cli2 "references/analysis/**/*.md"

# If no config exists, same command uses default rules
```

### Final Checklist
- [ ] All required docs exist and are linked in index.
- [ ] Each doc includes required facets and inline citations.
- [ ] Beads core deep dive meets depth and core focus.
- [ ] External survey gate criteria satisfied and recorded.
- [ ] markdownlint passes.
