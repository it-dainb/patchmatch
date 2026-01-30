# Draft: PatchMatch implementation (ARCHITECTURE.md binding)

## Requirements (confirmed)
- Implement PatchMatch strictly according to `ARCHITECTURE.md` as binding/authoritative.
- No design deviations without explicit amendment to `ARCHITECTURE.md`.
- Enforce deterministic control flow in code (DAG + per-node FSM), never prompt-driven sequencing.
- Enforce bounded agents with strict authority scopes; agents operate only within contracts and curated context.
- Human input during execution is treated as failure/recovery signal, not control flow.
- Integrate all existing tools/mechanisms named in `ARCHITECTURE.md` (beads, ast-grep, MCP tools, TUI frameworks) unless replacement explicitly authorized.
- Implement subsystems as specified (orchestrator/control, context assembly, agent boundary/invocation, tool integration, failure detection/recovery, verification/gating, observability/persistence, CLI/TUI).
- Multi-step workflows encoded as deterministic programs (DAG/FSM) per spec; agent outputs treated as data only.
- Tool integration must include capability discovery, contract checking, sandboxing, result normalization, bounded/logged/replayable calls.
- Failure handling implemented as executable logic from failure taxonomy; deterministic recovery with checkpoints and resumability.
- Verification gates enforced exactly; no terminal success without all gates; failures route to recovery.
- Observability/replayability: record state transitions, context assemblies, agent/tool calls, failures, recovery actions; support replay from logs/snapshots.
- Security/trust boundaries enforced; agents cannot execute arbitrary shell commands, access undeclared files, or mutate orchestration state; tool sandboxing enforced.
- CLI/TUI per spec for inspection and recovery only; human input is exception/inspection, not control loop.
- Success = runnable system auditable vs `ARCHITECTURE.md`, demonstrating determinism, reproducibility, and recovery under induced failures.
- Explicitly prohibit inventing new control models, prompt-driven sequencing, weakened boundaries, bypassed recovery, or reinterpretation of architecture.
- Implementation language/runtime: TypeScript/Node.
- Test strategy: TDD with new test infrastructure if absent.
- Packaging/entrypoint: daemon + CLI.
- Source location: create `/src` at repo root.
- Dependencies: allowed to add new npm deps.
- Recovery demos: cover all 8 failure classes.
- Toolchain: npm.
- Test framework: vitest (TDD).
- TUI framework: Ink (Node TUI).
- Daemon transport: Unix socket IPC.
- MCP integration: official TypeScript MCP SDK (`@modelcontextprotocol/*`).
- Node runtime target: 20 LTS.
- MCP SDK version: latest (pin at time of implementation).
- Determinism scope includes timestamp capture for replay.
- Persistence/logs stored under `.patchmatch/`.
- CLI/TUI done includes status/logs/recovery views + `--json` output.
- IPC protocol: JSON-RPC 2.0 over Unix socket (planner decision).

## Technical Decisions
- `ARCHITECTURE.md` is the binding implementation contract.

## Research Findings
- No direct PatchMatch subsystem implementation found in repo; architecture/spec is in `ARCHITECTURE.md` and `DESIGN_RESEARCH.md`.
- Existing code relevant to subsystems appears only under `/references` (e.g., orchestration/recovery patterns in `references/vc/...`, beads recovery utilities, opencode tool tests). PatchMatch core appears spec-only today.
- CLI/TUI framework references: Bubbletea examples and tutorials under `references/bubbletea/**` (TUI loop pattern references).
- Tooling references: MCP protocol details under `references/mcp-typescript-sdk/**` and analysis doc `references/analysis/mcp-protocol-tooling.md`.
- AST tooling references: ast-grep official docs in `references/ast-grep/**` and analysis doc `references/analysis/ast-grep-structural-search.md`.
- Test infrastructure for PatchMatch itself not found; tests exist only in reference projects under `/references`.
- MCP protocol requirements (official spec): JSON-RPC 2.0 message framing with non-null IDs for requests; initialize handshake mandatory; capabilities must be negotiated; schema validation uses JSON Schema 2020-12; cancellation via notifications/cancelled (initialize cannot be cancelled); tool results support structuredContent with outputSchema validation.
- Bubbletea TUI loop pattern references and ast-grep integration guidance captured in reference docs (see `references/bubbletea/**`, `references/analysis/bubbletea-tui-loop.md`, `references/analysis/ast-grep-structural-search.md`).
- Oracle review: plan should be contract-first (FSM/DAG/tool/agent/event log) to avoid drift; explicitly encode guardrails (no prompt sequencing, bounded agent calls, deterministic recovery, auditable replay); sequence core engine before CLI/TUI; ensure event log schema for replay; pin MCP SDK version.

## Open Questions
- None outstanding.

## Scope Boundaries
- INCLUDE: All subsystems and interfaces defined in `ARCHITECTURE.md` with faithful mapping to code modules.
- EXCLUDE: Any architectural deviation without explicit amendment to `ARCHITECTURE.md`.
