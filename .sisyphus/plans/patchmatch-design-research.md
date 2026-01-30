# PatchMatch Design Research Plan

## TL;DR

> **Quick Summary**: Produce a maximal‑depth DESIGN_RESEARCH.md that maps PatchMatch’s architectural design space across all subsystems, grounded in @references/analysis as binding evidence, and expanded with official docs + OSS examples. The document must surface multiple candidate architectures, explicit tradeoffs, anti‑pattern rejections, and a failure–architecture interaction matrix without converging on a final control model.
>
> **Deliverables**:
> - `DESIGN_RESEARCH.md` (repo root) with required sections and inline citations
> - Evidence‑backed candidate catalog per subsystem (≥2 candidates each)
> - Failure–architecture interaction matrix mapped to failure taxonomy
>
> **Estimated Effort**: XL
> **Parallel Execution**: YES — 3 waves
> **Critical Path**: Task 1 → Task 2 → Task 4 → Task 7

---

## Context

### Original Request
Explore PatchMatch’s architectural design space using @references/analysis as binding evidence; enforce deterministic workflow‑as‑code, strict agent boundaries, human intervention as failure, and preference for existing tools. Breadth‑first across subsystems; multiple candidate architectures with tradeoffs; failure–architecture matrix; anti‑pattern rejections; integration opportunities; unresolved tensions. Output DESIGN_RESEARCH.md in repo root with inline external URLs.

**User‑listed subsystems (verbatim):** orchestration, control flow, context assembly, agent boundaries, tool integration, verification, recovery, persistence, observability, CLI/TUI interaction.

**Scope clarification:** The “user‑listed subsystems” are defined solely by this line and the Authoritative Subsystem Inventory below. No other source exists or is used.

### Interview Summary
- Evidence scope: internal analysis corpus is binding; external official docs + OSS examples allowed.
- Depth: maximal; candidates: as many as evidence supports.
- Output location: repo root `DESIGN_RESEARCH.md`.
- Runtime: language‑agnostic.
- Citations: use analysis docs directly (`references/analysis/*.md`) and inline URLs for external sources.
- No subsystem prioritization.

### Authoritative Subsystem Inventory (Binding)
The following subsystem list is **authoritative** for this phase and is the only list used in Tasks 1–7. **This plan treats the list below as the user‑listed subsystems, verbatim, and uses no other source.**

**Binding reference:** This section is the sole definition of the subsystem inventory for this plan and must match the “User‑listed subsystems” line in Original Request above.

**NOTE (explicit for reviewers):** The authoritative subsystem inventory is defined **here** and repeated in Task 1 (under “Authoritative subsystem inventory”) and Task 2 (parenthetical list). No other list is used.

**No alternative sources:** If any other list is encountered, it must be treated as out‑of‑scope and placed in “Deferred/Out‑of‑Scope.”

**Authoritative List (verbatim, binding):**

**Source of truth:** This section of this plan. Task 1 must copy this list verbatim into DESIGN_RESEARCH.md.

1) Orchestration
2) Control flow
3) Context assembly
4) Agent boundaries
5) Tool integration
6) Verification
7) Recovery
8) Persistence
9) Observability
10) CLI/TUI interaction

### Failure–Architecture Matrix Classification Rules (Binding)
Use the following **classification rules** in the matrix section (also restated verbatim in Task 4). These are the **decision rules** for classifying each candidate against each failure type:

**Definitions (verbatim):**
- **Recoverable**: deterministic recovery to intended state using bounded retry/backoff/replan without human intervention (aligns with recovery mappings in `references/analysis/failure-taxonomy.md:33-117`).
- **Graceful Degradation**: system continues in reduced‑capability mode with explicit, user‑visible loss of non‑critical functionality; no silent corruption (contrast with escalation/abort rules in `references/analysis/failure-taxonomy.md:33-117`).
- **Unrecoverable / Silent Corruption**: correctness cannot be guaranteed without human intervention, or risk of silent data loss/corruption (maps to escalation/abort guidance in `references/analysis/failure-taxonomy.md:79-117`).

