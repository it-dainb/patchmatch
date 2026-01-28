# Hook System Lifecycle

## Purpose
Provide lifecycle hooks that intercept or modify agent behavior across defined events within the oh-my-opencode plugin. (references/oh-my-opencode/src/hooks/AGENTS.md:3-4, references/oh-my-opencode/AGENTS.md:19-21)

## Flow
The hook system defines five lifecycle events with timing, blocking capability, and use cases (UserPromptSubmit, PreToolUse, PostToolUse, Stop, onSummarize). (references/oh-my-opencode/src/hooks/AGENTS.md:43-50)
Execution order is explicitly listed per event, including sequences for UserPromptSubmit, PreToolUse, and PostToolUse. (references/oh-my-opencode/src/hooks/AGENTS.md:52-55)

## Data

### Not observed
- The sources enumerate events and ordering but do not describe input/output schemas or data transformations for hook payloads. (references/oh-my-opencode/src/hooks/AGENTS.md:43-86)

## Style / UI

### Not observed
- No UI/UX conventions or presentation rules are described in the hook documentation excerpts. (references/oh-my-opencode/src/hooks/AGENTS.md:1-86)

## Class / Function Structure
Hooks are implemented as factories (e.g., `createMyHook(ctx)` or `createXXXHook`) that return objects keyed by event names, with patterns shown for single-event and multi-event handlers including state. (references/oh-my-opencode/src/hooks/AGENTS.md:57-79, references/oh-my-opencode/AGENTS.md:75-76)

## File Structure
Hooks live under `src/hooks/` with a documented directory layout and an index for aggregation/registration; the overall project structure also highlights `src/hooks/` as the hook module boundary. (references/oh-my-opencode/src/hooks/AGENTS.md:6-40, references/oh-my-opencode/AGENTS.md:23-39)

## Strengths
- Explicit lifecycle event definitions include timing and blocking behavior, giving clear lifecycle semantics. (references/oh-my-opencode/src/hooks/AGENTS.md:43-50)
- Execution order is documented for major lifecycle phases, clarifying sequencing of hook behavior. (references/oh-my-opencode/src/hooks/AGENTS.md:52-55)
- Canonical implementation patterns are provided for single-event and multi-event hooks. (references/oh-my-opencode/src/hooks/AGENTS.md:62-79)

## Weaknesses
- Documented anti-patterns indicate risks such as blocking non-critical operations and heavy PreToolUse computation, which can introduce latency. (references/oh-my-opencode/src/hooks/AGENTS.md:82-85, references/oh-my-opencode/AGENTS.md:91-92)
- Guidance warns against redundant injection and direct state mutation, implying potential for context bloat or fragile output handling if violated. (references/oh-my-opencode/src/hooks/AGENTS.md:85-86)

## Capacity
The system comprises 32 lifecycle hooks, and guidance emphasizes keeping PreToolUse light to avoid latency, implying performance sensitivity at scale. (references/oh-my-opencode/src/hooks/AGENTS.md:3-4, references/oh-my-opencode/src/hooks/AGENTS.md:82-85)

## References
- None.
