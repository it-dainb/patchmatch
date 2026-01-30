# PatchMatch Architecture Specification Plan

## TL;DR

> **Quick Summary**: Produce a binding `ARCHITECTURE.md` that collapses Phase 1 alternatives into one deterministic workflow-as-code architecture (DAG-first with strict per-node FSM), enforces bounded agents, executable recovery policy, and auditable replayability.
>
> **Deliverables**:
> - `ARCHITECTURE.md` system specification (canonical section order)
> - Deterministic policy mappings (failure taxonomy → recovery actions)
> - Formal interface definitions (orchestrator–agent contract, tool invocation)
>
> **Estimated Effort**: Medium
> **Parallel Execution**: YES — 2 waves
> **Critical Path**: Gather evidence → Draft architecture sections → Integrate failure policy & flows → Verify compliance against guardrails

---

## Context

### Original Request
Define a single, fixed PatchMatch system architecture as a deterministic workflow-as-code orchestration engine with bounded LLM agents. The architecture must integrate existing mechanisms (beads, ast-grep, MCP, Bubbletea) when admissible, encode failure taxonomy as executable policy, and specify control, context, tool, verification, recovery, observability, and security models. Output must be a binding `ARCHITECTURE.md` with canonical section order.

### Interview Summary
**Key Decisions (Fixed):**
- **Control model**: DAG-first global workflow. Each DAG node governed by a strict FSM for tool lifecycle + agent interaction.
- **Context assembly**: Hybrid — deterministic push baseline + explicit pull nodes for scoped retrieval with hard token/file caps.
- **Validation posture**: Hybrid — defensive validation on all irreversible transitions; optimistic execution only inside reversible states.
- **CLI/TUI scope**: Inspection + recovery actuator only (resume/abort/retry/replan/rollback). Never primary sequencing.
- **Invariant**: Serial implementation only — forbid parallel patch-producing agents. Parallelism only for read-only analysis/verification.
- **Citation policy**: analysis docs binding; external URLs ≤30% of citations.
- **Document structure**: canonical order aligned to subsystems → flows → invariants (provided by user).

**Canonical Section Order (Binding):**
1. Purpose & Phase Context
2. Global Principles & Non-Negotiable Invariants
3. Control Model (DAG/FSM semantics, state transitions)
4. Subsystems (Orchestrator, Context Assembly, Planning, Execution, Verification, Recovery, Observability, Persistence, CLI/TUI)
5. Agent Boundary Contract
6. Context Control Model
7. Tool Invocation Framework
8. Failure Taxonomy → Recovery Mapping
9. Flows (Execution, Data, Context, Failure, Recovery)
10. Security & Trust Boundaries
11. Determinism & Replayability Guarantees
12. Forbidden Behaviors

**Research Findings (Evidence Sources):**
- Phase 1: `DESIGN_RESEARCH.md` (guardrails, candidates, failure matrix).
- Failure taxonomy: `references/analysis/failure-taxonomy.md` (8 classes; recovery actions). 
- MCP spec (2025-11-25): tools capability/list/call, capability negotiation, cancellation, JSON Schema 2020-12, tool error semantics. 
- ast-grep: deterministic structural search with strictness levels; Find→Rewrite→Patch model.
- Bubbletea: Elm architecture (Init/Update/View), message-driven updates, async Cmds.
- OpenSpec OPSX: deterministic DAG ordering and completion semantics.
- VC labels: state machine for mission workflow.
- Beads: persistence, sync, recovery via daemon and 3-way merge.

**Oracle Guidance (Integrated):**
- DAG immutability during execution; replan produces new DAG version.
- CLI/TUI actions are declarative recovery intents validated by orchestrator.
- Capture nondeterministic inputs (timestamps/external fetches); pin tool versions/args.
- Define explicit flows for replan, rollback, escalation, replay; add verification gates for irreversible transitions.

**Admissible Tool Integration Criteria (Binding):**
- **Determinism**: tool behavior is deterministic given same inputs OR outputs can be captured and replayed (hash + provenance).
- **Observability**: tool emits structured outputs and error signals that can be logged; no opaque side effects.
- **Recovery**: tool failures map to deterministic recovery actions; tool has explicit cancellation/timeouts or is wrapped.
- **Trust boundary**: tool does not require unscoped access beyond declared inputs; no implicit cross-task state.
- **Mutation control**: tool must not mutate state outside orchestrator-sanctioned paths.

---

## Work Objectives

### Core Objective
Produce a binding `ARCHITECTURE.md` that formalizes PatchMatch’s deterministic workflow-as-code architecture and makes incorrect agent behavior structurally impossible through explicit control-flow, contracts, and recovery policy.

### Concrete Deliverables
- `ARCHITECTURE.md` with canonical section order and fixed control model.
- Deterministic state semantics: DAG versioning + per-node FSM transitions.
- Orchestrator–agent contract schema and enforcement rules.
- Context control model (push baseline + pull nodes with caps).
- Tool invocation framework (MCP schema validation, tool constraints).
- Failure taxonomy policy mapping (retry/backoff/replan/escalate/abort).
- Flows: execution, data, context, failure, recovery.
- Observability & replayability guarantees and security/trust boundaries.
- Evidence map appendix embedded in `ARCHITECTURE.md` (table format).

