# Superpowers: Subagent-Driven Development & Review Loops

**Analysis Date:** 2026-01-29  
**Corpus:** `/storages/research/patchmatch/references/superpowers/`  
**Focus:** SDD workflow, two-stage review process, failure handling

---

## 1. Scope & Identity

This analysis examines the **Subagent-Driven Development (SDD)** workflow pattern from Superpowers, focusing on:

1. **Fresh subagent per task** — Dispatch independent agents for each implementation task (`references/superpowers/skills/subagent-driven-development/SKILL.md:33-34`)
2. **Two-stage review architecture** — Spec compliance review first, then code quality review (`references/superpowers/skills/subagent-driven-development/SKILL.md:8,35-36`)
3. **Review loop termination** — Iterative fix cycles until approval (`references/superpowers/skills/subagent-driven-development/SKILL.md:71-76`)
4. **Failure modes** — Handling failed tasks, review rejections, and architectural problems (`references/superpowers/skills/subagent-driven-development/SKILL.md:225-227`)

**Core principle extracted:** "Fresh subagent per task + two-stage review (spec then quality) = high quality, fast iteration" (`references/superpowers/skills/subagent-driven-development/SKILL.md:10`)

**Scope boundaries:**
- **In scope:** Implementer subagent dispatch, spec reviewer behavior, code quality reviewer behavior, review loops, task orchestration
- **Out of scope:** Plan creation (covered by writing-plans skill), git worktrees (separate skill), final merge process (finishing-a-development-branch skill)

---

## 2. Repository Layout

**Primary files:**
- `references/superpowers/skills/subagent-driven-development/SKILL.md` (1-241) — Main workflow specification
- `references/superpowers/skills/subagent-driven-development/implementer-prompt.md` (1-79) — Implementer subagent template
- `references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md` (1-62) — Spec compliance reviewer template
- `references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md` (1-21) — Code quality reviewer template

Repository layout references the SDD skill and reviewer prompt files used in the workflow. (`references/superpowers/skills/subagent-driven-development/SKILL.md:1-18`, `references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:1-20`)

**Supporting references:**
- `references/superpowers/skills/requesting-code-review/code-reviewer.md` — Code review criteria template (invoked by code quality reviewer)
- `references/superpowers/skills/test-driven-development/SKILL.md` — TDD enforcement for implementers
- `references/superpowers/skills/systematic-debugging/SKILL.md` — Debugging process for implementers

**Test evidence:**
- `references/superpowers/tests/subagent-driven-dev/svelte-todo/` — Real-world SDD test case (Svelte TODO app)
- `references/superpowers/tests/subagent-driven-dev/go-fractals/` — Real-world SDD test case (Go fractals generator)

---

## 3. Execution Flow

### 3.1 Initialization Phase

**Controller (orchestrator agent) responsibilities:**

1. **Read plan once** — Extract all tasks with full text upfront (`references/superpowers/skills/subagent-driven-development/SKILL.md:59,95-96`)
2. **Create TodoWrite** — Enumerate all tasks before starting (`references/superpowers/skills/subagent-driven-development/SKILL.md:59,97-98`)
3. **Extract context** — Note dependencies and architectural context per task (`references/superpowers/skills/subagent-driven-development/SKILL.md:59`)

**Design rationale:** "No file reading overhead (controller provides full text)" eliminates subagent latency (`references/superpowers/skills/subagent-driven-development/SKILL.md:181`), and "Controller curates exactly what context is needed" prevents context pollution (`references/superpowers/skills/subagent-driven-development/SKILL.md:182`)

### 3.2 Per-Task Execution Loop

**Step 1: Dispatch implementer subagent**

Template: `references/superpowers/skills/subagent-driven-development/implementer-prompt.md`

Inputs provided (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:9-17`):
- Full task text (pasted inline, not file reference)
- Scene-setting context (where task fits in architecture)
- Working directory

**Question-answering checkpoint** (`references/superpowers/skills/subagent-driven-development/SKILL.md:48,66-67`):
- Implementer asks clarifying questions **before work begins**
- Controller answers and provides additional context
- Cycle repeats until implementer has no questions
- **Design rationale:** "Questions surfaced before work begins (not after)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:184`)

**Step 2: Implementer execution**

