# PatchMatch LLM Integration (OpenAI-first, Pluggable Providers)

## TL;DR

> **Quick Summary**: Add the missing LLM “brain” to PatchMatch by implementing a pluggable provider interface (OpenAI first) with a unified internal message schema, a streaming-capable agent loop, and tight integration with existing DAG/FSM orchestration, tool registry, recovery, and verification gates.
>
> **Deliverables**:
> - OpenAI provider plugin using official SDK + streaming tool-call arguments
> - Unified internal message/tool schema + message builder
> - Agent loop wired into `DispatchAgent/ExecuteTool/CollectResult`
> - System prompt derived from `/references/` patterns
> - Config/CLI overrides (CLI > env > config)
> - Unit + integration + E2E tests for LLM loop and tool-calls
>
> **Estimated Effort**: Large
> **Parallel Execution**: YES — 3 waves
> **Critical Path**: Schema & provider → Agent loop → Executor wiring → Verification/Recovery → E2E

---

## Context

### Original Request
PatchMatch already has a deterministic DAG+FSM orchestrator but **no LLM integration**. Build a pluggable provider system (OpenAI first) with a **unified internal message schema**, **streaming tool-call support**, **DAG-aware parallel tool calls**, and **official SDKs only**. Also craft a superior system prompt based on `/references/` agents.

### Interview Summary
- Provider architecture: **pluggable plugin-style**, OpenAI first
- Internal format: **unified schema**, adapters translate to provider formats
- Tool calls: **parallel** where DAG allows
- Streaming: **required in v1**
- Tests: **automated unit/integration**
- Config priority: **CLI > env > config file**

### Research Findings
- Integration points: `/src/execution/executor.ts`, `/src/execution/boundary.ts`, `/src/tools/registry.ts`, `/src/context/registry.ts`, `/src/contracts/*.schema.ts`, `/src/persistence/database.ts`
- Existing verification gates: `/src/verification/*` (structural + semantic)
- Event logging schema: `/src/contracts/event.schema.ts`
- OpenAI + Anthropic official tool-calling docs (OpenAI Responses API & tool-call streaming)
- Prompt patterns extracted into `.sisyphus/drafts/prompt-synthesis.md`

### Metis Review (Gaps Addressed in Plan)
- **API target needs explicit lock** (OpenAI Responses vs Chat Completions)
- **Canonical internal message schema** must be defined first
- **Streaming tool-call buffer rules** must be explicit
- **Scope creep**: keep v1 **OpenAI only**
- **Automated verification** must be agent-executable

---

## Work Objectives

### Core Objective
Implement a streaming-capable OpenAI provider and agent loop that integrates with PatchMatch’s existing DAG/FSM, tool registry, and verification/recovery subsystems.

### Concrete Deliverables
- New LLM contracts + unified message schema
- OpenAI provider (official SDK)
- Agent loop + tool-call executor
- System prompt text derived from `/references/`
- Config + CLI override path (CLI > env > config)
- Unit/integration/E2E tests
- Documentation updates

### Definition of Done
- [ ] All new tests pass (`npm test`)
- [ ] `npm run build` (tsc) succeeds
- [ ] LLM agent loop executes tool calls and logs events
- [ ] Streaming tool-call arguments handled correctly
- [ ] Configuration precedence verified (CLI > env > config)
- [ ] Streaming tool-call tests validate `delta` + `done` handling

### Must Have
- Official OpenAI SDK integration
- Unified internal message schema with Zod validation
- Streaming tool-call support

### Must NOT Have (Guardrails)
- No Anthropic provider in v1
- No manual verification steps in acceptance criteria
- No bypass of verification gates or FSM transitions
- No parallel patch-node execution (existing rule)

---

## Verification Strategy (MANDATORY)

### Test Decision
- **Infrastructure exists**: YES (vitest, tsc)
- **User wants tests**: YES (automated unit/integration)
- **Framework**: vitest
- **QA approach**: Tests-after (default unless changed)

### Automated Verification (Agent-Executable)
- `npm test` → all tests pass
- `npm run build` → exit code 0
- Specific tests for streaming and config precedence (see tasks)

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Start Immediately):
├── Task 1: Decide OpenAI API target + internal schema
├── Task 2: Add LLM contracts + provider interface
└── Task 3: Config & CLI override pipeline

Wave 2 (After Wave 1):
├── Task 4: OpenAI provider (streaming)
├── Task 5: Message builder + system prompt
└── Task 6: Tool-call parser/executor

Wave 3 (After Wave 2):
├── Task 7: Agent loop + executor wiring
├── Task 8: Recovery + verification integration
└── Task 9: Integration/E2E tests + docs

