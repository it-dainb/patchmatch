# Workflow Commands / Ops Loops Analysis

## Purpose
This analysis documents how workflow commands and operational loops drive continuous execution (ultrawork/ulw, /start-work, ralph-loop, ulw-loop) and the verified execution loop they support. The goal is to clarify when to invoke each command and how they sustain uninterrupted, verified task completion. references/oh-my-opencode/docs/ultrawork-manifesto.md:00070-00100 references/oh-my-opencode/docs/ultrawork-manifesto.md:00140-00147 references/oh-my-opencode/docs/features.md:00207-00292

## Flow
Ultrawork (“ultrawork” or “ulw”) is a mode where the agent takes intent and handles approach, research, implementation, and verification, continuing until complete. references/oh-my-opencode/docs/ultrawork-manifesto.md:00089-00100

/start-work is used to execute a Prometheus-generated plan. It finds the plan in `.sisyphus/plans/` and enters execution mode, resuming interrupted work automatically. references/oh-my-opencode/docs/orchestration-guide.md:00121-00136

The core execution loop is defined as Human Intent → Agent Execution → Verified Result, with minimal human intervention only on true failure. references/oh-my-opencode/docs/ultrawork-manifesto.md:00140-00147

Ralph-loop is a self-referential loop that continues until completion is detected (via `<promise>DONE</promise>`), max iterations reached, or cancellation. Ulw-loop runs the same continuous loop with ultrawork mode active. references/oh-my-opencode/docs/features.md:00241-00266

## Data
/start-work uses a plan file in `.sisyphus/plans/{name}.md` and creates/uses `boulder.json` to track current plan and session for continuity. references/oh-my-opencode/docs/orchestration-guide.md:00049-00055 references/oh-my-opencode/docs/orchestration-guide.md:00112-00119

## Style / UI
### Not observed
- The referenced docs describe commands and behaviors but do not specify UI/UX presentation conventions for these workflows. references/oh-my-opencode/docs/features.md:00207-00292

## Class / Function Structure
### Not observed
- The referenced materials describe command behavior and loop logic but do not define class/function structures or APIs. references/oh-my-opencode/docs/features.md:00207-00292 references/oh-my-opencode/docs/orchestration-guide.md:00094-00136

## File Structure
Plan and state files live under `.sisyphus/` (plan markdown and `boulder.json`), anchoring execution continuity for /start-work. references/oh-my-opencode/docs/orchestration-guide.md:00049-00055 references/oh-my-opencode/docs/orchestration-guide.md:00112-00119

## Strengths
Continuous execution is explicit: ralph-loop/ulw-loop auto-continues until completion signals or limits are hit, preventing premature stops. references/oh-my-opencode/docs/features.md:00241-00266

Verified results are a first-class goal in the core loop framing (intent → execution → verified result), reinforcing completion and validation. references/oh-my-opencode/docs/ultrawork-manifesto.md:00140-00147

Resumability is built in: /start-work resumes interrupted work automatically. references/oh-my-opencode/docs/orchestration-guide.md:00121-00136 references/oh-my-opencode/docs/ultrawork-manifesto.md:00121-00124

## Weaknesses
### Not observed
- The docs do not enumerate failure modes or limitations specific to these loops beyond iteration caps, so explicit weaknesses are not documented here. references/oh-my-opencode/docs/features.md:00241-00266

## Capacity
Ralph-loop has a default max-iteration cap (default 100) and stops when the cap is reached or completion is detected, bounding loop duration. references/oh-my-opencode/docs/features.md:00253-00259

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- None.