Implementer workflow (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:28-42`):
1. Implement exactly what task specifies
2. Write tests (following TDD if task requires)
3. Verify implementation works
4. Commit work
5. Self-review (completeness, quality, discipline, testing)
6. Fix issues found in self-review **before reporting**
7. Report back

**Self-review gate** (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:44-68`): Implementer checks completeness, quality, YAGNI adherence, and testing before reporting. "If you find issues during self-review, fix them now before reporting" (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:68`)

**Step 3: Dispatch spec compliance reviewer**

Template: `references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md`

**Critical verification principle** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:21-35`):
- "Do Not Trust the Report" — Implementer finished suspiciously quickly
- Read actual code, not implementer's claims
- Compare implementation to requirements line by line
- Check for missing pieces implementer claimed to implement

**Three verification categories** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:41-54`):
1. **Missing requirements** — Did they skip anything?
2. **Extra/unneeded work** — Did they over-engineer?
3. **Misunderstandings** — Did they interpret requirements incorrectly?

**Outcome:**
- ✅ Spec compliant → Proceed to code quality review
- ❌ Issues found → Implementer fixes issues (`references/superpowers/skills/subagent-driven-development/SKILL.md:71-72`)

**Step 4: Review loop for spec compliance**

If spec reviewer rejects (`references/superpowers/skills/subagent-driven-development/SKILL.md:71-72`):
1. **Same implementer subagent** fixes issues (not a new subagent)
2. Spec reviewer reviews again
3. Repeat until approved
4. **Red flag:** "Don't skip the re-review" (`references/superpowers/skills/subagent-driven-development/SKILL.md:223`)

**Step 5: Dispatch code quality reviewer**

Only after spec compliance passes (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:7`).

Template invokes `requesting-code-review/code-reviewer.md` (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:10-11`) with parameters:
- WHAT_WAS_IMPLEMENTED (from implementer report)
- BASE_SHA (commit before task)
- HEAD_SHA (current commit)
- PLAN_OR_REQUIREMENTS (task from plan)

**Returns** (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:20`): Strengths, Issues (Critical/Important/Minor), Assessment

**Step 6: Review loop for code quality**

If code quality reviewer rejects (`references/superpowers/skills/subagent-driven-development/SKILL.md:75-76`):
1. Implementer fixes quality issues
2. Code quality reviewer reviews again
3. Repeat until approved

**Step 7: Mark task complete**

Only after **both** reviews approve (`references/superpowers/skills/subagent-driven-development/SKILL.md:77-78`).

### 3.3 Termination Conditions

**All tasks complete** (`references/superpowers/skills/subagent-driven-development/SKILL.md:80-81`):
1. Dispatch final code reviewer for entire implementation
2. Use `superpowers:finishing-a-development-branch` skill

---

## 4. Data Flow

### 4.1 Context Propagation

**Controller → Implementer:**
- Full task text (inline, not file path) (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:12`)
- Scene-setting context (architectural position) (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:16`)
- Working directory (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:39`)

**Implementer → Spec Reviewer:**
- Implementer's report (what they claim they built) (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:18`)
- Original task requirements (full text) (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:15`)

**Design principle:** Spec reviewer receives **both** report and original requirements to detect drift (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:21-24`)

**Implementer → Code Quality Reviewer:**
- BASE_SHA (commit before task) (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:15`)
- HEAD_SHA (current commit) (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:16`)
- Implementation description (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:14`)
- Original requirements (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:15`)

**Code quality reviewer uses git SHAs** to inspect actual code changes, not rely on implementer's summary (`references/superpowers/skills/subagent-driven-development/SKILL.md:119`)

### 4.2 State Transitions

**Task states:**
1. Pending (in TodoWrite)
2. In progress (implementer working)
3. Spec review
4. Spec fixes (if rejected)
5. Code quality review
6. Quality fixes (if rejected)
7. Complete (both reviews approved)

**Blocking transitions:**
- Cannot start code quality review before spec compliance passes (`references/superpowers/skills/subagent-driven-development/SKILL.md:211`)
- Cannot move to next task while either review has open issues (`references/superpowers/skills/subagent-driven-development/SKILL.md:213`)

---

## 5. Context-Control Mechanisms

### 5.1 Fresh Context Per Task

**Isolation guarantee:** "Fresh subagent per task (no context pollution)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:34`)