**Decision Checklist (apply in order):**
1) If any failure requires human intervention to guarantee correctness → **Unrecoverable / Silent Corruption**.
2) Else if automated recovery can deterministically restore intended state with bounded retries/backoff/replan → **Recoverable**.
3) Else if system can continue with explicit, user‑visible reduction in non‑critical functionality and no corruption → **Graceful Degradation**.

**Evidence tie‑in:** Recovery, escalation, and abort semantics are defined in `references/analysis/failure-taxonomy.md:33-117`.

**NOTE (explicit for reviewers):** The classification rules and decision criteria are defined **here** and repeated verbatim in Task 4. They are binding for matrix classification.

### Research Findings (binding references)
- Evidence governance & citation rules (`references/analysis/index.md:9-178`).
- Failure taxonomy & recovery mapping (`references/analysis/failure-taxonomy.md:1-147`).
- Workflow‑as‑code DAG patterns (OpenSpec OPSX) (`references/analysis/openspec-opsx-artifact-flow.md:9-120`).
- Tool lifecycle, event bus, doom‑loop detection (OpenCode runtime) (`references/analysis/opencode-session-runtime.md:9-220`).
- Context recovery & compaction (`references/analysis/ohmyopencode-context-recovery.md:9-154`).
- MCP tool protocol & validation (`references/analysis/mcp-protocol-tooling.md:10-40`).
- TUI event loop patterns (Bubbletea) (`references/analysis/bubbletea-tui-loop.md:10-38`).
- Beads sync/repair/conflict patterns (`references/analysis/beads-data-sync.md:9-37`, `references/analysis/beads-conflict-repair.md:9-33`, `references/analysis/beads-daemon-rpc.md:9-36`).

### Subsystem → Evidence Map (Binding)
Use these analysis docs as the **primary evidence sources** per subsystem:
- **Orchestration** → `references/analysis/opencode-session-runtime.md:9-106`, `references/analysis/superpowers-sdd-review-loops.md:9-116`
- **Control flow** → `references/analysis/openspec-opsx-artifact-flow.md:9-90`, `references/analysis/opencode-session-runtime.md:68-106`
- **Context assembly** → `references/analysis/superpowers-context-injection.md:9-18`, `references/analysis/ohmyopencode-context-recovery.md:9-154`, `references/analysis/memory-pipelines.md:9-81`
- **Agent boundaries** → `references/analysis/superpowers-sdd-review-loops.md:87-116`, `references/analysis/opencode-session-runtime.md:153-159`
- **Tool integration** → `references/analysis/mcp-protocol-tooling.md:10-40`, `references/analysis/opencode-session-runtime.md:137-150`, `references/analysis/ast-grep-structural-search.md:10-29`
- **Verification** → `references/analysis/openspec-verify-validation.md:9-92`, `references/analysis/superpowers-debugging-tdd.md:50-213`
- **Recovery** → `references/analysis/failure-taxonomy.md:33-117`, `references/analysis/ohmyopencode-context-recovery.md:439-485`, `references/analysis/beads-conflict-repair.md:9-33`
- **Persistence** → `references/analysis/beads-data-sync.md:9-37`, `references/analysis/beads-daemon-rpc.md:9-36`, `references/analysis/memory-pipelines.md:9-81`
- **Observability** → `references/analysis/opencode-session-runtime.md:112-135`, `references/analysis/beads-daemon-rpc.md:300-336`
- **CLI/TUI interaction** → `references/analysis/bubbletea-tui-loop.md:10-38`, `references/analysis/opencode-session-runtime.md:24-26`

