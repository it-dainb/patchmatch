# PatchMatch References Analysis Plan

## TL;DR

> **Quick Summary**: Produce a structured, citation-rich architectural analysis of all projects under `/storages/research/patchmatch/references`, using a fixed 17-section schema, with per-niche documents and a synthesizing `index.md` that extracts failure taxonomy and PatchMatch design constraints.  
> **Deliverables**:
> - `references/analysis/*.md` (multiple niche docs, one niche/corner-case per file)
> - `references/analysis/index.md` (synthesis + failure taxonomy + constraints)
> - Inline file:line citations (internal preferred) + external citations ≤30%  
> **Estimated Effort**: Large  
> **Parallel Execution**: YES — 3 waves  
> **Critical Path**: Inventory freeze → per-niche analyses → index synthesis → verification

---

## Context

### Original Request
Breadth-first then deep-dive architectural analysis of all tools, agents, and packages under `@references/` to inform PatchMatch. Produce multiple focused Markdown documents (one niche/corner case per file) plus `index.md` synthesis. Must cover execution/data flow, context control, tool/agent composition, CLI/TUI-only patterns, structure, observability, determinism, recovery, security, and verification gates. Include inline file:line citations; external citations allowed but ≤30% of total. Human intervention is a failure signal; multi-step procedures must be deterministic workflow-as-code; bounded agents.

### Interview Summary
**Key Discussions**:
- Fixed schema approved (17 sections).
- Verification rules chosen:
  - Each analysis file exists under `references/analysis/`.
  - Each section includes ≥1 inline file:line citation (internal preferred).
  - External citations limited to ≤30% of total.
  - `index.md` links to every niche doc.
  - Every normative judgment (good/bad/reject) cites ≥1 internal file.
  - Failure taxonomy entries link to ≥2 concrete observed failures.

**Research Findings** (representative internal references):
- Beads architecture: three-layer data model, JSONL+SQLite, daemon RPC, sync flow, collision prevention.
  - `references/beads/docs/ARCHITECTURE.md:5-190`
  - `references/beads/AGENTS.md:1-60`
- OpenSpec OPSX and artifact workflows + config injection.
  - `references/OpenSpec/docs/workflows.md:5-195`
  - `references/OpenSpec/docs/opsx.md:1-165`
  - `references/OpenSpec/docs/concepts.md:26-180`
- Superpowers SDD + context injection + skills core.
  - `references/superpowers/skills/subagent-driven-development/SKILL.md:6-210`
  - `references/superpowers/hooks/session-start.sh:1-50`
  - `references/superpowers/lib/skills-core.js:1-200`
- ast-grep CLI and AST-based structural search.
  - `references/ast-grep/README.md:17-120`
- External docs (ast-grep severity, match strictness, performance; beads docs): to be used sparingly per 30% cap.

### Metis Review (Gaps Addressed)
Metis flagged missing definitions for “observed failure,” inventory boundaries, and machine-checkable verification. The plan below adds explicit inventory freeze, evidence rules, and automated validation commands.

---

## Work Objectives

### Core Objective
Produce a deterministic, auditable architectural analysis corpus under `references/analysis/` that is evidence-backed (file:line citations), scoped to `/references`, and synthesizes design constraints and recovery rules for PatchMatch.

### Concrete Deliverables
- `references/analysis/*.md` — multiple niche documents (one niche per file), all following the 17-section schema.
- `references/analysis/index.md` — synthesis of recurrent patterns, failure taxonomy, design constraints, and links to all niche docs.

### Definition of Done
- [ ] All niche docs exist and follow the fixed 17-section schema.
- [ ] Each section has ≥1 inline internal file:line citation (internal preferred).
- [ ] External citations are ≤30% of all citations across each doc.
- [ ] Every normative judgment cites ≥1 internal file.
- [ ] Each failure taxonomy entry cites ≥2 concrete observed failures.
- [ ] `index.md` links to every niche doc.

### Must Have
- Evidence-first analysis with inline file:line citations for every section.
- Coverage of execution flow, data flow, context control, error paths/recovery, observability, determinism, security, verification gates, and human intervention as exception-only.

### Must NOT Have (Guardrails)
- No analysis outside `/storages/research/patchmatch/references`.
- No desktop GUI/IDE extension workflows (CLI/TUI only).
- No speculative claims without internal citations.
- No manual verification steps in acceptance criteria.

---

## Verification Strategy (Docs-Only)

**Decision**: Use automated checks (no manual review) to validate schema + citation requirements and index integrity.

### Automated Validation Commands (Executor-Run)
> These are sample commands to include as acceptance criteria in final tasks.

