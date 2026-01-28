# Background Tasks & Concurrency Analysis

## Purpose
Background agents allow the main agent to continue working while other agents run in parallel, enabling concurrent progress and later retrieval of results. (references/oh-my-opencode/docs/features.md:46-63)

## Flow
Background agent lifecycle follows `launch` → `poll` (every 2s) → `complete`, with idle detected after three consecutive polls. (references/oh-my-opencode/src/features/AGENTS.md:40-44)
Results are retrieved via `background_output(task_id=...)` after running a background `delegate_task(..., background=true, ...)`, and the system notifies on completion. (references/oh-my-opencode/docs/features.md:55-63)
Background task notifications are emitted by the `background-notification` hook at Stop when tasks complete. (references/oh-my-opencode/docs/features.md:63-68)

## Data
Background tasks produce a `task_id` used to retrieve output with `background_output(task_id=...)`. (references/oh-my-opencode/docs/features.md:55-63)
State is stored in per-session Maps and is cleaned on `session.deleted`. (references/oh-my-opencode/src/features/AGENTS.md:45-46)

## Style / UI
When tmux integration is enabled, background agents run in separate panes with live output and auto-cleanup on completion. (references/oh-my-opencode/docs/features.md:65-83)

## Class / Function Structure
### Not observed
- No class or function definitions for background agent lifecycle are described in the provided sources. (references/oh-my-opencode/src/features/AGENTS.md:1-60; references/oh-my-opencode/docs/features.md:46-83)

## File Structure
Background agent implementation lives under `features/background-agent/` with `manager.ts` handling launch→poll→complete and `concurrency.ts` handling per-provider limits. (references/oh-my-opencode/src/features/AGENTS.md:9-14)
Notifications for background tasks are associated with a `task-toast-manager` feature module. (references/oh-my-opencode/src/features/AGENTS.md:23-27)

## Strengths
Lifecycle, polling cadence, and idle stability are explicitly defined, supporting predictable background task orchestration. (references/oh-my-opencode/src/features/AGENTS.md:40-44)
Concurrency limits are managed per provider/model via `ConcurrencyManager`, constraining parallelism by backend capabilities. (references/oh-my-opencode/src/features/AGENTS.md:44-44)
Cleanup includes a TTL and stale timeout, reducing resource leakage over time. (references/oh-my-opencode/src/features/AGENTS.md:45-45)
Notifications on background task completion improve operator awareness without blocking the main flow. (references/oh-my-opencode/docs/features.md:63-68)

## Weaknesses
### Not observed
- No explicit limitations, failure modes, or error handling for background tasks are documented in the provided sources. (references/oh-my-opencode/src/features/AGENTS.md:40-46; references/oh-my-opencode/docs/features.md:46-68)

## Capacity
Concurrency is constrained by per-provider/model limits, indicating an explicit cap on parallel background work. (references/oh-my-opencode/src/features/AGENTS.md:44-44)
Polling is fixed at 2-second intervals with idle detection after three consecutive polls, implying a bounded responsiveness window. (references/oh-my-opencode/src/features/AGENTS.md:40-44)
Cleanup uses a 30-minute TTL and 3-minute stale timeout, bounding task retention. (references/oh-my-opencode/src/features/AGENTS.md:45-45)

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- None.