### External Source Shortlist (Non‑binding)
Use these official docs/OSS examples to expand breadth **only where needed**:
- Workflow‑as‑code frameworks: Temporal (https://docs.temporal.io/workflows), Airflow (https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html), Dagster (https://docs.dagster.io/guides/build/jobs), Prefect (https://docs.prefect.io/latest/concepts/states/)
- TUI frameworks: Bubbletea (https://pkg.go.dev/github.com/charmbracelet/bubbletea?tab=doc), Ratatui (https://docs.rs/ratatui/latest/ratatui/), Textual (https://textual.textualize.io/), OpenTUI (https://opentui.dev/)
- Tool protocol: MCP spec (https://modelcontextprotocol.io/specification/2025-03-26)

**External selection rule:** If any external source beyond this shortlist is used, add a one‑line justification describing the evidence gap it fills.

### Metis Review (applied guardrails)
- Freeze subsystem inventory early; additions go to “Deferred/Out‑of‑Scope.”
- ≥2 candidates per subsystem with explicit tradeoffs and at least one rejection rationale.
- Do **not** converge on a single system‑wide architecture.
- Do **not** introduce new components unless analysis evidence shows existing tools violate determinism/observability/recovery.
- Add machine‑checkable acceptance criteria and section/coverage checks.

---

## Work Objectives

### Core Objective
Map the architectural design space for PatchMatch across all required subsystems, using binding analysis evidence and external sources to expand breadth, while explicitly surfacing tradeoffs, failure behavior, and anti‑patterns—without committing to a final architecture.

### Concrete Deliverables
- `DESIGN_RESEARCH.md` at repo root with:
  1) Catalog of candidate architectures per subsystem
  2) Comparative analysis of architectural tensions
  3) Failure–architecture interaction matrix
  4) Explicitly rejected designs with evidence‑based reasons
  5) Inventory of integration opportunities with existing tools
  6) Unresolved design tensions for Phase 2

### Definition of Done
- All required sections exist and are filled with evidence‑backed content.
- Every subsystem has ≥2 candidates and explicit tradeoffs.
- Failure taxonomy categories are mapped in the matrix.
- Anti‑patterns listed and linked to rejected designs.
- Citations use `references/analysis/*.md` and external URLs inline.

### Must Have
- Deterministic workflow‑as‑code as non‑negotiable principle.
- Strict need‑to‑know agent boundaries and bounded subproblems.
- Human intervention treated as failure signal.
- Prefer existing tools (beads, ast‑grep, MCP, TUI frameworks).

### Must NOT Have (Guardrails)
- Final control model or binding contracts.
- Prompt‑driven implicit sequencing as primary control flow.
- Unbounded context propagation.
- Tool invocation without contract/validation checks.
- Recovery logic delegated to model judgment without deterministic policies.

---

## Verification Strategy (Automated, No User Intervention)

> **All verification must be executable by the agent.**

### Structural Checks (bash)
```bash
# Required top-level sections
grep -n "## Catalog of Candidate Architectures" DESIGN_RESEARCH.md
grep -n "## Comparative Analysis of Architectural Tensions" DESIGN_RESEARCH.md
grep -n "## Failure–Architecture Interaction Matrix" DESIGN_RESEARCH.md
grep -n "## Rejected Designs" DESIGN_RESEARCH.md
grep -n "## Integration Opportunities with Existing Tools" DESIGN_RESEARCH.md
grep -n "## Unresolved Design Tensions" DESIGN_RESEARCH.md

# Evidence citations to analysis corpus
grep -n "references/analysis/" DESIGN_RESEARCH.md

# External inline URLs present
grep -n "https\?://" DESIGN_RESEARCH.md

# External citation cap check (<=30%)
# Count internal analysis citations vs external URLs
internal=$(grep -o "references/analysis/" DESIGN_RESEARCH.md | wc -l | tr -d ' ')
external=$(grep -o "https\?://" DESIGN_RESEARCH.md | wc -l | tr -d ' ')
total=$((internal + external))
if [ "$total" -gt 0 ]; then
  pct=$((external * 100 / total))
  echo "External citation %: $pct"
  [ "$pct" -le 30 ]
fi

# Verify matrix classification rules are stated in the document
grep -n "Recoverable" DESIGN_RESEARCH.md
grep -n "Graceful Degradation" DESIGN_RESEARCH.md
grep -n "Unrecoverable / Silent Corruption" DESIGN_RESEARCH.md
grep -n "Decision Checklist" DESIGN_RESEARCH.md
grep -n "Definitions" DESIGN_RESEARCH.md
```