1) **Schema presence check** (all 17 headings exist per doc)
```bash
python - <<'PY'
import re, pathlib
required = [
  'Scope & Identity','Repository Layout','Execution Flow','Data Flow','Context-Control Mechanisms',
  'Tool / Agent Composition','Error Paths & Recovery','Observability & Debuggability',
  'Determinism & Reproducibility','Security & Trust Boundaries','Verification & Evaluation Gates',
  'Operational Capacity','Configuration & Extensibility','Human Control Surfaces (Exception-Only)',
  'Failure Taxonomy Mapping','Normative Assessment','Citations'
]
docs = list(pathlib.Path('references/analysis').glob('*.md'))
for doc in docs:
  txt = doc.read_text()
  missing = [h for h in required if f'## {h}' not in txt]
  if missing:
    raise SystemExit(f'{doc} missing: {missing}')
print('OK: schema headings present')
PY
```

2) **Per-section internal citation check** (≥1 file:line per section)
```bash
python - <<'PY'
import re, pathlib
section_re = re.compile(r'^## (.+)$', re.M)
cite_re = re.compile(r'`[^`]+:\d+(?:-\d+)?`')
for doc in pathlib.Path('references/analysis').glob('*.md'):
  text = doc.read_text()
  sections = section_re.findall(text)
  for sec in sections:
    block = text.split(f'## {sec}',1)[1].split('\n## ',1)[0]
    if not cite_re.search(block):
      raise SystemExit(f'{doc} section missing citation: {sec}')
print('OK: citations per section')
PY
```

3) **External citation ratio** (≤30%)
```bash
python - <<'PY'
import re, pathlib
url = re.compile(r'https?://')
inline = re.compile(r'`[^`]+`')
for doc in pathlib.Path('references/analysis').glob('*.md'):
  text = doc.read_text()
  cites = inline.findall(text)
  if not cites: continue
  ext = [c for c in cites if url.search(c)]
  ratio = len(ext)/len(cites)
  if ratio > 0.30:
    raise SystemExit(f'{doc} external citations ratio {ratio:.2%}')
print('OK: external citation ratios')
PY
```

4) **Index link integrity**
```bash
python - <<'PY'
import re, pathlib
idx = pathlib.Path('references/analysis/index.md').read_text()
links = re.findall(r'\(([^)]+\.md)\)', idx)
for link in links:
  if not pathlib.Path('references/analysis', link).exists():
    raise SystemExit(f'Missing linked file: {link}')
print('OK: index links exist')
PY
```

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Inventory + Evidence Rules):
├── Task 1: Freeze inventory + exclusions + evidence rules
└── Task 2: Define failure taxonomy and “observed failure” evidence criteria

Wave 2 (Per-Niche Analyses in Parallel):
├── Task 3: Beads architecture + sync/daemon/recovery niches
├── Task 4: OpenSpec OPSX/artifact workflow + validation/verify niches
├── Task 5: Superpowers SDD + context control + debugging/TDD niches
├── Task 6: OpenCode + Oh-My-OpenCode + memory systems niches
└── Task 7: ast-grep + MCP + Bubbletea niches

Wave 3 (Synthesis + Verification):
└── Task 8: index.md synthesis + automated validation run
```

Critical Path: Task 1 → Task 2 → Tasks 3–7 → Task 8

---

## TODOs

> Each task includes a recommended agent profile and explicit references.

- [x] 1. Freeze inventory, exclusions, and evidence rules

  **What to do**:
  - Enumerate top-level directories under `references/` and treat them as the analysis inventory (excluding `node_modules/`, `vendor/`, build artifacts, and hidden cache dirs).
  - Define “observed failure” evidence types allowed (e.g., documented error strings, troubleshooting docs, test failure expectations, explicit “known limitation” sections).
  - Define internal citation format (inline backticks with `path:line-range`).
  - Record inventory and evidence rules in `references/analysis/index.md` (intro section).

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
    - Reason: cross-cutting analysis and scope definition.
  - **Skills**: `ripgrep`
    - `ripgrep`: inventory scans and evidence discovery.
  - **Skills Evaluated but Omitted**:
    - `ui-design`: not UI work.

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Task 2)
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 3–8
  - **Blocked By**: None

  **References**:
  - `references/beads/docs/ARCHITECTURE.md:5-190` — evidence-rich internal doc for citation pattern.
  - `references/OpenSpec/docs/opsx.md:1-165` — shows context/rules injection and error warnings.
  - `references/superpowers/hooks/session-start.sh:1-50` — inline JSON context injection pattern.

  **Acceptance Criteria**:
  - [ ] Inventory list documented in `references/analysis/index.md`.
  - [ ] Evidence rules explicitly defined (what counts as “observed failure”).
  - [ ] Citation format defined with example.

