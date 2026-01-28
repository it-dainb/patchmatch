## Purpose
Document the orchestration architecture that separates planning (Prometheus) from execution (Atlas/Junior) to avoid context overload, drift, and verification gaps while producing reliable output. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00001-00016 references/oh-my-opencode/docs/orchestration-guide.md:00025-00035

### Not observed
- No explicit business-domain goals beyond orchestration quality are stated in the sources reviewed. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00001-00016

## Flow
The workflow starts with Prometheus interviewing and producing a single plan file, then `/start-work` triggers Atlas to read the plan and orchestrate execution via delegation to specialized agents. Atlas loops through tasks by reading/analyzing, delegating, verifying, and reporting until completion. references/oh-my-opencode/docs/orchestration-guide.md:00094-00119 references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00155-00176
Atlas delegates tasks to Junior and other specialists, receives results, and independently verifies them, re-delegating on failures. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00350-00383
Verification emphasizes “trust but verify” with diagnostics/tests and reading actual changes. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00409-00415

### Not observed
- No alternative orchestration flows (outside Prometheus → Atlas → Junior) are described in the cited docs. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00020-00064

## Data
Primary inputs/outputs include the plan file in `.sisyphus/plans/*.md` and the execution trigger `/start-work`, which seeds state via `boulder.json` for continuity. references/oh-my-opencode/docs/orchestration-guide.md:00049-00055 references/oh-my-opencode/docs/orchestration-guide.md:00112-00119
Operational memory is captured in notepads (`.sisyphus/notepads/{plan-name}/`) for learnings, decisions, issues, verification, and unresolved problems. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00205-00214

### Not observed
- No structured data schemas beyond plan/state/notepad artifacts are specified. references/oh-my-opencode/docs/orchestration-guide.md:00112-00119

## Style / UI
### Not observed
- UI/UX conventions or presentation rules are not covered; the documents focus on orchestration roles and workflows. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00155-00176

## Class / Function Structure
### Not observed
- No classes/functions or code-level APIs are described in the orchestration documentation. references/oh-my-opencode/docs/orchestration-guide.md:00065-00092

## File Structure
Key orchestration files include the plan file at `.sisyphus/plans/{name}.md` and the session continuity file `boulder.json`. references/oh-my-opencode/docs/orchestration-guide.md:00049-00055
Supporting execution artifacts are stored in `.sisyphus/notepads/{plan-name}/` with categorized markdown files. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00205-00214

### Not observed
- No broader repo-wide module layout is described for orchestration beyond the plan/state/notepad paths. references/oh-my-opencode/docs/orchestration-guide.md:00049-00055

## Strengths
Clear separation of planning and execution roles reduces context pollution and goal drift. references/oh-my-opencode/docs/orchestration-guide.md:00025-00035
Delegation to specialized agents plus parallel execution enables throughput and specialization. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00020-00064 references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00216-00226
Independent verification (“trust but verify”) enforces quality gates. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00409-00415

### Not observed
- No explicit performance benchmarks or empirical results are provided. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00417-00424

## Weaknesses
### Not observed
- The docs do not enumerate weaknesses or failure modes of the orchestration system. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00007-00016

## Capacity
Parallel task groups allow multiple delegated tasks to execute simultaneously when there are no file conflicts. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00216-00226
Model usage is optimized by reserving expensive models for planning/complex tasks and using cheaper models for bulk execution. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00417-00424

### Not observed
- No explicit concurrency limits or throughput ceilings are specified. references/oh-my-opencode/docs/guide/understanding-orchestration-system.md:00216-00226

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- None.