### Coverage Checks (bash)
```bash
# Count candidate headings (expect >= 2 per subsystem)
grep -c "### Candidate" DESIGN_RESEARCH.md

# Ensure failure taxonomy categories appear
grep -n "Network/RPC timeouts" DESIGN_RESEARCH.md
grep -n "Resource contention / database locks" DESIGN_RESEARCH.md
grep -n "Schema/validation & parse failures" DESIGN_RESEARCH.md
grep -n "Unsupported environment" DESIGN_RESEARCH.md
grep -n "State sync divergence / parallel edit conflicts" DESIGN_RESEARCH.md
grep -n "Runaway loops / missing timeouts" DESIGN_RESEARCH.md
grep -n "Permissions / filesystem access blocked" DESIGN_RESEARCH.md
grep -n "Missing critical info / ambiguous instructions" DESIGN_RESEARCH.md
```

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately):
├── Task 1: Freeze subsystem inventory + doc skeleton
└── Task 2: Evidence extraction & candidate catalog (breadth-first)

Wave 2 (After Wave 1):
├── Task 3: Comparative tensions analysis
├── Task 4: Failure–architecture matrix
└── Task 5: Anti-patterns + rejected designs

Wave 3 (After Wave 2):
├── Task 6: Integration opportunities inventory
└── Task 7: Unresolved tensions + final coherence pass

