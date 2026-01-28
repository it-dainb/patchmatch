# Security Risk Posture

## Purpose
Summarize the documented security posture and operational risk guidance for OpenCode and Beads so users and maintainers understand trust boundaries, protections, and safe workflows. [references/opencode/SECURITY.md:7-27] [references/beads/docs/ANTIVIRUS.md:3-88] [references/beads/docs/PROTECTED_BRANCHES.md:16-88]

### Not observed
- No additional purpose statements beyond the threat model and operational guidance are provided in the referenced sources. [references/opencode/SECURITY.md:3-27] [references/beads/docs/ANTIVIRUS.md:3-88] [references/beads/docs/PROTECTED_BRANCHES.md:16-88]

## Flow
OpenCode’s security flow emphasizes local execution without sandboxing and optional server mode secured by a password, with responsibility on the user to enable proper protections. [references/opencode/SECURITY.md:7-18]
Beads’ antivirus guidance flows through verifying legitimacy, adding exclusions, and reporting false positives when detections occur. [references/beads/docs/ANTIVIRUS.md:27-88]
Beads’ protected-branch workflow uses a separate sync branch, daemon auto-commit, and later merge back to the protected branch via PR or merge. [references/beads/docs/PROTECTED_BRANCHES.md:32-85] [references/beads/docs/PROTECTED_BRANCHES.md:248-283]

### Not observed
- No end-to-end incident response or breach handling workflow is described in the sources. [references/opencode/SECURITY.md:31-41] [references/beads/docs/ANTIVIRUS.md:78-88] [references/beads/docs/PROTECTED_BRANCHES.md:248-283]

## Data
OpenCode’s server mode relies on `OPENCODE_SERVER_PASSWORD` for HTTP Basic Auth when enabled, indicating a security-relevant configuration input. [references/opencode/SECURITY.md:15-18]
Beads’ protected-branch workflow stores issue data and metadata in `.beads/issues.jsonl`, `.beads/metadata.json`, and optional `.beads/config.yaml` on the sync branch, while keeping local-only state in `.beads/beads.db`. [references/beads/docs/PROTECTED_BRANCHES.md:64-67] [references/beads/docs/PROTECTED_BRANCHES.md:118-125]
Beads sync configuration can be set via `BEADS_SYNC_BRANCH` environment variable. [references/beads/docs/PROTECTED_BRANCHES.md:190-197]
Antivirus guidance relies on checksum verification artifacts and signed binaries when available. [references/beads/docs/ANTIVIRUS.md:50-57] [references/beads/docs/ANTIVIRUS.md:104-130]

### Not observed
- No data retention or deletion policies are described in the referenced sources. [references/opencode/SECURITY.md:3-27] [references/beads/docs/PROTECTED_BRANCHES.md:16-88] [references/beads/docs/ANTIVIRUS.md:3-88]

## Style / UI
### Not observed
- The sources focus on security and workflow guidance and do not define UI or presentation conventions. [references/opencode/SECURITY.md:3-27] [references/beads/docs/ANTIVIRUS.md:3-88] [references/beads/docs/PROTECTED_BRANCHES.md:16-88]

## Class / Function Structure
### Not observed
- No class or function responsibilities are documented in the security or workflow references. [references/opencode/SECURITY.md:3-27] [references/beads/docs/ANTIVIRUS.md:3-88] [references/beads/docs/PROTECTED_BRANCHES.md:16-88]

## File Structure
Beads’ protected-branch workflow defines a worktree under `.git/beads-worktrees/` with sparse checkout of `.beads/`, while the main working directory remains untouched. [references/beads/docs/PROTECTED_BRANCHES.md:95-110] [references/beads/docs/PROTECTED_BRANCHES.md:127-133]
The main branch tracks `.beads/.gitignore` and `.gitattributes`, while sync branch tracks `.beads/issues.jsonl`, `.beads/metadata.json`, and optional `.beads/config.yaml`. [references/beads/docs/PROTECTED_BRANCHES.md:55-67] [references/beads/docs/PROTECTED_BRANCHES.md:112-123]

### Not observed
- No OpenCode-specific file layout details are included in the security threat model. [references/opencode/SECURITY.md:3-27]

## Strengths
OpenCode clearly states its trust boundary (local execution) and lack of sandboxing, helping users assess security isolation needs. [references/opencode/SECURITY.md:7-13]
OpenCode documents server-mode authentication expectations and clarifies user responsibility, providing explicit risk ownership. [references/opencode/SECURITY.md:15-18]
Beads provides practical mitigations for antivirus false positives, including exclusions, checksum verification, and reporting processes. [references/beads/docs/ANTIVIRUS.md:29-88]
Beads offers a protected-branch workflow that preserves branch protection while enabling automated issue updates via a sync branch. [references/beads/docs/PROTECTED_BRANCHES.md:18-28] [references/beads/docs/PROTECTED_BRANCHES.md:64-85]

### Not observed
- No formal security audit or compliance claims are included in the referenced sources. [references/opencode/SECURITY.md:3-27] [references/beads/docs/ANTIVIRUS.md:3-88] [references/beads/docs/PROTECTED_BRANCHES.md:16-88]

## Weaknesses
OpenCode explicitly does not sandbox the agent, which leaves security isolation to the user’s environment. [references/opencode/SECURITY.md:9-13]
Server mode can run unauthenticated without a password, placing configuration risk on the user. [references/opencode/SECURITY.md:15-18]
Beads acknowledges antivirus false positives for Go binaries and unsigned executables, which can interrupt or delay adoption. [references/beads/docs/ANTIVIRUS.md:9-13]
Protected-branch sync requires a merge or PR workflow to bring metadata back to the protected branch, adding operational overhead. [references/beads/docs/PROTECTED_BRANCHES.md:48-65] [references/beads/docs/PROTECTED_BRANCHES.md:248-265]

### Not observed
- No explicit vulnerability management lifecycle or patch cadence is described in the sources. [references/opencode/SECURITY.md:31-41] [references/beads/docs/ANTIVIRUS.md:78-88] [references/beads/docs/PROTECTED_BRANCHES.md:248-283]

## Capacity
Beads’ daemon supports auto-commit and optional auto-push modes, with a default 5-second interval, indicating frequent sync capacity. [references/beads/docs/PROTECTED_BRANCHES.md:73-87]
Worktrees are described as lightweight with minimal disk overhead due to sparse checkout. [references/beads/docs/PROTECTED_BRANCHES.md:93-99] [references/beads/docs/PROTECTED_BRANCHES.md:127-133]

### Not observed
- No throughput or performance benchmarks are provided for OpenCode or Beads in the security references. [references/opencode/SECURITY.md:3-27] [references/beads/docs/PROTECTED_BRANCHES.md:16-88]

## Citation Rules
- **Local references**: `path:lineStart-lineEnd` (required for all claims tied to repo content).
- **External references**: use in-text URL and include a **References** section with access date.
- **Missing-local rule**: if a claim lacks local evidence, explicitly mark it as **Missing local evidence** and explain why.
- **Missing-facet rule**: if a facet cannot be observed, include **Not observed** with cited absence.
- **Conflict handling**: document conflicting evidence, cite both sources, and explain the resolution.

## References
- None.