### Definition of Done
- [x] `ARCHITECTURE.md` exists at repo root with canonical section order.
- [x] All required subsystems explicitly defined with deterministic transitions.
- [x] Failure taxonomy is encoded as executable policy with mappings to actions.
- [x] Integration points for beads/ast-grep/MCP/Bubbletea are explicitly bounded and justified.
- [x] CLI/TUI scope is restricted to inspection + recovery intents.
- [x] Serial patch-producing agent invariant is explicit.
- [x] Citations follow policy (analysis docs binding, external ≤30%).

### Must Have
- Single control model (DAG-first + per-node FSM).
- Explicit recovery mapping for all 8 failure classes.
- Determinism + replayability requirements.
- Explicit security/trust boundaries.

### Must NOT Have (Guardrails)
- No prompt-driven sequencing or agent-driven control flow.
- No unbounded context propagation.
- No CLI/TUI sequencing or goal injection.
- No parallel patch-producing agents.

---

## Verification Strategy (Manual Spec Verification)

**Decision**: Manual verification only (architecture document).

**Verification Procedure**:
- Confirm `ARCHITECTURE.md` has canonical section order and includes all required sections.
- Confirm all 10 subsystems are addressed explicitly.
- Confirm failure taxonomy mapping includes 8 classes and deterministic recovery actions.
- Confirm determinism, replayability, and trust boundaries are explicitly stated.
- Confirm citations meet policy (analysis docs binding; external URLs ≤30%).
- Citation ratio method: count total citations; external citations must be ≤30% of total count (by number of citations).
- Citation format for `ARCHITECTURE.md`: Inline citations using `references/analysis/<file>.md:line-range` or explicit external URL per statement. Format: `(source: references/analysis/NAME.md:Lx-Ly)`; for external: `(source: https://... )`.

---

## Execution Strategy

### Parallel Execution Waves

Wave 1 (Evidence & Outline):
├── Task 1: Compile required citations + evidence mapping
└── Task 2: Draft architecture skeleton with canonical order

Wave 2 (Integration & Validation):
├── Task 3: Fill subsystem specs + contracts
├── Task 4: Encode failure policy + flows
└── Task 5: Validate against guardrails + finalize

Critical Path: Task 1 → Task 2 → Task 3 → Task 4 → Task 5

---

## TODOs

- [x] 1. Compile evidence map and citations for PatchMatch architecture

  **What to do**:
  - Identify relevant citations from `DESIGN_RESEARCH.md` and `references/analysis/*` for each subsystem.
  - Include external citations only where necessary (MCP, ast-grep, Bubbletea) and track ≤30%.
  - Produce an Evidence Map appendix in `ARCHITECTURE.md` with table columns: Section | Claim | Citation(s) | Notes.

  **Must NOT do**:
  - Introduce citations from non-authoritative sources not in analysis docs without justification.

  **Recommended Agent Profile**:
  - **Category**: writing
    - Reason: citation mapping and structured doc preparation.
  - **Skills**: [`content-research-writer`]
    - `content-research-writer`: ensures citations and structured reasoning.

  **Parallelization**:
  - Can Run In Parallel: YES (Wave 1)
  - Blocks: Tasks 2–5

  **References**:
  - `DESIGN_RESEARCH.md` — Phase 1 evidence baseline
  - `references/analysis/failure-taxonomy.md` — failure class definitions
  - `references/analysis/opencode-session-runtime.md` — tool lifecycle FSM patterns
  - `references/analysis/openspec-opsx-artifact-flow.md` — DAG execution patterns
  - `references/OpenSpec/src/core/artifact-graph/graph.ts` — deterministic topological ordering
  - `references/OpenSpec/src/core/artifact-graph/state.ts` — completion detection semantics
  - `references/analysis/openspec-verify-validation.md` — validation gates
  - `references/vc/internal/labels/state_machine.go` — label-driven state machine transitions
  - `references/analysis/beads-data-sync.md` + `beads-conflict-repair.md` — persistence and recovery
  - `references/analysis/mcp-protocol-tooling.md` — MCP tool contracts
  - `references/analysis/ast-grep-structural-search.md` — ast-grep deterministic matching
  - `references/analysis/bubbletea-tui-loop.md` — Bubbletea event loop invariants
  - MCP spec (2025-11-25):
    - https://modelcontextprotocol.io/specification/2025-11-25/server/tools
    - https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle
    - https://modelcontextprotocol.io/specification/2025-11-25/basic/utilities/cancellation
    - https://modelcontextprotocol.io/specification/2025-11-25/basic
    - https://modelcontextprotocol.io/specification/2025-11-25/schema
  - ast-grep docs:
    - https://ast-grep.github.io/advanced/match-algorithm.html
    - https://ast-grep.github.io/advanced/find-n-patch.html
  - Bubbletea docs (optional; use analysis doc as primary):
    - https://pkg.go.dev/github.com/charmbracelet/bubbletea?tab=doc

  **Acceptance Criteria**:
  - Evidence map includes at least one binding reference per subsystem.
  - External citations ≤30% of total.
  - Evidence Map Appendix exists in `ARCHITECTURE.md` using the specified table columns.