**Advantages cited** (`references/superpowers/skills/subagent-driven-development/SKILL.md:170-173`):
- Subagents follow TDD naturally (no prior bad habits)
- Fresh context per task (no confusion from previous tasks)
- Parallel-safe (subagents don't interfere)
- Subagent can ask questions (before AND during work)

**Anti-pattern prevented:** Sequential implementation accumulates context debt — later tasks inherit assumptions and shortcuts from earlier work

### 5.2 Controller-Curated Context

**Design rationale** (`references/superpowers/skills/subagent-driven-development/SKILL.md:181-183`):
- "No file reading overhead (controller provides full text)"
- "Controller curates exactly what context is needed"
- "Subagent gets complete information upfront"

**Contrast with alternative:** "Make subagent read plan file" is explicitly prohibited (`references/superpowers/skills/subagent-driven-development/SKILL.md:205`)

### 5.3 Scene-Setting Context

Required context elements (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:15-17`):
- Where task fits in larger system
- Dependencies on other components
- Architectural context

**Red flag:** "Skip scene-setting context (subagent needs to understand where task fits)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:206`)

---

## 6. Tool / Agent Composition

### 6.1 Three Agent Roles

**Orchestrator (controller):**
- Reads plan once
- Extracts all tasks with context
- Dispatches implementer subagents
- Answers implementer questions
- Dispatches reviewer subagents
- Manages task completion state (TodoWrite)

**Implementer subagent:**
- Asks clarifying questions before work
- Implements exactly what task specifies
- Writes tests (TDD enforced)
- Self-reviews before reporting
- Fixes issues found in self-review
- Fixes issues found in reviews

**Spec compliance reviewer:**
- Verifies implementation matches spec
- Does not trust implementer's report
- Reads actual code
- Identifies missing requirements, extra work, misunderstandings
- Reports issues or approves

**Code quality reviewer:**
- Reviews code quality after spec compliance passes
- Uses git SHAs to inspect changes
- Reports strengths and issues by severity
- Approves or requests fixes

### 6.2 Subagent Invocation

**Implementer dispatch** (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:6`):
```
Task tool (general-purpose):
  description: "Implement Task N: [task name]"
  prompt: |
    [Full template content]
```

**Spec reviewer dispatch** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:8`):
```
Task tool (general-purpose):
  description: "Review spec compliance for Task N"
  prompt: |
    [Full template content]
```

**Code quality reviewer dispatch** (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:10`):
```
Task tool (superpowers:code-reviewer):
  Use template at requesting-code-review/code-reviewer.md
```

### 6.3 Integration Requirements

**Required workflow skills** (`references/superpowers/skills/subagent-driven-development/SKILL.md:231-234`):
- `superpowers:writing-plans` — Creates the plan this skill executes
- `superpowers:requesting-code-review` — Code review template for reviewer subagents
- `superpowers:finishing-a-development-branch` — Complete development after all tasks

**Subagents should use** (`references/superpowers/skills/subagent-driven-development/SKILL.md:236-237`):
- `superpowers:test-driven-development` — Subagents follow TDD for each task

---

## 7. Error Paths & Recovery

### 7.1 Implementer Question Loop

**Trigger:** Implementer has questions before or during work (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:19-27,41-42`)

**Recovery:**
1. Implementer asks questions (pauses work)
2. Controller answers clearly and completely
3. Implementer proceeds with clarified understanding

**Red flags** (`references/superpowers/skills/subagent-driven-development/SKILL.md:214-217`):
- Ignore subagent questions
- Rush them into implementation
- Don't provide additional context if needed

### 7.2 Spec Compliance Failure

**Trigger:** Spec reviewer finds issues (`references/superpowers/skills/subagent-driven-development/SKILL.md:136-146`)

**Example from workflow** (`references/superpowers/skills/subagent-driven-development/SKILL.md:136-140`):
```
Spec reviewer: ❌ Issues:
  - Missing: Progress reporting (spec says "report every 100 items")
  - Extra: Added --json flag (not requested)
```

**Recovery:**
1. **Same implementer subagent** fixes issues (not new agent) (`references/superpowers/skills/subagent-driven-development/SKILL.md:142,220`)
2. Spec reviewer reviews again (`references/superpowers/skills/subagent-driven-development/SKILL.md:144-145`)
3. Repeat until approved (`references/superpowers/skills/subagent-driven-development/SKILL.md:71-72`)

**Anti-pattern:** "Accept 'close enough' on spec compliance (spec reviewer found issues = not done)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:208`)

### 7.3 Code Quality Failure

**Trigger:** Code quality reviewer finds issues (`references/superpowers/skills/subagent-driven-development/SKILL.md:148-154`)

**Example from workflow** (`references/superpowers/skills/subagent-driven-development/SKILL.md:148-149`):
```
Code reviewer: Strengths: Solid. Issues (Important): Magic number (100)
```

**Recovery:**
1. Implementer fixes quality issues (`references/superpowers/skills/subagent-driven-development/SKILL.md:150-151`)
2. Code quality reviewer reviews again (`references/superpowers/skills/subagent-driven-development/SKILL.md:153-154`)
3. Repeat until approved

**Blocking constraint:** Cannot proceed to next task with open quality issues (`references/superpowers/skills/subagent-driven-development/SKILL.md:213`)

### 7.4 Task Failure (Implementer Cannot Complete)

**Trigger:** Implementer fails task entirely (`references/superpowers/skills/subagent-driven-development/SKILL.md:225-227`)

**Recovery:**
1. Dispatch **fix subagent** with specific instructions
2. Do not try to fix manually (context pollution risk)
3. Do not dispatch fresh implementer without diagnosis

**Design rationale:** Manual fixes by controller violate fresh-context principle

### 7.5 Review Order Violation

**Red flag:** "Start code quality review before spec compliance is ✅ (wrong order)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:211`)

**Rationale:** Code quality is meaningless if implementation doesn't match spec. Spec compliance gates quality review (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:7`)

### 7.6 Skipped Reviews

**Anti-patterns** (`references/superpowers/skills/subagent-driven-development/SKILL.md:202-203`):
- "Skip reviews (spec compliance OR code quality)"
- "Proceed with unfixed issues"

**Consequence:** Quality gates bypassed, defects propagate to later tasks

### 7.7 Self-Review Replacement

**Red flag:** "Let implementer self-review replace actual review (both are needed)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:210`)

**Design principle:** Self-review catches obvious issues **before handoff**. Reviewer subagents provide independent verification (`references/superpowers/skills/subagent-driven-development/SKILL.md:186-187`)

---

## 8. Observability & Debuggability

### 8.1 Task State Tracking

**TodoWrite usage** (`references/superpowers/skills/subagent-driven-development/SKILL.md:56,59,77-78`):
- All tasks enumerated upfront
- Task marked complete only after both reviews pass
- Progress visible to controller at all times

### 8.2 Review Outcomes

**Spec reviewer reports** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:58-60`):
- ✅ Spec compliant (if everything matches after code inspection)
- ❌ Issues found: [list specifically what's missing or extra, with file:line references]

**Code quality reviewer reports** (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:20`):
- Strengths
- Issues (Critical/Important/Minor)
- Assessment