- [x] 2. Define failure taxonomy + recovery mapping

  **What to do**:
  - Build a failure taxonomy grounded in observed failures (≥2 concrete evidence citations per category).
  - Map each category to recovery rules (retry/backoff/replan/escalate/abort) in index synthesis.

  **Recommended Agent Profile**:
  - **Category**: `ultrabrain`
    - Reason: conceptual taxonomy design grounded in evidence.
  - **Skills**: `coding-patterns`
    - `coding-patterns`: formalizes failure→recovery mapping.
  - **Skills Evaluated but Omitted**:
    - `architecture-patterns`: broad, but taxonomy is evidence-driven, not architecture design.

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Task 1)
  - **Parallel Group**: Wave 1
  - **Blocks**: Task 8
  - **Blocked By**: None

  **References**:
  - `references/superpowers/skills/systematic-debugging/SKILL.md:16-20` — “no fix before root cause” failure handling.
  - `references/superpowers/skills/subagent-driven-development/SKILL.md:186-210` — review-loop recovery pattern.
  - `references/beads/docs/ARCHITECTURE.md:65-120` — sync failure surfaces and recovery flow.

  **Acceptance Criteria**:
  - [ ] Failure taxonomy categories listed in `index.md`.
  - [ ] Each category cites ≥2 concrete observed failures.
  - [ ] Recovery rules defined per category.

- [x] 3. Beads niche analyses (data model, sync/daemon, RPC/recovery)

  **What to do**:
  - Produce 2–3 niche docs, e.g.:
    - `beads-data-sync.md` — three-layer data model, read/write paths, collision prevention.
    - `beads-daemon-rpc.md` — daemon RPC fallback, auto-sync loop, crash recovery.
    - `beads-conflict-repair.md` — import/export integrity, conflict resolution, repair tooling.

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: `ripgrep`
  - **Skills Evaluated but Omitted**:
    - `python-gotchas`: not Python.

  **Parallelization**:
  - **Can Run In Parallel**: YES (Wave 2)
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 8
  - **Blocked By**: Task 1

  **References**:
  - `references/beads/docs/ARCHITECTURE.md:5-190` — data model, read/write paths, daemon model.
  - `references/beads/AGENTS.md:1-60` — CLI safeguards, session completion rules.
  - `references/beads/docs/CLAUDE.md:1-120` — RPC/CLI/storage layers overview.

  **Acceptance Criteria**:
  - [ ] Each beads niche doc follows 17-section schema and citation rules.

- [x] 4. OpenSpec niche analyses (OPSX workflow + validation/verify)

  **What to do**:
  - Produce niche docs, e.g.:
    - `openspec-opsx-artifact-flow.md` — actions-not-phases, artifact DAG, context/rules injection.
    - `openspec-verify-validation.md` — validation gates, parser determinism, archive safety.

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: `ripgrep`
  - **Skills Evaluated but Omitted**:
    - `ui-design`: not UI.

  **Parallelization**:
  - **Can Run In Parallel**: YES (Wave 2)
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 8
  - **Blocked By**: Task 1

  **References**:
  - `references/OpenSpec/docs/workflows.md:5-195` — OPSX workflows and conflict handling.
  - `references/OpenSpec/docs/opsx.md:1-165` — schema/config injection, warnings, limits.
  - `references/OpenSpec/docs/concepts.md:26-180` — delta spec model, artifacts.
  - `references/OpenSpec/src/core/artifact-graph/graph.ts` — dependency engine.
  - `references/OpenSpec/src/core/validation/validator.ts` — verification gates.

  **Acceptance Criteria**:
  - [ ] Each OpenSpec niche doc follows schema + citation rules.

- [ ] 5. Superpowers niche analyses (SDD + context control + debugging/TDD)

  **What to do**:
  - Produce niche docs, e.g.:
    - `superpowers-sdd-review-loops.md` — SDD workflow, two-stage reviews, failure handling.
    - `superpowers-context-injection.md` — session-start hook, skills discovery, context scoping.
    - `superpowers-debugging-tdd.md` — systematic debugging + TDD enforcement.

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: `ripgrep`
  - **Skills Evaluated but Omitted**:
    - `pytest-advanced`: not Python tests.

  **Parallelization**:
  - **Can Run In Parallel**: YES (Wave 2)
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 8
  - **Blocked By**: Task 1

  **References**:
  - `references/superpowers/skills/subagent-driven-development/SKILL.md:6-210`
  - `references/superpowers/hooks/session-start.sh:1-50`
  - `references/superpowers/lib/skills-core.js:1-200`
  - `references/superpowers/skills/systematic-debugging/SKILL.md` (read for line citations)
  - `references/superpowers/skills/test-driven-development/SKILL.md` (read for line citations)

  **Acceptance Criteria**:
  - [ ] Each Superpowers niche doc follows schema + citation rules.

