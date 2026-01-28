# UI/TUI UX Surface Analysis

## Purpose
Summarize how OpenCode exposes UI surfaces across CLI/TUI and app session UI, and capture the Beads CLI UI philosophy that informs terminal UX decisions. The CLI UI module provides terminal styles and output helpers, while the TUI app composes providers, routes, and dialog systems, and the app session page orchestrates the web UI surface. Beads supplies a distinct philosophy for terminal UX semantics and color usage. (references/opencode/packages/opencode/src/cli/ui.ts:5-83, references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:102-187, references/opencode/packages/app/src/pages/session.tsx:83-174, references/beads/docs/UI_PHILOSOPHY.md:1-108)

### Not observed
- No explicit end-user personas or research summaries appear in the UI/TUI sources reviewed. (references/opencode/packages/opencode/src/cli/ui.ts:5-83, references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:102-187, references/opencode/packages/app/src/pages/session.tsx:83-174)

## Flow
The TUI entry flow detects terminal background mode, then renders a layered provider tree (args, exit, KV, toast, routing, SDK/sync, theme, local/keybind/prompt stores) before routing to home or session views. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:40-188, references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:659-686)
CLI attach uses the provided URL and optional directory/session to launch the TUI, while the thread command resolves working directory, initializes a worker-backed RPC channel, decides between server mode vs direct RPC, then launches the TUI with args (continue/session/model/agent/prompt). (references/opencode/packages/opencode/src/cli/cmd/tui/attach.ts:4-38, references/opencode/packages/opencode/src/cli/cmd/tui/thread.ts:43-165)
The session page flow sets up session context, tab state, review panel state, and keyboard handling to manage tabs, review toggles, message navigation, and terminal focus behavior. (references/opencode/packages/app/src/pages/session.tsx:175-510)

### Not observed
- No explicit step-by-step onboarding flow or tutorial sequence is present in the reviewed UI/TUI entry points. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:183-585, references/opencode/packages/app/src/pages/session.tsx:83-220)

## Data
CLI UI uses ANSI style tokens for semantic color output, and provides helper utilities for printing, input, and logo rendering. (references/opencode/packages/opencode/src/cli/ui.ts:5-83)
The TUI event system defines payloads for command execution, toast display, session selection, and prompt appends, serving as structured UI event inputs. (references/opencode/packages/opencode/src/cli/cmd/tui/event.ts:5-48)
The app session page derives UI state from synced session data (messages, diffs, status) and local UI stores for tabs, review counts, prompt height, and scroll positions. (references/opencode/packages/app/src/pages/session.tsx:327-441, references/opencode/packages/app/src/pages/session.tsx:1023-1119)

### Not observed
- No explicit analytics or telemetry payload structures are defined in these UI/TUI sources. (references/opencode/packages/opencode/src/cli/cmd/tui/event.ts:5-48, references/opencode/packages/app/src/pages/session.tsx:83-220)

## Style / UI
Terminal UI styling is based on ANSI color tokens (highlight, warning, danger, success, info), and the CLI provides a monochrome logo rendering for branding in terminal output. (references/opencode/packages/opencode/src/cli/ui.ts:5-60)
Beads CLI UX philosophy emphasizes Tufte-inspired data-ink ratios, semantic color tokens, and adaptive light/dark colors for terminal output. (references/beads/docs/UI_PHILOSOPHY.md:1-108)
The TUI has explicit error UI that uses contrasting colors, bold text, and action buttons for reset/exit, and it supports copy-to-clipboard actions with toasts for feedback. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:691-770, references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:199-207)
The web session UI includes responsive session/review tabs and contextual review counts for mobile layouts. (references/opencode/packages/app/src/pages/session.tsx:1583-1613)

### Not observed
- No explicit typography system or design token file is referenced directly in these sources. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:60-188, references/opencode/packages/app/src/pages/session.tsx:1583-1626)