- [x] 2. Draft `ARCHITECTURE.md` skeleton in canonical section order

  **What to do**:
  - Create section headings exactly per user-defined canonical order.
  - Add placeholders for each subsystem and flow category.

  **Must NOT do**:
  - Reorder or omit sections.

  **Recommended Agent Profile**:
  - **Category**: writing
  - **Skills**: [`content-research-writer`]

  **Parallelization**:
  - Can Run In Parallel: YES (Wave 1)
  - Blocked By: Task 1

  **References**:
  - Canonical order from user decision (documented in draft)

  **Acceptance Criteria**:
  - `ARCHITECTURE.md` includes all canonical sections in order.

- [x] 3. Specify control model and subsystem interfaces

  **What to do**:
  - Define DAG semantics and per-node FSM states.
  - Specify orchestrator–agent contract schema and authority boundaries.
  - Define subsystem responsibilities and invariants for orchestration, context, planning, execution, verification, recovery, persistence, observability, CLI/TUI.
  - Use a required table format for FSM state set in `ARCHITECTURE.md`:
    - Columns: FSM State | Entry Conditions | Allowed Transitions | Exit Conditions | Irreversible? | Verification Gate
  - Define contract schema format as a structured table in `ARCHITECTURE.md`:
    - Columns: Field | Type | Required | Source | Description | Validation Rule

  **Must NOT do**:
  - Allow agent-controlled sequencing or mutable DAG execution.

  **Recommended Agent Profile**:
  - **Category**: unspecified-high
  - **Skills**: [`architecture-patterns`]

  **Parallelization**:
  - Can Run In Parallel: NO (Wave 2)
  - Blocked By: Tasks 1–2

  **References**:
  - `references/analysis/openspec-opsx-artifact-flow.md` — DAG execution patterns
  - `references/OpenSpec/src/core/artifact-graph/graph.ts` — topo ordering
  - `references/OpenSpec/src/core/artifact-graph/state.ts` — completion semantics
  - `references/vc/internal/labels/state_machine.go` — state transitions
  - `references/analysis/opencode-session-runtime.md` — tool lifecycle FSM
  - `references/analysis/beads-data-sync.md` — persistence model
  - `references/analysis/beads-conflict-repair.md` — deterministic recovery

  **Acceptance Criteria**:
  - Control model defined as DAG-first with per-node FSM.
  - Orchestrator–agent contract schema specified and enforcement rules stated.
  - FSM state table exists with required columns.
  - Contract schema table exists with required columns.

- [x] 4. Encode failure taxonomy into executable recovery policy

  **What to do**:
  - Map all 8 failure classes to deterministic actions (retry/backoff/replan/escalate/abort).
  - Use a required table format in `ARCHITECTURE.md`:
    - Columns: Failure Class | Trigger Signals | Deterministic Action | Retry/Backoff Bounds | Escalation Condition | Abort Condition | Recovery Flow Node
  - Define bounded retry/backoff rules and escalation triggers.
  - Specify replan flow as new DAG version; rollback and replay flows.

  **Must NOT do**:
  - Leave recovery to agent judgment.

  **Recommended Agent Profile**:
  - **Category**: ultrabrain
  - **Skills**: [`architecture-patterns`]

  **Parallelization**:
  - Can Run In Parallel: NO (Wave 2)
  - Blocked By: Tasks 1–3

  **References**:
  - `references/analysis/failure-taxonomy.md`
  - `references/analysis/ohmyopencode-context-recovery.md`

  **Acceptance Criteria**:
  - All 8 failure classes listed with deterministic action mapping and required table columns.
  - Replan/rollback/escalation/replay flows explicitly defined.

- [x] 5. Finalize observability, replayability, security, and guardrails

  **What to do**:
  - Define event logs, state snapshots, and replay semantics.
  - Specify security/trust boundaries between orchestrator, agents, tools.
  - List forbidden behaviors and invariants.

  **Must NOT do**:
  - Leave observability or trust boundaries implicit.

  **Recommended Agent Profile**:
  - **Category**: unspecified-high
  - **Skills**: [`architecture-patterns`]

  **Parallelization**:
  - Can Run In Parallel: NO (Wave 2)
  - Blocked By: Tasks 3–4

  **References**:
  - `references/analysis/opencode-session-runtime.md`
  - `references/analysis/beads-daemon-rpc.md`
  - `references/analysis/bubbletea-tui-loop.md`

  **Acceptance Criteria**:
  - Observability + replayability mechanisms clearly defined.
  - Security/trust boundaries explicitly stated.

---

## Commit Strategy

No git commits requested in this plan.

---

## Success Criteria

- `ARCHITECTURE.md` conforms to canonical order and specifies all required subsystems.
- Deterministic control model, bounded agent contracts, and executable recovery policies are explicit.
- All guardrails and forbidden behaviors are enumerated.
- Citations comply with policy (analysis docs binding; external URLs ≤30%).