- [ ] 6. OpenCode / Oh-My-OpenCode / Memory systems analyses

  **What to do**:
  - Produce niche docs, e.g.:
    - `opencode-session-runtime.md` — session processor, tool interface, event bus.
    - `ohmyopencode-context-recovery.md` — context injection + recovery hooks.
    - `memory-pipelines.md` — opencode-supermemory and memU workflows.

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: `ripgrep`
  - **Skills Evaluated but Omitted**:
    - `ui-design`: not UI.

  **Parallelization**:
  - **Can Run In Parallel**: YES (Wave 2)
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 8
  - **Blocked By**: Task 1

  **References**:
  - `references/opencode/packages/opencode/src/session/processor.ts`
  - `references/opencode/packages/opencode/src/tool/tool.ts`
  - `references/oh-my-opencode/src/features/context-injector/injector.ts`
  - `references/oh-my-opencode/src/hooks/anthropic-context-window-limit-recovery/executor.ts`
  - `references/opencode-supermemory/README.md`
  - `references/memU/src/memu/workflow/pipeline.py`

  **Acceptance Criteria**:
  - [ ] Each niche doc follows schema + citation rules.

- [ ] 7. ast-grep / MCP / Bubbletea niche analyses

  **What to do**:
  - Produce niche docs, e.g.:
    - `ast-grep-structural-search.md` — CLI flow, config/rules, determinism/perf notes.
    - `mcp-protocol-tooling.md` — tool discovery/invocation protocol.
    - `bubbletea-tui-loop.md` — TUI event loop and rendering model.

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: `ripgrep`
  - **Skills Evaluated but Omitted**:
    - `ui-design`: not UI.

  **Parallelization**:
  - **Can Run In Parallel**: YES (Wave 2)
  - **Parallel Group**: Wave 2
  - **Blocks**: Task 8
  - **Blocked By**: Task 1

  **References**:
  - `references/ast-grep/README.md:17-120`
  - `references/ast-grep/crates/cli/src/scan.rs` (read for line citations)
  - `references/ast-grep/crates/config/src/rule_config.rs`
  - `references/mcp-typescript-sdk/packages/core/src/shared/protocol.ts`
  - `references/bubbletea/tea.go`

  **Acceptance Criteria**:
  - [ ] Each niche doc follows schema + citation rules.

- [ ] 8. Synthesize `index.md` + run automated validations

  **What to do**:
  - Create `references/analysis/index.md` with:
    - Inventory list + exclusions
    - Failure taxonomy + recovery rules
    - Recurrent patterns + PatchMatch constraints
    - Links to each niche doc
  - Run the automated validation commands (schema, citations, external ratio, link integrity).

  **Recommended Agent Profile**:
  - **Category**: `ultrabrain`
  - **Skills**: `coding-patterns`, `ripgrep`
  - **Skills Evaluated but Omitted**:
    - `ui-design`: not UI.

  **Parallelization**:
  - **Can Run In Parallel**: NO (final synthesis)
  - **Parallel Group**: Wave 3
  - **Blocks**: None (final)
  - **Blocked By**: Tasks 3–7

  **References**:
  - `references/OpenSpec/docs/workflows.md:5-195` — actions-not-phases framing.
  - `references/superpowers/skills/subagent-driven-development/SKILL.md:186-210` — review-loop recovery.
  - `references/beads/docs/ARCHITECTURE.md:65-120` — deterministic sync pipeline.

  **Acceptance Criteria**:
  - [ ] `index.md` links to every niche doc.
  - [ ] Validation commands succeed.

---

## Commit Strategy

No commits unless explicitly requested.

---

## Success Criteria

### Verification Commands
Run the validation commands in the Verification Strategy section (schema, citations, external ratio, index links).

### Final Checklist
- [ ] All niche docs exist under `references/analysis/`.
- [ ] Each doc follows 17-section schema.
- [ ] Citations meet per-section and ratio rules.
- [ ] Normative judgments cite internal evidence.
- [ ] Failure taxonomy entries cite ≥2 observed failures.
- [ ] `index.md` links to all docs.