## Class / Function Structure
CLI UI is a namespace with constants and helper functions (`println`, `print`, `empty`, `logo`, `input`, `error`, `markdown`) for terminal output and interaction. (references/opencode/packages/opencode/src/cli/ui.ts:5-84)
The TUI entry module defines `tui` to wire rendering and providers, an `App` component to manage routes, commands, theme, and event handling, and an `ErrorComponent` for crash recovery UI. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:102-688, references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:691-770)
CLI commands are defined as `cmd` handlers for attach and TUI thread startup. (references/opencode/packages/opencode/src/cli/cmd/tui/attach.ts:4-38, references/opencode/packages/opencode/src/cli/cmd/tui/thread.ts:43-165)

### Not observed
- No class-based UI components are defined in the reviewed files; functional components and functions dominate. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:102-770, references/opencode/packages/opencode/src/cli/ui.ts:5-84)

## File Structure
CLI UI helpers live under `references/opencode/packages/opencode/src/cli/ui.ts`, while TUI command modules and app entry are under `references/opencode/packages/opencode/src/cli/cmd/tui/` (app, attach, event, thread, worker). (references/opencode/packages/opencode/src/cli/ui.ts:1-84, references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:1-39, references/opencode/packages/opencode/src/cli/cmd/tui/attach.ts:1-38, references/opencode/packages/opencode/src/cli/cmd/tui/event.ts:1-48, references/opencode/packages/opencode/src/cli/cmd/tui/thread.ts:1-165)
The web app session UI surface is implemented in `references/opencode/packages/app/src/pages/session.tsx`, and Beads CLI UX guidelines live in `references/beads/docs/UI_PHILOSOPHY.md`. (references/opencode/packages/app/src/pages/session.tsx:1-120, references/beads/docs/UI_PHILOSOPHY.md:1-108)

### Not observed
- No dedicated UI surface index or registry file is present in the reviewed set. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:1-39, references/opencode/packages/app/src/pages/session.tsx:1-120)

## Strengths
The Beads philosophy provides clear, semantic guidance for terminal UX color usage and cognitive load management, which can anchor consistent CLI/TUI presentation. (references/beads/docs/UI_PHILOSOPHY.md:1-108)
The TUI is designed with robust provider layering and explicit system commands (theme switching, status, help, debug toggles), enabling comprehensive in-app control. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:118-585)
The app session UI includes responsive session/review tabs with contextual file-change counts, which improves clarity on mobile layouts. (references/opencode/packages/app/src/pages/session.tsx:1583-1613)

### Not observed
- No explicit accessibility checklist or WCAG references appear in these UI sources. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:118-585, references/opencode/packages/app/src/pages/session.tsx:83-220)

## Weaknesses
The CLI UI `markdown` function is a pass-through that returns text unchanged, implying no formatting or rendering support at this layer. (references/opencode/packages/opencode/src/cli/ui.ts:81-83)
The TUI includes hard-coded external links for docs and issue reporting, which reduces configurability for offline or self-hosted environments. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:483-488, references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:713-736)

### Not observed
- No explicit theming token documentation or theme palette definitions are visible in these files. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:183-585, references/opencode/packages/app/src/pages/session.tsx:83-220)

## Capacity
The TUI render loop targets 60 FPS, suggesting an emphasis on smooth terminal rendering and performance constraints. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:165-178)
The web session view batches historical message rendering (`turnInit` and `turnBatch` of 20) and schedules backfill via idle callbacks, indicating scalability controls for long sessions. (references/opencode/packages/app/src/pages/session.tsx:1211-1268)
The TUI worker event stream uses periodic polling with sleeps to recover from missing event streams, implying a bounded retry cadence for event delivery. (references/opencode/packages/opencode/src/cli/cmd/tui/worker.ts:66-88)

### Not observed
- No explicit load testing or performance benchmarks are documented in the reviewed UI sources. (references/opencode/packages/opencode/src/cli/cmd/tui/app.tsx:165-178, references/opencode/packages/app/src/pages/session.tsx:1211-1268)

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- No external references.