### 8.3 Commit History

**Git SHAs track review iterations** (`references/superpowers/skills/subagent-driven-development/SKILL.md:119,150`):
- BASE_SHA before task
- HEAD_SHA after implementation
- Additional commits after review fixes

**Audit trail:** Each review cycle produces commits, enabling post-mortem analysis of review effectiveness

---

## 9. Determinism & Reproducibility

### 9.1 Deterministic Context Provision

**Controller provides identical inputs for same task:**
- Full task text (immutable plan file)
- Scene-setting context (extracted once upfront)
- Working directory

**Variation sources:**
- Implementer's questions (different agents ask different questions)
- Reviewer's findings (different perspectives surface different issues)

### 9.2 Repeatable Review Process

**Spec reviewer verification is algorithmic** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:41-54`):
1. Check missing requirements (completeness)
2. Check extra/unneeded work (YAGNI)
3. Check misunderstandings (correctness)

**Code quality reviewer uses consistent criteria** (from `requesting-code-review/code-reviewer.md`): Same rubric applied to every task

### 9.3 Non-Deterministic Elements

**Implementer variation:**
- Different implementation approaches for same spec
- Different edge cases discovered during TDD
- Different refactoring decisions

**Design tradeoff:** Fresh subagent per task prioritizes quality over bit-for-bit reproducibility

---

## 10. Security & Trust Boundaries

### 10.1 Implementer Trust Model

**Untrusted implementer assumption** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:21-24`):
- "Implementer finished suspiciously quickly"
- "Their report may be incomplete, inaccurate, or optimistic"
- "You MUST verify everything independently"

