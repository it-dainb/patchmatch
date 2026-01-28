# Agent Catalog Roles Analysis

## Purpose
This catalog defines the specialized agent roster, their roles, and the model mapping used for multi-model orchestration in Oh My OpenCode, clarifying who does what and which model backs each agent. `references/oh-my-opencode/src/agents/AGENTS.md:3-37` `references/oh-my-opencode/AGENTS.md:19-108`

### Not observed
- No explicit statement of end-user personas or business stakeholders served beyond orchestration goals. `references/oh-my-opencode/src/agents/AGENTS.md:3-65`

## Flow
The workflow implied is: select an agent by purpose (orchestrator, planner, researcher, executor, validator), then rely on its model configuration and tool restrictions to execute tasks; these agents are organized as a curated set within the plugin’s orchestration system. `references/oh-my-opencode/src/agents/AGENTS.md:3-58` `references/oh-my-opencode/AGENTS.md:19-108`

### Not observed
- No explicit step-by-step runtime invocation or handoff sequence is described in these sources. `references/oh-my-opencode/src/agents/AGENTS.md:3-65`

## Data
Key data captured includes the agent list, model identifiers, temperatures, purposes, and tool restrictions (deny/allow lists). `references/oh-my-opencode/src/agents/AGENTS.md:3-52`

### Not observed
- No structured schema, data shapes, or serialization formats for agent configs are detailed here. `references/oh-my-opencode/src/agents/AGENTS.md:6-52`

## Style / UI
Style guidance relevant to agent behavior includes preferences such as avoiding unnecessary destructuring, avoiding `try/catch` where possible, preferring `const` and early returns, and avoiding `any`, which sets expectations for how code-producing agents should write. `references/opencode/AGENTS.md:5-81`

### Not observed
- No UI layout, visual design, or presentation rules for a catalog view are specified. `references/oh-my-opencode/src/agents/AGENTS.md:3-65`

## Class / Function Structure
Patterns specify a factory-based agent creation model (`createXXXAgent`) and prompt metadata (`XXX_PROMPT_METADATA`) with tool restriction helpers, indicating how agent definitions should be structured in code. `references/oh-my-opencode/src/agents/AGENTS.md:54-58`

### Not observed
- No concrete class definitions or function signatures beyond the pattern hints are enumerated. `references/oh-my-opencode/src/agents/AGENTS.md:54-58`

## File Structure
Agents live under `src/agents/` with a defined set of files (e.g., `atlas.ts`, `sisyphus.ts`, `prometheus-prompt.ts`) and a top-level `oh-my-opencode/` tree that includes hooks, tools, features, and other subsystems. `references/oh-my-opencode/src/agents/AGENTS.md:6-23` `references/oh-my-opencode/AGENTS.md:23-39`

### Not observed
- No additional repository layout or per-agent subfolder structure is documented beyond the listed directories. `references/oh-my-opencode/AGENTS.md:23-39`

## Strengths
- Clear, enumerated agent roster with explicit model mapping and purposes supports predictable orchestration decisions. `references/oh-my-opencode/src/agents/AGENTS.md:3-37`
- Tool restriction tables explicitly document denied tools per agent, enabling safe role separation. `references/oh-my-opencode/src/agents/AGENTS.md:45-52`
- Anti-patterns and patterns give behavioral guardrails (verification, temperature limits, planner vs executor separation). `references/oh-my-opencode/src/agents/AGENTS.md:54-65`

### Not observed
- No empirical performance or quality metrics are included for the agent roster. `references/oh-my-opencode/src/agents/AGENTS.md:3-65`

## Weaknesses
- The sources do not spell out runtime routing logic or fallback behavior for agent selection, which can leave orchestration decisions implicit. `references/oh-my-opencode/src/agents/AGENTS.md:3-65`

### Not observed
- No explicit limitations, failures, or coverage gaps are enumerated for each agent beyond tool restrictions. `references/oh-my-opencode/src/agents/AGENTS.md:45-52`

## Capacity
Constraints include tool access restrictions per agent and temperature bounds (0.1 standard, max 0.3 for code agents), which limit behavior and risk. `references/oh-my-opencode/src/agents/AGENTS.md:25-37` `references/oh-my-opencode/AGENTS.md:69-77`

### Not observed
- No throughput, concurrency, or scaling limits for the agent system are stated in these sources. `references/oh-my-opencode/AGENTS.md:19-108`

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- None.
