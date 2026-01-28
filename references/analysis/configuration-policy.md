# Configuration Policy Analysis

## Purpose
This analysis summarizes Beads configuration precedence and distinguishes tool-level versus project-level configuration, while noting that the OpenCode README only points to external configuration docs without describing JSONC or override behavior in the provided sources. (references/beads/docs/CONFIG.md:3-6,14-18,237-249; references/opencode/README.md:107-109)

### Not observed
- OpenCode configuration details (including JSONC formatting and override rules) are not described in the provided README; only a pointer to external docs is present. (references/opencode/README.md:107-109)

## Flow
Beads tool-level configuration resolves in a defined order: command-line flags, then environment variables, then config files, then defaults. (references/beads/docs/CONFIG.md:14-18)

### Not observed
- No OpenCode configuration flow or override precedence is described in the provided README. (references/opencode/README.md:107-109)

## Data
Beads tool-level configuration inputs include command-line flags, environment variables, and config files, with Viper searching for `config.yaml` in project and user locations. (references/beads/docs/CONFIG.md:14-25)

### Not observed
- OpenCode configuration file format (including JSONC) and override mechanics are not documented in the provided README. (references/opencode/README.md:107-109)

## Style / UI

### Not observed
- The provided configuration sources do not describe UI or presentation conventions for configuration. (references/beads/docs/CONFIG.md:1-25; references/opencode/README.md:107-109)

## Class / Function Structure

### Not observed
- No classes or functions related to configuration are described in the provided sources. (references/beads/docs/CONFIG.md:1-25; references/opencode/README.md:107-109)

## File Structure
Beads tool-level config files are searched in `.beads/config.yaml`, `~/.config/bd/config.yaml`, and `~/.beads/config.yaml` (in that order). (references/beads/docs/CONFIG.md:20-25)

### Not observed
- OpenCode configuration file locations are not described in the provided README. (references/opencode/README.md:107-109)

## Strengths
Beads clearly documents a precedence order and separates user tool preferences from project-level configuration, reducing ambiguity about where settings belong. (references/beads/docs/CONFIG.md:14-18,237-249)

### Not observed
- No explicit strengths of OpenCode configuration are stated in the provided README. (references/opencode/README.md:107-109)

## Weaknesses

### Not observed
- The provided sources do not articulate configuration weaknesses. (references/beads/docs/CONFIG.md:1-25; references/opencode/README.md:107-109)

## Capacity
Beads daemon behavior is constrained by backend choice: SQLite supports daemon mode and auto-start, while Dolt (embedded) is single-process-only and disables daemon auto-start. (references/beads/docs/CONFIG.md:61-63)

### Not observed
- No OpenCode configuration capacity or scalability constraints are described in the provided README. (references/opencode/README.md:107-109)

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- No external references used.