Critical Path: Task 1 → Task 2 → Task 4 → Task 7
```

### Dependency Matrix

| Task | Depends On | Blocks | Can Parallelize With |
|------|------------|--------|----------------------|
| 1 | None | 2,3,4,5,6,7 | 2 |
| 2 | 1 | 3,4,5,6,7 | 1 |
| 3 | 1,2 | 7 | 4,5,6 |
| 4 | 1,2 | 7 | 3,5,6 |
| 5 | 1,2 | 7 | 3,4,6 |
| 6 | 1,2 | 7 | 3,4,5 |
| 7 | 3,4,5,6 | None | None |

---

## TODOs

> **Note:** Freeze subsystem inventory early and list any additions under “Deferred/Out‑of‑Scope.”
> Use analysis docs as binding evidence; external URLs inline; keep external citations conservative (≤30% of total).

- [x] 1. Freeze subsystem inventory & create DESIGN_RESEARCH.md skeleton

  **What to do**:
  - Declare the **authoritative subsystem inventory** (verbatim list below) as the **user‑listed subsystems**, and add a “Deferred/Out‑of‑Scope” appendix for any extras. **Do not cite any external list.**
  - Include a short note: “Source of truth: Authoritative Subsystem Inventory section in this plan.”
  - Add a cross‑reference line: “Binding list defined in Context → Authoritative Subsystem Inventory (Binding).”
  - Mirror the “User‑listed subsystems” line from Original Request into the document before the inventory list.
  - Include the scope clarification sentence: “The user‑listed subsystems are defined solely by this line and the Authoritative Subsystem Inventory.”
  - Authoritative subsystem inventory (binding list, do not modify):
    1) orchestration
    2) control flow
    3) context assembly
    4) agent boundaries
    5) tool integration
    6) verification
    7) recovery
    8) persistence
    9) observability
    10) CLI/TUI interaction
  - Add a “User Request Source” note pointing to `.sisyphus/drafts/patchmatch-architecture-design-research.md:4-11`.
  - Include the subsystem list explicitly in this task output:
    1) Orchestration
    2) Control flow
    3) Context assembly
    4) Agent boundaries
    5) Tool integration
    6) Verification
    7) Recovery
    8) Persistence
    9) Observability
    10) CLI/TUI interaction
  - Create document skeleton with required sections + glossary (default).
  - Glossary (default): include definitions for determinism, workflow‑as‑code, agent boundary, failure signal, recovery mapping, tool contract, context assembly, observability, and verification.
  - Glossary definitions (verbatim to include in DESIGN_RESEARCH.md):
    - **Determinism**: Execution produces the same outputs and state transitions for the same inputs, with no hidden model‑driven branching.
    - **Workflow‑as‑code**: Explicit, versioned control flow encoded as DAG/FSM artifacts, not implicit prompt sequencing.
    - **Agent boundary**: A strict interface that limits shared context and responsibilities between agents to a defined contract.
    - **Failure signal**: Any condition requiring human intervention or violating recovery rules, triggering escalation/abort.
    - **Recovery mapping**: A deterministic policy that maps failure types to recoverable/degraded/unrecoverable behaviors.
    - **Tool contract**: Formal schema/validation rules governing tool invocation and response.
    - **Context assembly**: The deterministic process of selecting, ordering, and injecting context into agent prompts.
    - **Observability**: Structured, auditable signals (logs/metrics/events) of system behavior and decisions.
    - **Verification**: Deterministic checks (tests/validation gates) that confirm state/outputs meet required constraints.
  - Add explicit guardrails and citation policy (analysis‑doc citations only for internal claims).

  **Must NOT do**:
  - Do not introduce new subsystems into the core list.
  - Do not define a final control model.

  **Recommended Agent Profile**:
  - **Category**: writing
    - Reason: Structure-first document scaffolding and policy sections.
  - **Skills**: `content-research-writer`
    - `content-research-writer`: Ensures structured technical writing and clear sectioning.
  - **Skills Evaluated but Omitted**:
    - `ui-design`: Not a UI artifact.

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Task 2)
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 2–7
  - **Blocked By**: None

  **References**:
  - `references/analysis/index.md:9-178` — evidence rules, citation format, inventory scope
  - `references/analysis/superpowers-sdd-review-loops.md:87-116` — human intervention as exception‑only (align failure signal rule)
  - `.sisyphus/drafts/patchmatch-architecture-design-research.md:4-11` — verbatim user subsystem list

  **Acceptance Criteria**:
  - `DESIGN_RESEARCH.md` exists in repo root with required top‑level sections.
  - Subsystem inventory listed with explicit “Deferred/Out‑of‑Scope” appendix.
  - Citation policy and guardrails explicitly stated.
  - Subsystem list appears verbatim in document.
  - Section explicitly labels the list as “user‑listed subsystems.”
  - Source note included: “Authoritative Subsystem Inventory section in this plan.”
  - Cross‑reference line included in document.
  - “User‑listed subsystems” line appears verbatim in DESIGN_RESEARCH.md.
  - Scope clarification sentence appears verbatim in DESIGN_RESEARCH.md.
  - “User Request Source” note is present with the draft path reference.
  - Glossary definitions included verbatim in DESIGN_RESEARCH.md.

- [x] 2. Catalog candidate architectures per subsystem (breadth‑first)

  **What to do**:
  - For each subsystem in the authoritative list (exact list in Task 1), list multiple candidates. Do not add/remove subsystems.
  - Restate the authoritative subsystem list verbatim in this section to remove ambiguity and explicitly state: “This list is binding and identical to the Authoritative Subsystem Inventory.”
    (Orchestration; Control flow; Context assembly; Agent boundaries; Tool integration; Verification; Recovery; Persistence; Observability; CLI/TUI interaction)
  - State explicitly that the parenthetical list in Task 2 equals the authoritative list.
  - For each candidate: describe core model, tradeoffs, and determinism/need‑to‑know implications.
  - Use analysis corpus as binding evidence; supplement with official docs/OSS examples (inline URLs).
  - Use the “Subsystem → Evidence Map (Binding)” above for primary citations.
  - External sources must come from the “External Source Shortlist” unless a gap justification is provided.
  - Subsystem → Evidence Map (verbatim, duplicate for Task 2 clarity):
    - **Orchestration** → `references/analysis/opencode-session-runtime.md:9-106`, `references/analysis/superpowers-sdd-review-loops.md:9-116`
    - **Control flow** → `references/analysis/openspec-opsx-artifact-flow.md:9-90`, `references/analysis/opencode-session-runtime.md:68-106`
    - **Context assembly** → `references/analysis/superpowers-context-injection.md:9-18`, `references/analysis/ohmyopencode-context-recovery.md:9-154`, `references/analysis/memory-pipelines.md:9-81`
    - **Agent boundaries** → `references/analysis/superpowers-sdd-review-loops.md:87-116`, `references/analysis/opencode-session-runtime.md:153-159`
    - **Tool integration** → `references/analysis/mcp-protocol-tooling.md:10-40`, `references/analysis/opencode-session-runtime.md:137-150`, `references/analysis/ast-grep-structural-search.md:10-29`
    - **Verification** → `references/analysis/openspec-verify-validation.md:9-92`, `references/analysis/superpowers-debugging-tdd.md:50-213`
    - **Recovery** → `references/analysis/failure-taxonomy.md:33-117`, `references/analysis/ohmyopencode-context-recovery.md:439-485`, `references/analysis/beads-conflict-repair.md:9-33`
    - **Persistence** → `references/analysis/beads-data-sync.md:9-37`, `references/analysis/beads-daemon-rpc.md:9-36`, `references/analysis/memory-pipelines.md:9-81`
    - **Observability** → `references/analysis/opencode-session-runtime.md:112-135`, `references/analysis/beads-daemon-rpc.md:300-336`
    - **CLI/TUI interaction** → `references/analysis/bubbletea-tui-loop.md:10-38`, `references/analysis/opencode-session-runtime.md:24-26`

  **Must NOT do**:
  - Do not collapse to a single architecture.
  - Do not add new components without evidence of necessity.

  **Recommended Agent Profile**:
  - **Category**: unspecified-high
    - Reason: Large synthesis across multiple subsystems.
  - **Skills**: `content-research-writer`, `architecture-patterns`
    - `content-research-writer`: Multi‑section synthesis.
    - `architecture-patterns`: Tradeoff framing and pattern taxonomy.
  - **Skills Evaluated but Omitted**:
    - `coding-patterns`: Implementation‑level patterns not needed.

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Task 1)
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 3–7
  - **Blocked By**: Task 1

  **References** (examples to ground candidates):
  - `references/analysis/openspec-opsx-artifact-flow.md:9-120` — DAG workflow‑as‑code patterns
  - `references/analysis/opencode-session-runtime.md:68-220` — event bus, tool lifecycle, doom‑loop handling
  - `references/analysis/mcp-protocol-tooling.md:10-40` — tool discovery/validation
  - `references/analysis/beads-data-sync.md:9-37` — persistence/sync layers
  - `references/analysis/bubbletea-tui-loop.md:10-38` — deterministic TUI event loop
  - `references/analysis/superpowers-context-injection.md:9-18` — context injection patterns
  - `references/analysis/ohmyopencode-context-recovery.md:9-154` — context recovery/compaction
  - `references/analysis/openspec-verify-validation.md:9-92` — verification/validation gates
  - `references/analysis/failure-taxonomy.md:33-117` — recovery mapping

  **Acceptance Criteria**:
  - Each subsystem has ≥2 candidates labeled with “### Candidate …”.
  - Each candidate lists explicit tradeoffs and determinism/need‑to‑know impact.
  - Each subsystem section includes at least one analysis‑doc citation.
  - Each subsystem section cites at least one source from the Subsystem → Evidence Map.

- [x] 3. Comparative analysis of architectural tensions

  **What to do**:
  - Create cross‑cutting comparisons: FSM vs DAG vs event‑driven; push vs pull context; optimistic vs defensive execution; centralized vs hierarchical orchestration; static vs parametric workflows.
  - Anchor contrasts in analysis evidence; note where external examples extend breadth.
  - Use the following evidence anchors for each comparison:
    - **FSM vs DAG vs event‑driven** → `references/analysis/opencode-session-runtime.md:9-20` (state machine), `references/analysis/openspec-opsx-artifact-flow.md:56-90` (DAG)
    - **Push vs pull context** → `references/analysis/superpowers-context-injection.md:9-18` (push/injection), `references/analysis/memory-pipelines.md:27-81` (pipeline retrieval)
    - **Optimistic vs defensive execution** → `references/analysis/openspec-opsx-artifact-flow.md:71-76` (optimistic FS state), `references/analysis/openspec-verify-validation.md:81-92` (defensive validation gates)
    - **Centralized vs hierarchical orchestration** → `references/analysis/opencode-session-runtime.md:9-20` (central processor), `references/analysis/superpowers-sdd-review-loops.md:87-116` (multi‑agent review layers)
    - **Static vs parametric workflows** → `references/analysis/openspec-opsx-artifact-flow.md:132-166` (schema‑driven/parametric)
  - Comparison → evidence table (duplicate for Task 3 clarity):
    - FSM vs DAG vs event‑driven → `references/analysis/opencode-session-runtime.md:9-20`, `references/analysis/openspec-opsx-artifact-flow.md:56-90`
    - Push vs pull context → `references/analysis/superpowers-context-injection.md:9-18`, `references/analysis/memory-pipelines.md:27-81`
    - Optimistic vs defensive execution → `references/analysis/openspec-opsx-artifact-flow.md:71-76`, `references/analysis/openspec-verify-validation.md:81-92`
    - Centralized vs hierarchical orchestration → `references/analysis/opencode-session-runtime.md:9-20`, `references/analysis/superpowers-sdd-review-loops.md:87-116`
    - Static vs parametric workflows → `references/analysis/openspec-opsx-artifact-flow.md:132-166`

  **Must NOT do**:
  - Do not recommend a single “winner” architecture.

  **Recommended Agent Profile**:
  - **Category**: writing
  - **Skills**: `content-research-writer`, `architecture-patterns`
  - **Skills Evaluated but Omitted**:
    - `react-expert`: Not relevant.

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 7
  - **Blocked By**: Task 2

  **References**:
  - `references/analysis/opencode-session-runtime.md:9-20` — state machine / event‑driven loop
  - `references/analysis/openspec-opsx-artifact-flow.md:56-90` — DAG ordering / determinism
  - `references/analysis/superpowers-context-injection.md:9-18` — context injection (push)
  - `references/analysis/memory-pipelines.md:27-81` — pipeline retrieval (pull)
  - `references/analysis/openspec-opsx-artifact-flow.md:71-76` — optimistic FS state
  - `references/analysis/openspec-verify-validation.md:81-92` — defensive validation gates
  - `references/analysis/superpowers-sdd-review-loops.md:87-116` — hierarchical review layers
  - `references/analysis/openspec-opsx-artifact-flow.md:132-166` — schema‑driven/parametric workflows

  **Acceptance Criteria**:
  - Tension section explicitly covers all five required comparisons.
  - Each comparison includes at least one analysis citation.

- [x] 4. Build failure–architecture interaction matrix

  **What to do**:
  - Use failure taxonomy categories as matrix columns.
  - Treat the following definitions + decision criteria as the **binding classification rules** for the matrix.
  - Map each candidate (or candidate family) to recovery behavior using the **definitions** and **decision criteria** below (repeat verbatim in the matrix section):
    **Definitions (verbatim):**
    - **Recoverable**: deterministic recovery to intended state using bounded retry/backoff/replan without human intervention (aligns with recovery mappings in `references/analysis/failure-taxonomy.md:33-117`).
    - **Graceful Degradation**: system continues in reduced‑capability mode with explicit, user‑visible loss of non‑critical functionality; no silent corruption (contrast with escalation/abort rules in `references/analysis/failure-taxonomy.md:33-117`).
    - **Unrecoverable / Silent Corruption**: correctness cannot be guaranteed without human intervention, or risk of silent data loss/corruption (maps to escalation/abort guidance in `references/analysis/failure-taxonomy.md:79-117`).
    **Decision Criteria (apply in order, verbatim):**
    1) Human intervention required → Unrecoverable / Silent Corruption
    2) Deterministic automated recovery with bounded retries/backoff/replan → Recoverable
    3) Otherwise, explicit reduced‑capability mode with no corruption → Graceful Degradation
  - Classification rules (apply per candidate × failure type):
    - Recoverable: automatic retry/backoff/replan succeeds without human intervention and without data loss.
    - Graceful degradation: system continues with reduced functionality, preserves integrity, and documents limitations; no human intervention required.
    - Unrecoverable / silent corruption: cannot safely proceed without human intervention OR risk of undetected data loss/corruption; must escalate or abort.
    - Human intervention required = failure signal (mark explicitly in matrix cell).
  - Flag where human intervention is required and mark as failure signal.

  **Must NOT do**:
  - Do not omit any failure category from the taxonomy.

  **Recommended Agent Profile**:
  - **Category**: unspecified-high
  - **Skills**: `content-research-writer`
  - **Skills Evaluated but Omitted**:
    - `data-analysis`: Not required for qualitative matrix.

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 7
  - **Blocked By**: Task 2

  **References**:
  - `references/analysis/failure-taxonomy.md:33-117` — failure categories + recovery rules
  - `references/analysis/opencode-session-runtime.md:143-217` — doom‑loop + permission gates

  **Acceptance Criteria**:
  - Matrix includes all eight failure categories by name.
  - Every candidate family has a classification per failure type.
  - Classification rules are stated verbatim in the matrix section.
  - External citation cap check passes (<=30%).
  - Decision Criteria appear verbatim in the matrix section.


- [x] 5. Identify anti‑patterns and rejected designs

  **What to do**:
  - Enumerate latent anti‑patterns (prompt‑sequencing, agent‑driven control flow, unbounded context, tool calls without validation, recovery by model judgment).
  - For each rejected design, cite evidence and explain violation of non‑negotiables.

  **Must NOT do**:
  - Do not leave rejections without evidence‑based rationale.

  **Recommended Agent Profile**:
  - **Category**: writing
  - **Skills**: `content-research-writer`
  - **Skills Evaluated but Omitted**:
    - `coding-patterns`: Not needed.

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 7
  - **Blocked By**: Task 2

  **References**:
  - `references/analysis/opencode-session-runtime.md:37-59` — tool lifecycle + validation
  - `references/analysis/ohmyopencode-context-recovery.md:119-154` — context handling constraints
  - `references/analysis/openspec-opsx-artifact-flow.md:47-76` — workflow‑as‑code determinism

  **Acceptance Criteria**:
  - Rejected designs section includes explicit anti‑pattern linkage.
  - Each rejection cites analysis evidence.

- [x] 6. Inventory integration opportunities with existing tools

  **What to do**:
  - Map subsystems to existing tools: beads (state sync/repair), ast‑grep (structural analysis), MCP tools (capability discovery/validation), TUI frameworks (Bubbletea/OpenTUI/etc.).
  - Identify gaps only when evidence shows constraints violations.

  **Must NOT do**:
  - Do not propose bespoke replacements without citing evidence of insufficiency.

  **Recommended Agent Profile**:
  - **Category**: writing
  - **Skills**: `content-research-writer`
  - **Skills Evaluated but Omitted**:
    - `ui-design`: Not a UI build.

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 7
  - **Blocked By**: Task 2

  **References**:
  - `references/analysis/beads-data-sync.md:9-37` — sync layers
  - `references/analysis/ast-grep-structural-search.md:10-29` — structural tooling
  - `references/analysis/mcp-protocol-tooling.md:10-40` — tool discovery/validation
  - `references/analysis/bubbletea-tui-loop.md:10-38` — TUI event loop

  **Acceptance Criteria**:
  - Tool integration list includes beads, ast‑grep, MCP, and TUI frameworks.
  - Each mapping includes rationale and citations.

- [x] 7. Unresolved design tensions & final coherence pass

  **What to do**:
  - Add unresolved tensions for Phase 2 (e.g., determinism vs flexibility, centralized vs distributed orchestration, context push vs pull).
  - Ensure no final architecture is implied; verify section completeness and citation density.
  - Run automated checks from Verification Strategy.

  **Must NOT do**:
  - Do not add final recommendations or binding contracts.

  **Recommended Agent Profile**:
  - **Category**: writing
  - **Skills**: `content-research-writer`
  - **Skills Evaluated but Omitted**:
    - `architecture-patterns`: Not needed for final pass.

  **Parallelization**:
  - **Can Run In Parallel**: NO
  - **Parallel Group**: Wave 3 (final)
  - **Blocks**: None
  - **Blocked By**: Tasks 3–6

  **References**:
  - `references/analysis/index.md:169-178` — citation density guidance
  - `references/analysis/failure-taxonomy.md:33-117` — failure categories to re‑check coverage

  **Acceptance Criteria**:
  - All required sections present and populated.
  - Automated checks pass.
  - External citation percentage check reports <= 30%.

---

## Commit Strategy

- Commit not required (documentation planning only).

---

## Success Criteria

- `DESIGN_RESEARCH.md` exists in repo root with all mandatory sections.
- ≥2 candidates per subsystem, with explicit tradeoffs and evidence citations.
- Failure–architecture matrix covers all taxonomy categories.
- Rejected designs list includes anti‑pattern justifications.
- Integration opportunities explicitly tie to existing tools.
- Unresolved tensions captured for Phase 2.
