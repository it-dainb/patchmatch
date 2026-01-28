# Prompt Assembly & Composition

## Purpose
Define how prompts are assembled and composed in the system, including sequencing rules (skills → agents → tools), delegation safeguards, and verification requirements. Local evidence centers on the Sisyphus system prompt’s orchestration rules and task-management gating. `references/oh-my-opencode/sisyphus-prompt.md:1-738`

## Flow
The prompt assembly flow emphasizes a skill-first gate, then classification, then validation before any action. It explicitly instructs invoking skills before proceeding, uses background agents for exploration/refs, and requires todos before multi-step work. The orchestration also defines a full cycle for “look into + create PR” workflows and mandates verification (diagnostics/build/tests) before completion. `references/oh-my-opencode/sisyphus-prompt.md:62-537`

## Data
Prompt assembly consumes configuration fields (model, max tokens, mode, thinking budget) and enumerates available agents, categories, and skills as inputs to the orchestration logic. These act as structured data for selecting which prompts or subagents to invoke. `references/oh-my-opencode/sisyphus-prompt.md:6-41`

## Style / UI
Interaction style is defined as concise, no acknowledgments, no status updates, and no flattery, with guidance to match user tone and raise concerns when user intent is problematic. This shapes prompt response composition and tone constraints. `references/oh-my-opencode/sisyphus-prompt.md:668-707`

## Class / Function Structure
Not observed.

### Not observed
- No class or function definitions are described for prompt assembly in local materials. `references/oh-my-opencode/sisyphus-prompt.md:1-738`

## File Structure
Not observed.

### Not observed
- The prompt assembly flow does not specify file-level layout for prompt composition. `references/oh-my-opencode/sisyphus-prompt.md:1-738`

## Strengths
- Clear prompt-assembly guardrails: skill-first gating, explicit delegation triggers, and mandatory verification steps reduce ambiguity and enforce consistent execution. `references/oh-my-opencode/sisyphus-prompt.md:62-537`
- Strong task orchestration discipline with explicit todo workflow and completion criteria improves traceability and reproducibility. `references/oh-my-opencode/sisyphus-prompt.md:612-671`

## Weaknesses
Not observed.

### Not observed
- No locally documented weaknesses specific to prompt assembly or composition. `references/oh-my-opencode/sisyphus-prompt.md:1-738`

## Capacity
Prompt assembly explicitly considers model limits (max tokens, thinking budget) as configuration inputs, indicating explicit capacity controls at prompt level. `references/oh-my-opencode/sisyphus-prompt.md:6-13`

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- https://arxiv.org/pdf/2201.11903 (Accessed 2026-01-27)
- https://arxiv.org/abs/2203.11171 (Accessed 2026-01-27)
- https://arxiv.org/abs/2402.07927 (Accessed 2026-01-27)
- https://arxiv.org/abs/2311.07911 (Accessed 2026-01-27)
- https://arxiv.org/abs/2210.03493 (Accessed 2026-01-27)
- https://arxiv.org/pdf/2404.01077 (Accessed 2026-01-27)