Critical Path: Task 1 → Task 2 → Task 4 → Task 7 → Task 9
```

---

## TODOs

> Every task includes: what to do, what not to do, references, and automated verification.

### 1) Lock API Target + Unified Schema (Resolved)

**What to do**:
- Use **OpenAI Responses API** for v1
- Define canonical internal schema shape (roles, tool_calls, tool_results, streaming delta aggregation)
- **Streaming buffer rule**: buffer tool-call arguments until full JSON is complete
  - Completion detection: `response.function_call_arguments.done` event
  - Accumulation: concatenate `response.function_call_arguments.delta` strings
  - On invalid JSON: reject tool call and trigger recovery error class `schema_validation`
  - Multiple tool calls: track by `call_id` from `response.output_item.added`
- Document these decisions in new schema file comments
 - Default sessionId format: `${runId}:${nodeId}` for context/tool correlation

**Must NOT do**:
- Implement multiple OpenAI APIs in v1
- Skip decision — downstream mapping depends on this

**Recommended Agent Profile**:
- **Category**: ultrabrain
  - Reason: architecture decision impacting entire LLM loop
- **Skills**: []
  - No skills required (no git, no UI)

**Parallelization**:
- Can Run In Parallel: YES
- Parallel Group: Wave 1
- Blocks: Tasks 2, 4, 5, 6, 7

**References**:
- `/src/contracts/tool.schema.ts` — tool request/response shape already used in system
- `/src/context/types.ts` — current internal `Message` type (role/content)
- OpenAI tool-calling docs (Responses API vs Chat Completions)

**Acceptance Criteria**:
- Decision explicitly recorded in schema comments
- Internal schema fields named and mapped to provider fields

---

### 2) Add LLM Contracts + Provider Interface

**What to do**:
- Create `src/contracts/llm.schema.ts` (unified internal schema)
- Define provider interface in `src/llm/provider.ts`
- Add Zod validation for tool-call/output blocks
 - Add contract for LLM config payload (provider/model/baseUrl/apiKey/stream)

**Must NOT do**:
- Reuse provider-specific schemas directly in core
- Skip Zod validation for tool-call payloads

**Recommended Agent Profile**:
- **Category**: ultrabrain
  - Reason: cross-cutting type/system design
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: YES
- Parallel Group: Wave 1
- Blocked By: Task 1
- Blocks: Tasks 4–7

**References**:
- `/src/contracts/agent.schema.ts` — agent contract structure
- `/src/contracts/tool.schema.ts` — tool request/result validation
- `/src/contracts/event.schema.ts` — logging events
- `/src/contracts/intent.schema.ts` — intent payload (may need extension for config passthrough)

**Acceptance Criteria**:
- `npm test -- src/contracts/llm.schema.test.ts` → PASS
- `npm run build` → PASS

---

### 3) Config & CLI Override Pipeline

**What to do**:
- Extend config schema to include `llm` section (provider, model, base_url, apiKey)
- Implement precedence: **CLI > env > config file**
- CLI entrypoint: `src/cli.ts` parses argv; add `--provider`, `--model`, `--base-url`, `--api-key` to `run` command
- Env vars (explicit): `PATCHMATCH_LLM_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL`
- Config file: extend `ConfigSchema` (`src/contracts/config.schema.ts`) and load via `src/persistence/config-loader.ts`
- Pass resolved config through `cli.submitIntent()` RPC payload so daemon can store in run/session context
- Wire daemon to accept LLM config in `daemon.submitIntent` params (update RPC schema if needed)
- Decide payload strategy:
   - Option A: extend `IntentSchema` to include `llm` config
   - Option B: keep `IntentSchema` unchanged and pass `llmConfig` separately in RPC params
 - **Chosen: Option B** — keep `IntentSchema` unchanged; pass `llmConfig` separately in RPC params
 - RPC payload shape (explicit):
   ```json
   {
     "intent": { "requestId": "...", "goal": "...", "constraints": [], "subsystems": [], "acceptance": [] },
     "llmConfig": {
       "provider": "openai",
       "model": "gpt-4.1",
       "baseUrl": "https://api.openai.com/v1",
       "apiKey": "<resolved>" ,
       "stream": true
     }
   }
   ```
 - Persist resolved LLM config **per run** in daemon state (e.g., `DaemonServer` instance map keyed by runId)

**Must NOT do**:
- Hardcode API keys in code
- Ignore precedence rules

**Recommended Agent Profile**:
- **Category**: unspecified-high
  - Reason: multi-file config integration, not pure logic
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: YES
- Parallel Group: Wave 1
- Blocks: Task 7 (runtime config)

**References**:
- `/src/contracts/config.schema.ts` — existing config structure
- `/src/persistence/config-loader.ts` — config load flow
- `/src/cli.ts` — CLI argv parsing + run command
- `/src/cli/cli-commands.ts` — RPC call shape
- `/src/daemon/daemon-server.ts` — RPC handlers (submitIntent)
- `/src/contracts/intent.schema.ts` — intent payload (currently no LLM fields)

**Acceptance Criteria**:
- `npm test -- src/persistence/config-loader.test.ts` → PASS
- New CLI precedence test: CLI overrides env overrides config
- RPC submitIntent test asserts `{ intent, llmConfig }` payload shape
- Daemon submitIntent stores `llmConfig` under runId and exposes to executor

---

### 4) Implement OpenAI Provider (Streaming)

**What to do**:
- Add OpenAI provider using official `openai` npm package: https://www.npmjs.com/package/openai
- Support streaming tool-call arguments (buffer until completion)
- Map OpenAI responses to unified internal schema

**Must NOT do**:
- Add non-OpenAI providers in v1
- Execute tool calls before streaming args complete
- Implement a custom OpenAI HTTP client (use the official SDK)

**Recommended Agent Profile**:
- **Category**: ultrabrain
  - Reason: API integration + streaming semantics
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: YES
- Parallel Group: Wave 2
- Blocked By: Task 2
- Blocks: Task 7

**References**:
- OpenAI Responses API docs:
  - https://platform.openai.com/docs/guides/function-calling?api-mode=responses
  - https://platform.openai.com/docs/guides/streaming-responses
  - https://platform.openai.com/docs/api-reference/responses-streaming
  - https://platform.openai.com/docs/guides/function-calling#streaming
- `/src/contracts/llm.schema.ts` (from Task 2)

**Acceptance Criteria**:
- `npm test -- src/llm/providers/openai.test.ts` → PASS
- Streaming test shows tool args not executed until complete

---

### 5) Message Builder + System Prompt

**What to do**:
- Build message assembly pipeline using `ContextRegistry.inject()`
- Add system prompt derived from `.sisyphus/drafts/prompt-synthesis.md`
- Allow prompt override via config

**Must NOT do**:
- Ignore context truncation rules
- Hardcode prompt without config override

**Recommended Agent Profile**:
- **Category**: writing
  - Reason: prompt crafting + structured instructions
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: YES
- Parallel Group: Wave 2
- Blocked By: Task 2
- Blocks: Task 7

**References**:
- `/src/context/registry.ts` — context injection
- `/src/context/truncation.ts` — truncation logic
- `.sisyphus/drafts/prompt-synthesis.md` — prompt guidance

**Acceptance Criteria**:
- `npm test -- src/llm/prompt-builder.test.ts` → PASS
- Prompt includes identity, constraints, tools, output format sections

---

### 6) Tool-Call Parser + Executor

**What to do**:
- Parse tool calls from LLM responses into `ToolRequest` objects
- Populate required fields from context:
  - `args`: tool-call JSON arguments (validated)
  - `ctx`: derive from `ToolContext` (`src/execution/tool-context.ts`) + agent context (nodeId, sessionId)
  - `timeoutMs`: default from `ToolContext.timeoutMs` or per-tool override
  - `abortSignalId`: map from agent handle abort controller (if present)
- Validate tool calls via Zod schema
- Execute tool calls via `ToolRegistry.executeTool()` with parallel grouping
- Parallelism rule: allow parallel tool calls **only within a single node execution** and **only when node type is `analysis`** (respect scheduler rule that patch nodes are serialized)

**Must NOT do**:
- Skip schema validation
- Execute tool calls not in allowed tools

**Recommended Agent Profile**:
- **Category**: ultrabrain
  - Reason: core execution logic, correctness-critical
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: YES
- Parallel Group: Wave 2
- Blocked By: Task 2
- Blocks: Task 7

**References**:
- `/src/tools/registry.ts` — tool execution adapter
- `/src/contracts/tool.schema.ts` — tool request/result validation
- `/src/execution/boundary.ts` — authority scope checks
- `/src/execution/tool-context.ts` — ToolContext fields

**Acceptance Criteria**:
- `npm test -- src/llm/tool-executor.test.ts` → PASS
- Tool calls rejected if outside allowed tools

---

### 7) Agent Loop + Executor Wiring

**What to do**:
- Implement agent loop: LLM → tool calls → tool results → LLM
- Replace stubs in `/src/execution/executor.ts`
- Ensure FSM transitions and abort handling preserved
- Place verification gate **after** each LLM output and **before** tool execution
- Log events using `/src/observability/logger.ts` with `EventLogEntrySchema`
- Use `createAgentContext()` and pass through to DispatchAgent (no longer ignored)
- Create `ToolContext` via `createToolContext(handle, sessionId)` for tool calls
- Gate selection:
  - LLM responses validated against `llm.schema.ts`
  - Final `ExecutionResult.output` validated against node.outputSchema
 - **LLM config access path**: pass `llmConfig` from daemon run state into `AgentContext` (extend `AgentContext` type) and use inside agent loop/provider

**Must NOT do**:
- Bypass FSM states
- Ignore abort signals

**Recommended Agent Profile**:
- **Category**: ultrabrain
  - Reason: core orchestration integration
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: NO
- Parallel Group: Wave 3
- Blocked By: Tasks 3–6

**References**:
- `/src/execution/executor.ts` — stubs to replace
- `/src/execution/types.ts` — AgentContext + ExecutionResult
- `/src/orchestrator/scheduler.ts` — state transition expectations
- `/src/execution/tool-context.ts` — ToolContext helper
- `/src/observability/logger.ts` — event logging

**Acceptance Criteria**:
- `npm test -- src/execution/executor.test.ts` → PASS
- Agent loop handles tool calls and returns ExecutionResult

---

### 8) Recovery + Verification Integration

**What to do**:
- Map OpenAI errors into existing `classifyError()` categories
- Add verification gates for LLM output schema (`src/contracts/llm.schema.ts`) using `runGates()`
- Ensure `runGates()` is invoked between LLM response and tool execution (agent loop)
- Ensure failures trigger recovery strategies
- Add gate invocation before final `ExecutionResult` is returned (node output schema)

**Must NOT do**:
- Add new recovery classes without justification
- Skip verification gates

**Recommended Agent Profile**:
- **Category**: ultrabrain
  - Reason: error classification & safety gates
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: YES
- Parallel Group: Wave 3
- Blocked By: Task 7

**References**:
- `/src/recovery/classifier.ts` — error classification
- `/src/verification/gates.ts` — structural + semantic checks
- `/src/verification/structural.ts` — Zod-based validation

**Acceptance Criteria**:
- `npm test -- src/recovery/recovery.test.ts` → PASS
- `npm test -- src/verification/verification.test.ts` → PASS

---

### 9) Integration + E2E Tests + Docs

**What to do**:
- Add integration tests for full LLM loop
- Add E2E test for DAG node execution with tool calls
- Update README/ARCHITECTURE for LLM layer

**Must NOT do**:
- Require real API calls in CI (use mocks)
- Skip documentation updates

**Recommended Agent Profile**:
- **Category**: writing
  - Reason: documentation + test narratives
- **Skills**: []

**Parallelization**:
- Can Run In Parallel: NO
- Parallel Group: Wave 3
- Blocked By: Tasks 7–8

**References**:
- `/src/testing/e2e/orchestrator-flow.test.ts` — E2E flow pattern
- `/src/testing/integration.test.ts` — integration test patterns
- `/README.md`, `/ARCHITECTURE.md` — docs to update

**Acceptance Criteria**:
- `npm test -- src/testing/e2e/llm-orchestration.test.ts` → PASS
- `npm test -- src/testing/integration-llm.test.ts` → PASS
- Docs updated with LLM integration section

---

## Commit Strategy

| After Task | Message | Files | Verification |
|------------|---------|-------|--------------|
| 2 | `feat(llm): add unified schema + provider interface` | `src/contracts/llm.schema.ts`, `src/llm/provider.ts` | `npm test` |
| 4 | `feat(llm): implement openai provider` | `src/llm/providers/openai.ts` | `npm test` |
| 7 | `feat(execution): wire llm agent loop` | `src/execution/executor.ts` | `npm test` |
| 9 | `test(docs): add llm tests + docs` | tests + docs | `npm test` |

---

## Success Criteria

### Verification Commands
```bash
npm test
npm run build
```

### Final Checklist
- [ ] Unified internal message schema defined and validated
- [ ] OpenAI provider integrated with streaming tool calls
- [ ] Agent loop executes tools with proper authorization
- [ ] Verification + recovery gates enforced
- [ ] Config precedence verified (CLI > env > config)
- [ ] Docs updated

---

## Decisions Resolved

- **OpenAI API Target**: Responses API
- **Streaming Tool-Call Buffer Rule**: Buffer until full JSON is complete
  - Done signal: `response.function_call_arguments.done`
  - Delta accumulation: `response.function_call_arguments.delta`
- **RPC payload strategy**: Option B — keep `IntentSchema` unchanged; pass `llmConfig` in RPC params
- **LLM config scope**: per-run (stored by runId, injected into AgentContext)
