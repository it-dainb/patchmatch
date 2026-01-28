# File Structure & Packaging Analysis

## Purpose
Summarize the repository layout and packaging/installation details described in the OpenCode README/CONTRIBUTING and the Beads README. references/opencode/README.md:39-85 references/opencode/CONTRIBUTING.md:27-73 references/beads/README.md:59-65

## Flow
OpenCode development flow uses Bun: install dependencies with `bun install` and start the dev server with `bun dev` from the repo root. references/opencode/CONTRIBUTING.md:27-35
`bun dev` defaults to running OpenCode from `packages/opencode`, with an option to target a different directory. references/opencode/CONTRIBUTING.md:37-49
Packaging/build flow for a standalone executable uses `./packages/opencode/script/build.ts --single`, then runs the built binary from `./packages/opencode/dist/opencode-<platform>/bin/opencode`. references/opencode/CONTRIBUTING.md:51-65
Beads installation is documented via npm, Homebrew, and Go commands. references/beads/README.md:59-64

## Data
Beads stores issues as JSONL files under `.beads/`, uses a local SQLite cache, and runs a background daemon for auto-sync. references/beads/README.md:29-33

## Style / UI
### Not observed
- The OpenCode README/CONTRIBUTING and Beads README do not describe UI/UX or styling conventions for file structure or packaging in these sections. references/opencode/README.md:39-117 references/opencode/CONTRIBUTING.md:27-90 references/beads/README.md:13-75

## Class / Function Structure
### Not observed
- No class/function-level structure is described in the referenced README/CONTRIBUTING material. references/opencode/README.md:39-117 references/opencode/CONTRIBUTING.md:27-90 references/beads/README.md:13-75

## File Structure
OpenCode core pieces are organized into package directories, including `packages/opencode` (core logic & server), `packages/opencode/src/cli/cmd/tui/` (TUI), `packages/app` (shared web UI), `packages/desktop` (Tauri desktop app), and `packages/plugin` (plugin source). references/opencode/CONTRIBUTING.md:67-73

## Strengths
The contributing guide explicitly enumerates the core package directories and their roles, giving a concise high-level map of the repo. references/opencode/CONTRIBUTING.md:67-73
Packaging/install options are documented for both OpenCode (multiple package managers) and Beads (npm/Homebrew/Go), which clarifies distribution channels. references/opencode/README.md:41-53 references/beads/README.md:59-64

## Weaknesses
### Not observed
- The referenced docs do not call out specific weaknesses or limitations of the repo layout or packaging approach. references/opencode/README.md:39-117 references/opencode/CONTRIBUTING.md:27-90 references/beads/README.md:13-75

## Capacity
### Not observed
- No explicit scalability, performance, or capacity limits for file layout or packaging are documented in the referenced materials. references/opencode/README.md:39-117 references/opencode/CONTRIBUTING.md:27-90 references/beads/README.md:13-75

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- None.