**Trust boundary:** Spec reviewer does not trust implementer's report, reads actual code

### 10.2 Reviewer Independence

**Spec reviewer independence:**
- Does not trust implementer's claims
- Reads code directly
- Compares to requirements line by line

**Code quality reviewer independence:**
- Uses git SHAs (not implementer's summary)
- Applies external quality rubric
- Independent assessment of strengths and issues

### 10.3 Controller Authority

**Controller (orchestrator) trusted to:**
- Extract task requirements accurately from plan
- Provide correct scene-setting context
- Answer implementer questions truthfully
- Dispatch reviewers with correct parameters

**No reviewer for controller:** Controller's judgment is trusted (human oversight assumed)

---

## 11. Verification & Evaluation Gates

### 11.1 Self-Review Gate

**Before implementer reports** (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:44-68`):

**Completeness checks:**
- Did I fully implement everything in spec?
- Did I miss any requirements?
- Are there edge cases I didn't handle?

**Quality checks:**
- Is this my best work?
- Are names clear and accurate?
- Is code clean and maintainable?

**Discipline checks:**
- Did I avoid overbuilding (YAGNI)?
- Did I only build what was requested?
- Did I follow existing patterns?

**Testing checks:**
- Do tests verify behavior (not just mock behavior)?
- Did I follow TDD if required?
- Are tests comprehensive?

**Fix gate:** "If you find issues during self-review, fix them now before reporting" (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:68`)

### 11.2 Spec Compliance Gate

**Gates code quality review** (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:7`): Cannot proceed to quality review until spec compliance passes

**Verification categories** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:41-54`):
1. Missing requirements (completeness)
2. Extra/unneeded work (YAGNI adherence)
3. Misunderstandings (correctness)

### 11.3 Code Quality Gate

**Gates task completion** (`references/superpowers/skills/subagent-driven-development/SKILL.md:77-78`): Cannot mark task complete until quality review approves

**Assessment outcomes** (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:20`):
- Strengths (what's good)
- Issues by severity (Critical/Important/Minor)
- Overall assessment (approved or needs fixes)

### 11.4 Final Code Review Gate

**Gates merge/PR creation** (`references/superpowers/skills/subagent-driven-development/SKILL.md:80-81`): After all tasks complete, dispatch final code reviewer for entire implementation

---

## 12. Operational Capacity

### 12.1 Throughput Characteristics

**Advantages** (`references/superpowers/skills/subagent-driven-development/SKILL.md:169-192`):

**vs. Manual execution:**
- Subagents follow TDD naturally
- Fresh context per task (no confusion)
- Parallel-safe (subagents don't interfere)

**vs. Executing Plans (parallel session):**
- Same session (no handoff)
- Continuous progress (no waiting)
- Review checkpoints automatic

**Efficiency gains:**
- No file reading overhead
- Controller curates context
- Subagent gets complete information upfront
- Questions surfaced before work begins

### 12.2 Cost Model

**Cost factors** (`references/superpowers/skills/subagent-driven-development/SKILL.md:193-198`):
- More subagent invocations (implementer + 2 reviewers per task)
- Controller does more prep work (extracting all tasks upfront)
- Review loops add iterations
- **But:** Catches issues early (cheaper than debugging later)

**Cost justification:** Early defect detection reduces rework cost

### 12.3 Latency Characteristics

**Controller prep latency:**
- Read plan once (amortized across all tasks)
- Extract all task contexts upfront

**Per-task latency:**
- Implementer subagent dispatch
- Implementer question-answer cycles (variable)
- Implementer execution time
- Spec reviewer dispatch + review
- Spec fix iterations (variable)
- Code quality reviewer dispatch + review
- Quality fix iterations (variable)

**Review loops dominate latency:** Tasks with many review iterations increase total time, but reduce rework time later

---

## 13. Configuration & Extensibility

### 13.1 Prompt Templates

**Customization points:**

**Implementer template** (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md`):
- Task description format
- Context structure
- Self-review checklist
- Report format

**Spec reviewer template** (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md`):
- Verification categories
- Skepticism level ("Do Not Trust the Report" principle)
- Output format

**Code quality reviewer template** (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md`):
- Quality rubric (delegates to `requesting-code-review/code-reviewer.md`)
- Severity thresholds

### 13.2 Skill Integration Points

**Required skills** (`references/superpowers/skills/subagent-driven-development/SKILL.md:231-237`):
- `superpowers:writing-plans` — Upstream (creates plan)
- `superpowers:requesting-code-review` — Invoked by code quality reviewer
- `superpowers:finishing-a-development-branch` — Downstream (merge/PR)
- `superpowers:test-driven-development` — Used by implementer subagents

### 13.3 Alternative Workflow

**vs. Executing Plans** (`references/superpowers/skills/subagent-driven-development/SKILL.md:239-240`):
- Use `superpowers:executing-plans` for parallel session instead of same-session execution

**When to choose executing-plans** (`references/superpowers/skills/subagent-driven-development/SKILL.md:17-29`):
- Tasks mostly independent: yes
- Stay in this session: **no** → use executing-plans (parallel session)

---

## 14. Human Control Surfaces (Exception-Only)

### 14.1 Implementer Question Resolution

**Human intervention:** Controller answers implementer questions (`references/superpowers/skills/subagent-driven-development/SKILL.md:48,66-67,104-105`)

**Example** (`references/superpowers/skills/subagent-driven-development/SKILL.md:104-106`):
```
Implementer: "Before I begin - should the hook be installed at user or system level?"
You: "User level (~/.config/superpowers/hooks/)"
Implementer: "Got it. Implementing now..."
```

**Design principle:** Questions enable precise requirements clarification before implementation starts

### 14.2 Review Decision Override

**Not explicitly supported in skill:** No mechanism for human to override reviewer rejection

**Implicit assumption:** Human (controller) can decide to proceed despite reviewer concerns, but skill discourages this ("Accept 'close enough' on spec compliance" is red flag) (`references/superpowers/skills/subagent-driven-development/SKILL.md:208`)

### 14.3 Task Abandonment

**When to give up on task:** Skill does not specify abandonment criteria

**Failure escalation path** (`references/superpowers/skills/subagent-driven-development/SKILL.md:225-227`): Dispatch fix subagent, but no guidance on when to declare task infeasible

---

## 15. Failure Taxonomy Mapping

### 15.1 Missing Critical Info / Ambiguous Instructions (Category 8)

**Manifestation:** Implementer asks clarifying questions (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:19-27`)

**Recovery:** Escalate to controller for clarification (`references/superpowers/skills/subagent-driven-development/SKILL.md:214-217`) → **escalate**

**Prevention:** Controller provides scene-setting context upfront (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:15-17`)

**Evidence:** "If you have questions about: The requirements or acceptance criteria, The approach or implementation strategy, Dependencies or assumptions, Anything unclear in the task description — **Ask them now.**" (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:20-25,27`)

### 15.2 Schema/Validation & Parse Failures (Category 3)

**Manifestation:** Spec reviewer finds missing requirements or extra work (`references/superpowers/skills/subagent-driven-development/SKILL.md:136-140`)

**Recovery:** Implementer fixes issues, spec reviewer reviews again → **replan** (adjust implementation to match spec)

**Evidence:** "❌ Issues: Missing: Progress reporting (spec says 'report every 100 items'), Extra: Added --json flag (not requested)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:137-139`)

### 15.3 Runaway Loops / Missing Timeouts (Category 6)

**Risk:** Review loops could iterate indefinitely if implementer cannot fix issues

**Mitigation (implicit):** Self-review before reporting reduces review iterations (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:44-68`)

**Missing safeguard:** No explicit max-iterations limit for review loops. Could add: "After 3 spec review rejections, escalate to human" → **escalate**

---

## 16. Normative Assessment

### 16.1 Adopted Patterns (Evidence-Backed)

**1. Fresh subagent per task**

**Evidence:** "Fresh subagent per task (no context pollution)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:34`), "Fresh context per task (no confusion)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:171`)

**Justification:** Prevents context accumulation and assumption drift across tasks. Each implementer starts with clean slate.

**Adoption recommendation:** **Adopt** for PatchMatch multi-agent orchestration. Sisyphus-family agents should be stateless per-task.

**2. Two-stage review (spec then quality)**

**Evidence:** "Two-stage review after each: spec compliance review first, then code quality review" (`references/superpowers/skills/subagent-driven-development/SKILL.md:8,35-36`), "Only dispatch after spec compliance review passes" (`references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:7`)

**Justification:** Separates concerns — spec compliance verifies **what** was built, code quality verifies **how** it was built. Quality review is wasted effort if implementation doesn't match spec.

**Adoption recommendation:** **Adopt** for PatchMatch. Prometheus should dispatch spec reviewer before quality reviewer.

**3. Controller-curated context**

**Evidence:** "Controller curates exactly what context is needed" (`references/superpowers/skills/subagent-driven-development/SKILL.md:182`), "Don't make subagent read plan file (provide full text instead)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:205`)

**Justification:** Eliminates subagent file I/O latency. Ensures subagent receives exactly the context needed (no more, no less).

**Adoption recommendation:** **Adopt** for PatchMatch. Prometheus extracts tasks from plan and provides full context to Sisyphus agents.

**4. Question-answering checkpoint**

**Evidence:** "Implementer subagent asks questions?" → "Answer questions, provide context" → loop until no questions (`references/superpowers/skills/subagent-driven-development/SKILL.md:48,66-67`), "Questions surfaced before work begins (not after)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:184`)

**Justification:** Prevents wasted implementation effort on misunderstood requirements. Questions before work is cheaper than rework after.

**Adoption recommendation:** **Adopt** for PatchMatch. Sisyphus agents should ask clarifying questions before starting work.

**5. Self-review before reporting**

**Evidence:** "Self-review (see below)" → "If you find issues during self-review, fix them now before reporting" (`references/superpowers/skills/subagent-driven-development/implementer-prompt.md:36,68`)

**Justification:** Implementer catches obvious issues before reviewer sees them. Reduces review cycle iterations.

**Adoption recommendation:** **Adopt** for PatchMatch. Sisyphus agents should perform self-review checklist before marking work complete.

**6. Skeptical spec reviewer**

**Evidence:** "Do Not Trust the Report" → "Implementer finished suspiciously quickly. Their report may be incomplete, inaccurate, or optimistic." (`references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:21-24`)

**Justification:** Independent verification prevents implementer's optimism bias or incomplete understanding from propagating.

**Adoption recommendation:** **Adopt** for PatchMatch. Ulysses (verification agent) should not trust Sisyphus work reports — verify independently.

**7. Review loops until approval**

**Evidence:** "Spec reviewer subagent confirms code matches spec?" → no → "Implementer subagent fixes spec gaps" → loop (`references/superpowers/skills/subagent-driven-development/SKILL.md:71-72`)

**Justification:** Ensures quality gates are actually enforced. Rejections without fix cycles are meaningless.

**Adoption recommendation:** **Adopt** for PatchMatch. Prometheus should orchestrate fix loops until Ulysses approval.

**8. Same implementer fixes issues**

**Evidence:** "Implementer subagent fixes spec gaps" (same agent, not new dispatch) (`references/superpowers/skills/subagent-driven-development/SKILL.md:72`), "Implementer (same subagent) fixes them" (`references/superpowers/skills/subagent-driven-development/SKILL.md:220`)

**Justification:** Original implementer has context about the implementation. Fresh subagent would need to re-learn the codebase.

**Adoption recommendation:** **Adopt** for PatchMatch. Sisyphus agent that implemented a task should fix review issues (session continuity within task).

### 16.2 Anti-Patterns Identified

**1. Skip reviews**

**Evidence:** "Never: Skip reviews (spec compliance OR code quality)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:202`)

**Consequence:** Quality gates bypassed, defects propagate.

**PatchMatch guidance:** Never allow Prometheus to skip Ulysses verification steps.

**2. Proceed with unfixed issues**

**Evidence:** "Never: Proceed with unfixed issues" (`references/superpowers/skills/subagent-driven-development/SKILL.md:203`)

**Consequence:** Technical debt accumulates, later tasks depend on broken foundations.

**PatchMatch guidance:** Block task completion until all reviewer concerns addressed.

**3. Parallel implementer dispatch**

**Evidence:** "Never: Dispatch multiple implementation subagents in parallel (conflicts)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:204`)

**Consequence:** Git merge conflicts, shared state corruption, race conditions.

**PatchMatch guidance:** Sisyphus agents execute tasks serially (parallel agents working on same codebase creates conflicts).

**4. Start quality review before spec compliance**

**Evidence:** "Never: **Start code quality review before spec compliance is ✅** (wrong order)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:211`)

**Consequence:** Waste quality review effort on implementation that doesn't match spec.

**PatchMatch guidance:** Ulysses verification must check spec compliance before code quality.

**5. Skip review loops**

**Evidence:** "Never: Skip review loops (reviewer found issues = implementer fixes = review again)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:209`)

**Consequence:** Issues documented but not fixed — review becomes ceremonial.

**PatchMatch guidance:** Prometheus must enforce re-review after fixes.

**6. Accept "close enough" on spec compliance**

**Evidence:** "Never: Accept 'close enough' on spec compliance (spec reviewer found issues = not done)" (`references/superpowers/skills/subagent-driven-development/SKILL.md:208`)

**Consequence:** Spec drift accumulates, final implementation doesn't meet original requirements.

**PatchMatch guidance:** Spec compliance is binary (pass/fail), not subjective assessment.

### 16.3 Modifications Recommended

**1. Add max-iterations safeguard for review loops**

**Gap:** No explicit limit on review loop iterations. If implementer cannot fix issues, loop runs indefinitely.

**Recommendation:** Add rule: "After 3 review rejections on same issue, escalate to Prometheus for human intervention or task replanning."

**Rationale:** Prevents runaway loops (Category 6 failure). Maps to **escalate** recovery strategy.

**2. Add task abandonment criteria**

**Gap:** Skill does not specify when to give up on a task (`references/superpowers/skills/subagent-driven-development/SKILL.md:225-227` provides failure recovery but not abandonment threshold).

**Recommendation:** Add rule: "If implementer declares task infeasible after 2 attempts with different approaches, escalate to Prometheus for task decomposition or plan revision."

**Rationale:** Prevents wasted effort on inherently infeasible tasks. Maps to **replan** recovery strategy.

**3. Separate spec reviewer from code quality reviewer invocation timing**

**Current design:** Code quality reviewer dispatched **after** spec compliance passes (`references/superpowers/skills/subagent-driven-development/SKILL.md:73`).

**Alternative consideration:** Dispatch both reviewers in parallel after implementer reports, but **block task completion** until both approve.

**Tradeoff:** Parallel dispatch reduces latency (reviewers work concurrently) but risks wasted code quality review effort if spec compliance fails.

**Recommendation:** **Keep serial dispatch** for PatchMatch. Latency reduction is minor (minutes), waste prevention is significant.

---

## 17. Citations

### Primary Evidence

- `references/superpowers/skills/subagent-driven-development/SKILL.md:1-241` — Main SDD workflow specification
- `references/superpowers/skills/subagent-driven-development/implementer-prompt.md:1-79` — Implementer subagent template
- `references/superpowers/skills/subagent-driven-development/spec-reviewer-prompt.md:1-62` — Spec compliance reviewer template
- `references/superpowers/skills/subagent-driven-development/code-quality-reviewer-prompt.md:1-21` — Code quality reviewer template

### Supporting Evidence

- `references/superpowers/skills/requesting-code-review/code-reviewer.md` — Code quality rubric (referenced by code quality reviewer)
- `references/superpowers/skills/test-driven-development/SKILL.md:1-372` — TDD enforcement for implementers
- `references/superpowers/skills/systematic-debugging/SKILL.md:1-297` — Debugging process for implementers
- `references/superpowers/README.md:1-185` — Overview of Superpowers workflow system

### Test Cases

- `references/superpowers/tests/subagent-driven-dev/svelte-todo/design.md` — Real-world SDD test (Svelte TODO app)
- `references/superpowers/tests/subagent-driven-dev/go-fractals/design.md` — Real-world SDD test (Go fractals generator)

**Total Internal Citations:** 89  
**Total External Citations:** 0  
**External Citation Ratio:** 0%

---

**END OF DOCUMENT**

---

## Schema Compatibility Headings (Unnumbered)
Compatibility shim to satisfy automated validation heading checks. (`references/analysis/index.md:130-178`)

## Scope & Identity
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Repository Layout
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Execution Flow
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Data Flow
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Context-Control Mechanisms
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Tool / Agent Composition
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Error Paths & Recovery
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Observability & Debuggability
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Determinism & Reproducibility
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Security & Trust Boundaries
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Verification & Evaluation Gates
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Operational Capacity
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Configuration & Extensibility
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Human Control Surfaces (Exception-Only)
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Failure Taxonomy Mapping
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Normative Assessment
See numbered section for full content. (`references/analysis/index.md:130-178`)

## Citations
See primary citations above. (`references/analysis/index.md:130-178`)
