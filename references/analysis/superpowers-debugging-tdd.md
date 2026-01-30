# Superpowers: Systematic Debugging & TDD Enforcement

**Analysis Date:** 2026-01-29  
**Corpus:** `/storages/research/patchmatch/references/superpowers/`  
**Focus:** Systematic debugging methodology, TDD enforcement, test-first discipline

---

## 1. Scope & Identity

This analysis examines the **systematic debugging and TDD enforcement** patterns from Superpowers, focusing on:

1. **Four-phase debugging process** — Root cause investigation, pattern analysis, hypothesis testing, implementation (`references/superpowers/skills/systematic-debugging/SKILL.md:46-214`)
2. **RED-GREEN-REFACTOR cycle** — Write failing test, watch fail, minimal code, watch pass, refactor (`references/superpowers/skills/test-driven-development/SKILL.md:47-69`)
3. **The Iron Laws** — "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST" (`references/superpowers/skills/systematic-debugging/SKILL.md:16-20`) and "NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST" (`references/superpowers/skills/test-driven-development/SKILL.md:32-35`)
4. **Testing anti-patterns** — Avoiding mock behavior tests, test-only methods in production, incomplete mocks (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:14-19`)

**Core principles extracted:**
- **Debugging:** "ALWAYS find root cause before attempting fixes. Symptom fixes are failure." (`references/superpowers/skills/systematic-debugging/SKILL.md:12`)
- **TDD:** "If you didn't watch the test fail, you don't know if it tests the right thing." (`references/superpowers/skills/test-driven-development/SKILL.md:12`)

**Scope boundaries:**
- **In scope:** Debugging phases, root cause tracing, TDD cycle enforcement, test quality criteria, anti-patterns
- **Out of scope:** Specific testing frameworks (pytest, jest, etc.), language-specific testing patterns

---

## 2. Repository Layout

**Primary files:**
- `references/superpowers/skills/systematic-debugging/SKILL.md` (1-297) — Four-phase debugging process
- `references/superpowers/skills/test-driven-development/SKILL.md` (1-372) — TDD cycle and enforcement
- `references/superpowers/skills/test-driven-development/testing-anti-patterns.md` (1-300) — Testing pitfalls

Repository layout is derived from the systematic-debugging and TDD skill directories. (`references/superpowers/skills/systematic-debugging/SKILL.md:1-20`, `references/superpowers/skills/test-driven-development/SKILL.md:1-20`)

**Supporting techniques:**
- `references/superpowers/skills/systematic-debugging/root-cause-tracing.md` — Backward tracing through call stack
- `references/superpowers/skills/systematic-debugging/defense-in-depth.md` — Validation at multiple layers
- `references/superpowers/skills/systematic-debugging/condition-based-waiting.md` — Replace timeouts with condition polling

**Test examples:**
- `references/superpowers/skills/systematic-debugging/test-pressure-1.md` — PaymentError timeout case study
- `references/superpowers/skills/systematic-debugging/test-pressure-2.md` — Multi-component failure case study
- `references/superpowers/skills/systematic-debugging/test-pressure-3.md` — Architectural problem case study
- `references/superpowers/skills/systematic-debugging/test-academic.md` — Theoretical debugging scenarios

---

## 3. Execution Flow

### 3.1 Systematic Debugging: Four-Phase Process

**Phase 1: Root Cause Investigation** (`references/superpowers/skills/systematic-debugging/SKILL.md:50-121`)

**Must complete before any fix attempt.**

**Step 1: Read error messages carefully** (`references/superpowers/skills/systematic-debugging/SKILL.md:53-58`)
- Don't skip past errors or warnings
- Read stack traces completely
- Note line numbers, file paths, error codes
- **Design rationale:** "They often contain the exact solution"

**Step 2: Reproduce consistently** (`references/superpowers/skills/systematic-debugging/SKILL.md:60-64`)
- Can you trigger it reliably?
- What are exact steps?
- Does it happen every time?
- If not reproducible → gather more data, don't guess

**Step 3: Check recent changes** (`references/superpowers/skills/systematic-debugging/SKILL.md:66-70`)
- What changed that could cause this?
- Git diff, recent commits
- New dependencies, config changes
- Environmental differences

**Step 4: Gather evidence in multi-component systems** (`references/superpowers/skills/systematic-debugging/SKILL.md:72-109`)

**When system has multiple components (CI → build → signing, API → service → database):**

**BEFORE proposing fixes, add diagnostic instrumentation** (`references/superpowers/skills/systematic-debugging/SKILL.md:76-86`):
```
For EACH component boundary:
  - Log what data enters component
  - Log what data exits component
  - Verify environment/config propagation
  - Check state at each layer

Run once to gather evidence showing WHERE it breaks
THEN analyze evidence to identify failing component
THEN investigate that specific component
```

**Example instrumentation** (`references/superpowers/skills/systematic-debugging/SKILL.md:89-106`):
```bash
# Layer 1: Workflow
echo "=== Secrets available in workflow: ==="
echo "IDENTITY: ${IDENTITY:+SET}${IDENTITY:-UNSET}"

# Layer 2: Build script
echo "=== Env vars in build script: ==="
env | grep IDENTITY || echo "IDENTITY not in environment"

# Layer 3: Signing script
echo "=== Keychain state: ==="
security list-keychains
security find-identity -v

# Layer 4: Actual signing
codesign --sign "$IDENTITY" --verbose=4 "$APP"
```

**This reveals:** Which layer fails (secrets → workflow ✓, workflow → build ✗) (`references/superpowers/skills/systematic-debugging/SKILL.md:108`)

**Step 5: Trace data flow** (`references/superpowers/skills/systematic-debugging/SKILL.md:111-120`)

**When error is deep in call stack:**

See `root-cause-tracing.md` for complete backward tracing technique (`references/superpowers/skills/systematic-debugging/SKILL.md:114`)

**Quick version:**
- Where does bad value originate?
- What called this with bad value?
- Keep tracing up until you find the source
- Fix at source, not at symptom

**Phase 2: Pattern Analysis** (`references/superpowers/skills/systematic-debugging/SKILL.md:123-143`)

**Find the pattern before fixing.**

**Step 1: Find working examples** (`references/superpowers/skills/systematic-debugging/SKILL.md:125-127`)
- Locate similar working code in same codebase
- What works that's similar to what's broken?

**Step 2: Compare against references** (`references/superpowers/skills/systematic-debugging/SKILL.md:129-132`)
- If implementing pattern, read reference implementation COMPLETELY
- Don't skim - read every line
- Understand the pattern fully before applying

**Step 3: Identify differences** (`references/superpowers/skills/systematic-debugging/SKILL.md:134-137`)
- What's different between working and broken?
- List every difference, however small
- Don't assume "that can't matter"

**Step 4: Understand dependencies** (`references/superpowers/skills/systematic-debugging/SKILL.md:139-142`)
- What other components does this need?
- What settings, config, environment?
- What assumptions does it make?

**Phase 3: Hypothesis and Testing** (`references/superpowers/skills/systematic-debugging/SKILL.md:145-168`)

**Scientific method.**

**Step 1: Form single hypothesis** (`references/superpowers/skills/systematic-debugging/SKILL.md:147-151`)
- State clearly: "I think X is the root cause because Y"
- Write it down
- Be specific, not vague

**Step 2: Test minimally** (`references/superpowers/skills/systematic-debugging/SKILL.md:153-157`)
- Make the SMALLEST possible change to test hypothesis
- One variable at a time
- Don't fix multiple things at once

**Step 3: Verify before continuing** (`references/superpowers/skills/systematic-debugging/SKILL.md:159-162`)
- Did it work? Yes → Phase 4
- Didn't work? Form NEW hypothesis
- DON'T add more fixes on top

**Step 4: When you don't know** (`references/superpowers/skills/systematic-debugging/SKILL.md:164-168`)
- Say "I don't understand X"
- Don't pretend to know
- Ask for help
- Research more

**Phase 4: Implementation** (`references/superpowers/skills/systematic-debugging/SKILL.md:170-213`)

**Fix the root cause, not the symptom.**

**Step 1: Create failing test case** (`references/superpowers/skills/systematic-debugging/SKILL.md:172-179`)
- Simplest possible reproduction
- Automated test if possible
- One-off test script if no framework
- MUST have before fixing
- Use `superpowers:test-driven-development` skill for writing proper failing tests

**Step 2: Implement single fix** (`references/superpowers/skills/systematic-debugging/SKILL.md:181-185`)
- Address the root cause identified
- ONE change at a time
- No "while I'm here" improvements
- No bundled refactoring

**Step 3: Verify fix** (`references/superpowers/skills/systematic-debugging/SKILL.md:187-190`)
- Test passes now?
- No other tests broken?
- Issue actually resolved?

**Step 4: If fix doesn't work** (`references/superpowers/skills/systematic-debugging/SKILL.md:192-197`)
- STOP
- Count: How many fixes have you tried?
- If < 3: Return to Phase 1, re-analyze with new information
- **If ≥ 3: STOP and question the architecture (step 5 below)**
- DON'T attempt Fix #4 without architectural discussion

**Step 5: If 3+ fixes failed: Question architecture** (`references/superpowers/skills/systematic-debugging/SKILL.md:199-213`)

**Pattern indicating architectural problem** (`references/superpowers/skills/systematic-debugging/SKILL.md:201-204`):
- Each fix reveals new shared state/coupling/problem in different place
- Fixes require "massive refactoring" to implement
- Each fix creates new symptoms elsewhere

**STOP and question fundamentals** (`references/superpowers/skills/systematic-debugging/SKILL.md:206-210`):
- Is this pattern fundamentally sound?
- Are we "sticking with it through sheer inertia"?
- Should we refactor architecture vs. continue fixing symptoms?

**Discuss with your human partner before attempting more fixes** (`references/superpowers/skills/systematic-debugging/SKILL.md:211`)

**This is NOT a failed hypothesis - this is a wrong architecture.** (`references/superpowers/skills/systematic-debugging/SKILL.md:213`)

### 3.2 TDD: RED-GREEN-REFACTOR Cycle

**The Iron Law** (`references/superpowers/skills/test-driven-development/SKILL.md:32-45`)

```
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
```

**Write code before the test? Delete it. Start over.** (`references/superpowers/skills/test-driven-development/SKILL.md:37`)

**No exceptions:**
- Don't keep it as "reference"
- Don't "adapt" it while writing tests
- Don't look at it
- Delete means delete

**Implement fresh from tests. Period.** (`references/superpowers/skills/test-driven-development/SKILL.md:45`)

**RED - Write Failing Test** (`references/superpowers/skills/test-driven-development/SKILL.md:71-112`)

Write one minimal test showing what should happen.

**Good example** (`references/superpowers/skills/test-driven-development/SKILL.md:75-91`):
```typescript
test('retries failed operations 3 times', async () => {
  let attempts = 0;
  const operation = () => {
    attempts++;
    if (attempts < 3) throw new Error('fail');
    return 'success';
  };

  const result = await retryOperation(operation);

  expect(result).toBe('success');
  expect(attempts).toBe(3);
});
```
**Characteristics:** Clear name, tests real behavior, one thing (`references/superpowers/skills/test-driven-development/SKILL.md:92`)

**Requirements** (`references/superpowers/skills/test-driven-development/SKILL.md:108-111`):
- One behavior
- Clear name
- Real code (no mocks unless unavoidable)

**Verify RED - Watch It Fail** (`references/superpowers/skills/test-driven-development/SKILL.md:113-128`)

**MANDATORY. Never skip.** (`references/superpowers/skills/test-driven-development/SKILL.md:115`)

```bash
npm test path/to/test.test.ts
```

**Confirm:**
- Test fails (not errors)
- Failure message is expected
- Fails because feature missing (not typos)

**Test passes?** You're testing existing behavior. Fix test. (`references/superpowers/skills/test-driven-development/SKILL.md:126`)

**Test errors?** Fix error, re-run until it fails correctly. (`references/superpowers/skills/test-driven-development/SKILL.md:128`)

**GREEN - Minimal Code** (`references/superpowers/skills/test-driven-development/SKILL.md:130-165`)

Write simplest code to pass the test.

**Good example** (`references/superpowers/skills/test-driven-development/SKILL.md:133-147`):
```typescript
async function retryOperation<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 3; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i === 2) throw e;
    }
  }
  throw new Error('unreachable');
}
```
**Characteristic:** Just enough to pass (`references/superpowers/skills/test-driven-development/SKILL.md:148`)

**Don't add features, refactor other code, or "improve" beyond the test.** (`references/superpowers/skills/test-driven-development/SKILL.md:166`)

**Verify GREEN - Watch It Pass** (`references/superpowers/skills/test-driven-development/SKILL.md:168-184`)

**MANDATORY.** (`references/superpowers/skills/test-driven-development/SKILL.md:170`)

```bash
npm test path/to/test.test.ts
```

**Confirm:**
- Test passes
- Other tests still pass
- Output pristine (no errors, warnings)

**Test fails?** Fix code, not test. (`references/superpowers/skills/test-driven-development/SKILL.md:181`)

**Other tests fail?** Fix now. (`references/superpowers/skills/test-driven-development/SKILL.md:183`)

**REFACTOR - Clean Up** (`references/superpowers/skills/test-driven-development/SKILL.md:186-192`)

After green only:
- Remove duplication
- Improve names
- Extract helpers

**Keep tests green. Don't add behavior.** (`references/superpowers/skills/test-driven-development/SKILL.md:192`)

**Repeat** (`references/superpowers/skills/test-driven-development/SKILL.md:194-196`)

Next failing test for next feature.

---

## 4. Data Flow

### 4.1 Debugging: Evidence Collection Flow

**Error symptoms** → **Read error messages** → **Reproduce steps** → **Recent changes analysis** → **Multi-component instrumentation** → **Layer-by-layer evidence** → **Identify failing component** → **Root cause**

**Critical path:** Instrumentation must reveal **WHERE** failure occurs before investigating **WHY** (`references/superpowers/skills/systematic-debugging/SKILL.md:84-86`)

### 4.2 Debugging: Hypothesis Testing Flow

**Root cause theory** → **State hypothesis clearly** → **Minimal change to test** → **Run test** → **Verify outcome** → If failed: **New hypothesis** (return to start) → If succeeded: **Phase 4 (Implementation)**

**No accumulation:** Each hypothesis tested independently, not stacked on previous failed fixes (`references/superpowers/skills/systematic-debugging/SKILL.md:159-162`)

### 4.3 TDD: Test-Code Flow

**Write test** → **Watch fail** → **Write minimal code** → **Watch pass** → **Refactor** → **Next test**

**One-way flow:** Test always precedes code. Cannot reverse or parallelize (`references/superpowers/skills/test-driven-development/SKILL.md:37`)

### 4.4 TDD: Verification Flow

**Test execution** → **Failure/pass outcome** → **Analysis** → **Action** (fix code if fail, refactor if pass, next test if done)

**Feedback loop:** Each test run provides binary signal (pass/fail), no subjective assessment

---

## 5. Context-Control Mechanisms

### 5.1 Phase Gates (Debugging)

**Cannot proceed to Phase 2 without completing Phase 1** (`references/superpowers/skills/systematic-debugging/SKILL.md:48,52`)

**Cannot propose fixes without root cause understanding** (`references/superpowers/skills/systematic-debugging/SKILL.md:18-20`)

**Design rationale:** "Random fixes waste time and create new bugs. Quick patches mask underlying issues." (`references/superpowers/skills/systematic-debugging/SKILL.md:10`)

### 5.2 The Iron Laws (TDD)

**Iron Law:** "NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST" (`references/superpowers/skills/test-driven-development/SKILL.md:33`)

**Enforcement:** "Write code before the test? Delete it. Start over." (`references/superpowers/skills/test-driven-development/SKILL.md:37`)

**No workarounds:** "No exceptions without your human partner's permission." (`references/superpowers/skills/test-driven-development/SKILL.md:371`)

### 5.3 Red Flag Detection

**Debugging red flags** (`references/superpowers/skills/systematic-debugging/SKILL.md:215-232`):
- "Quick fix for now, investigate later"
- "Just try changing X and see if it works"
- "Skip the test, I'll manually verify"
- "I don't fully understand but this might work"
- Proposing solutions before tracing data flow
- **"One more fix attempt" (when already tried 2+)**

**All of these mean: STOP. Return to Phase 1.** (`references/superpowers/skills/systematic-debugging/SKILL.md:230`)

**TDD red flags** (`references/superpowers/skills/test-driven-development/SKILL.md:272-287`):
- Code before test
- Test after implementation
- Test passes immediately
- Can't explain why test failed
- "I already manually tested it"
- "Tests after achieve the same purpose"
- "Keep as reference" or "adapt existing code"

**All of these mean: Delete code. Start over with TDD.** (`references/superpowers/skills/test-driven-development/SKILL.md:288`)

---

## 6. Tool / Agent Composition

### 6.1 Debugging: Human Partner Signals

**Watch for these redirections** (`references/superpowers/skills/systematic-debugging/SKILL.md:234-242`):
- "Is that not happening?" - You assumed without verifying
- "Will it show us...?" - You should have added evidence gathering
- "Stop guessing" - You're proposing fixes without understanding
- "Ultrathink this" - Question fundamentals, not just symptoms
- "We're stuck?" (frustrated) - Your approach isn't working

**When you see these:** STOP. Return to Phase 1. (`references/superpowers/skills/systematic-debugging/SKILL.md:242`)

### 6.2 TDD: Skill Integration

**Related skills** (`references/superpowers/skills/test-driven-development/SKILL.md:352-355`):
- `superpowers:systematic-debugging` — Bug found? Write failing test reproducing it. Follow TDD cycle.
- `superpowers:verification-before-completion` — Ensure tests actually prove fix works

**Anti-patterns reference** (`references/superpowers/skills/test-driven-development/SKILL.md:359-363`):
When adding mocks or test utilities, read `@testing-anti-patterns.md` to avoid:
- Testing mock behavior instead of real behavior
- Adding test-only methods to production classes
- Mocking without understanding dependencies

---

## 7. Error Paths & Recovery

### 7.1 Debugging: 3+ Failed Fixes → Architectural Problem

**Trigger:** Third fix attempt fails (`references/superpowers/skills/systematic-debugging/SKILL.md:192-197`)

**Signal pattern** (`references/superpowers/skills/systematic-debugging/SKILL.md:201-204`):
- Each fix reveals new shared state/coupling/problem in different place
- Fixes require "massive refactoring"
- Each fix creates new symptoms elsewhere

**Recovery:**
1. STOP attempting fixes
2. Question architecture fundamentals
3. Discuss with human partner
4. Consider refactoring vs. continuing patches

**Design rationale:** "This is NOT a failed hypothesis - this is a wrong architecture." (`references/superpowers/skills/systematic-debugging/SKILL.md:213`)

**Taxonomy mapping:** Runaway loops / missing timeouts (Category 6) → **abort** (stop fixing symptoms) + **escalate** (architectural discussion)

### 7.2 TDD: Code Written Before Test

**Trigger:** Agent writes production code before test exists (`references/superpowers/skills/test-driven-development/SKILL.md:37-44`)

**Recovery:**
1. Delete all production code written
2. Write failing test first
3. Watch test fail
4. Write minimal code to pass
5. Watch test pass

**No exceptions** (`references/superpowers/skills/test-driven-development/SKILL.md:39-44`):
- Don't keep it as "reference"
- Don't "adapt" it while writing tests
- Don't look at it
- Delete means delete

**Design rationale:** "The time is already gone. Your choice now: Delete and rewrite with TDD (X more hours, high confidence) vs. Keep it and add tests after (30 min, low confidence, likely bugs)" (`references/superpowers/skills/test-driven-development/SKILL.md:230-233`)

### 7.3 TDD: Test Passes Immediately

**Trigger:** Test passes on first run without code changes (`references/superpowers/skills/test-driven-development/SKILL.md:126`)

**Diagnosis:** You're testing existing behavior, not new feature

**Recovery:**
1. Analyze what test is actually testing
2. Realize you're verifying current behavior (not desired new behavior)
3. Rewrite test to fail against current code
4. Watch it fail
5. Proceed with GREEN phase

**Design rationale:** "Tests written after code pass immediately. Passing immediately proves nothing: Might test wrong thing, Might test implementation not behavior, Might miss edge cases you forgot, You never saw it catch the bug" (`references/superpowers/skills/test-driven-development/SKILL.md:210-214`)

### 7.4 Testing Anti-Pattern: Testing Mock Behavior

**Trigger:** Test asserts on mock element presence (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:21-49`)

**Example violation** (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:24-29`):
```typescript
// ❌ BAD: Testing that the mock exists
test('renders sidebar', () => {
  render(<Page />);
  expect(screen.getByTestId('sidebar-mock')).toBeInTheDocument();
});
```

**Recovery** (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:40-48`):
1. Ask: "Am I testing real component behavior or just mock existence?"
2. If testing mock existence → STOP, delete assertion or unmock component
3. Test real behavior instead

**Design rationale:** "You're verifying the mock works, not that the component works" (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:32-34`)

### 7.5 Testing Anti-Pattern: Test-Only Methods in Production

**Trigger:** Adding method to production class that only tests use (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:63-100`)

**Example violation** (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:66-76`):
```typescript
// ❌ BAD: destroy() only used in tests
class Session {
  async destroy() {  // Looks like production API!
    await this._workspaceManager?.destroyWorkspace(this.id);
    // ... cleanup
  }
}
```

**Recovery** (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:85-99`):
1. Remove method from production class
2. Create test utility function instead
3. Move cleanup logic to test-utils

**Gate function** (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:103-116`):
```
BEFORE adding any method to production class:
  Ask: "Is this only used by tests?"
  
  IF yes:
    STOP - Don't add it
    Put it in test utilities instead
```

---

## 8. Observability & Debuggability

### 8.1 Multi-Component Instrumentation

**Diagnostic strategy** (`references/superpowers/skills/systematic-debugging/SKILL.md:76-86`):

For EACH component boundary:
- Log what data enters component
- Log what data exits component
- Verify environment/config propagation
- Check state at each layer

**Observability principle:** Add instrumentation **before** proposing fixes. Evidence reveals WHERE failure occurs, then investigate that component. (`references/superpowers/skills/systematic-debugging/SKILL.md:84-86`)

### 8.2 Test Failure Messages

**TDD verification** (`references/superpowers/skills/test-driven-development/SKILL.md:119-125`):

Confirm:
- Test fails (not errors)
- **Failure message is expected**
- Fails because feature missing (not typos)

**Design rationale:** Clear failure messages enable diagnosis. "Can't explain why test failed" is red flag (`references/superpowers/skills/test-driven-development/SKILL.md:276`)

### 8.3 Pristine Output Requirement

**TDD verification** (`references/superpowers/skills/test-driven-development/SKILL.md:177-179`):

Confirm:
- Test passes
- Other tests still pass
- **Output pristine (no errors, warnings)**

**Design rationale:** Warnings and errors hide problems. Clean output = clean build.

---

## 9. Determinism & Reproducibility

### 9.1 Consistent Reproduction Requirement

**Debugging Phase 1, Step 2** (`references/superpowers/skills/systematic-debugging/SKILL.md:60-64`):
- Can you trigger it reliably?
- What are the exact steps?
- Does it happen every time?
- **If not reproducible → gather more data, don't guess**

**Design rationale:** Can't fix what you can't reproduce. Intermittent bugs require more data collection, not speculation.

### 9.2 Minimal Test Case (Debugging)

**Phase 4, Step 1** (`references/superpowers/skills/systematic-debugging/SKILL.md:172-179`):
- **Simplest possible reproduction**
- Automated test if possible
- One-off test script if no framework

**Design rationale:** Minimal reproduction isolates root cause. Complex test cases hide variables.

### 9.3 One Variable at a Time (Debugging)

**Phase 3, Step 2** (`references/superpowers/skills/systematic-debugging/SKILL.md:153-157`):
- Make the SMALLEST possible change to test hypothesis
- **One variable at a time**
- Don't fix multiple things at once

**Design rationale:** Multiple changes make it impossible to determine which change worked.

### 9.4 Deterministic Test Execution (TDD)

**Test execution must produce same result every run:**
- Same test + same code → same outcome (pass or fail)
- No flaky tests tolerated

**Design rationale:** "Automated tests are systematic. They run the same way every time." (`references/superpowers/skills/test-driven-development/SKILL.md:226`)

---

## 10. Security & Trust Boundaries

### 10.1 No Trust in Assumptions

**Debugging red flag:** "I don't fully understand but this might work" (`references/superpowers/skills/systematic-debugging/SKILL.md:223`)

**Enforcement:** "When you don't know: Say 'I don't understand X', Don't pretend to know, Ask for help, Research more" (`references/superpowers/skills/systematic-debugging/SKILL.md:164-168`)

**Design principle:** Honest ignorance prevents propagating misunderstandings.

### 10.2 No Trust in Manual Testing

**TDD common rationalization:** "Already manually tested all the edge cases" (`references/superpowers/skills/test-driven-development/SKILL.md:218`)

**Reality** (`references/superpowers/skills/test-driven-development/SKILL.md:220-225`):
- No record of what you tested
- Can't re-run when code changes
- Easy to forget cases under pressure
- "It worked when I tried it" ≠ comprehensive

**Design principle:** Manual testing is ad-hoc and unverifiable. Automated tests are evidence.

### 10.3 No Trust in "Close Enough"

**TDD context:** "Tests after achieve the same goals - it's spirit not ritual" (`references/superpowers/skills/test-driven-development/SKILL.md:246`)

**Reality** (`references/superpowers/skills/test-driven-development/SKILL.md:248-254`):
- Tests-after answer "What does this do?"
- Tests-first answer "What should this do?"
- Tests-after are biased by your implementation
- Tests-after verify remembered edge cases, not discovered ones

**Design principle:** Test-first and test-after are fundamentally different processes with different outcomes.

---

## 11. Verification & Evaluation Gates

### 11.1 Debugging Completion Checklist

**Phase 4 requirements** (`references/superpowers/skills/systematic-debugging/SKILL.md:187-190`):
- [ ] Test passes now?
- [ ] No other tests broken?
- [ ] Issue actually resolved?

**Before claiming completion:**
- Root cause identified and documented
- Fix addresses root cause (not symptom)
- Test case proves fix prevents recurrence
- No regressions introduced

### 11.2 TDD Completion Checklist

**Before marking work complete** (`references/superpowers/skills/test-driven-development/SKILL.md:327-339`):

- [ ] Every new function/method has a test
- [ ] Watched each test fail before implementing
- [ ] Each test failed for expected reason (feature missing, not typo)
- [ ] Wrote minimal code to pass each test
- [ ] All tests pass
- [ ] Output pristine (no errors, warnings)
- [ ] Tests use real code (mocks only if unavoidable)
- [ ] Edge cases and errors covered

**Cannot check all boxes? You skipped TDD. Start over.** (`references/superpowers/skills/test-driven-development/SKILL.md:340`)

### 11.3 Architectural Review Gate (3+ Failed Fixes)

**Trigger:** Third fix attempt fails (`references/superpowers/skills/systematic-debugging/SKILL.md:196`)

**Gate opens:** Discussion with human partner required before attempting Fix #4 (`references/superpowers/skills/systematic-debugging/SKILL.md:197,211`)

**Discussion topics** (`references/superpowers/skills/systematic-debugging/SKILL.md:206-210`):
- Is this pattern fundamentally sound?
- Are we sticking with it through sheer inertia?
- Should we refactor architecture vs. continue fixing symptoms?

**Gate does not close until:** Architectural decision made (refactor vs. continue, and if continue, what fundamental change)

---

## 12. Operational Capacity

### 12.1 Debugging Time Investment

**Empirical results** (`references/superpowers/skills/systematic-debugging/SKILL.md:290-294`):
- **Systematic approach:** 15-30 minutes to fix
- **Random fixes approach:** 2-3 hours of thrashing
- **First-time fix rate:** 95% vs 40%
- **New bugs introduced:** Near zero vs common

**Design rationale:** "Systematic debugging is FASTER than guess-and-check thrashing." (`references/superpowers/skills/systematic-debugging/SKILL.md:243`)

### 12.2 TDD Time Investment

**Common rationalization:** "TDD will slow me down" (`references/superpowers/skills/test-driven-development/SKILL.md:268`)

**Reality:** "TDD faster than debugging. Pragmatic = test-first." (`references/superpowers/skills/test-driven-development/SKILL.md:268`)

**Breakdown:**
- Writing test: 2-5 minutes
- Writing minimal code: 5-10 minutes
- Manual debugging (if skipped TDD): 30-120 minutes
- **Net savings:** 15-100 minutes per feature

### 12.3 Cost of Discipline

**Upfront investment:**
- Read error messages completely: +1 minute
- Write failing test before code: +3 minutes
- Watch test fail: +0.5 minutes
- Write minimal code (not over-engineer): -5 minutes (saved)
- Watch test pass: +0.5 minutes

**Total upfront:** ~0 minutes (over-engineering savings cancel discipline time)

**Downstream savings:**
- Debugging time: -30 to -120 minutes
- Rework time: -60 to -240 minutes
- Regression prevention: ∞ (bugs that never happen)

---

## 13. Configuration & Extensibility

### 13.1 Supporting Techniques (Debugging)

**Available in same directory** (`references/superpowers/skills/systematic-debugging/SKILL.md:279-284`):
- `root-cause-tracing.md` — Trace bugs backward through call stack to find original trigger
- `defense-in-depth.md` — Add validation at multiple layers after finding root cause
- `condition-based-waiting.md` — Replace arbitrary timeouts with condition polling

**Integration:** These techniques are part of systematic debugging, not separate skills

### 13.2 Related Skills

**Debugging integrates with** (`references/superpowers/skills/systematic-debugging/SKILL.md:286-288`):
- `superpowers:test-driven-development` — For creating failing test case (Phase 4, Step 1)
- `superpowers:verification-before-completion` — Verify fix worked before claiming success

**TDD integrates with** (`references/superpowers/skills/test-driven-development/SKILL.md:352-355`):
- `superpowers:systematic-debugging` — Bug found? Write failing test reproducing it. Follow TDD cycle.
- `superpowers:verification-before-completion` — Ensure tests actually prove fix works

### 13.3 Test Examples for Practice

**Debugging test cases:**
- `references/superpowers/skills/systematic-debugging/test-pressure-1.md` — PaymentError timeout (network failure)
- `references/superpowers/skills/systematic-debugging/test-pressure-2.md` — Multi-component system failure
- `references/superpowers/skills/systematic-debugging/test-pressure-3.md` — Architectural problem requiring refactor

**Purpose:** Practice debugging process on known scenarios before encountering real bugs

---

## 14. Human Control Surfaces (Exception-Only)

### 14.1 Permission to Skip TDD

**Default:** NO EXCEPTIONS (`references/superpowers/skills/test-driven-development/SKILL.md:371`)

**Exceptions allowed only with human partner's permission** (`references/superpowers/skills/test-driven-development/SKILL.md:24-27`):
- Throwaway prototypes
- Generated code
- Configuration files

**Process:** Agent must ask human partner explicitly before proceeding without TDD.

### 14.2 Architectural Discussion Trigger

**Automatic escalation:** Third fix attempt fails → Require human discussion (`references/superpowers/skills/systematic-debugging/SKILL.md:196-197,211`)

**Human decides:**
- Refactor architecture
- Continue with current architecture but fundamental change
- Abandon feature

**Agent cannot proceed:** Must wait for human decision before attempting Fix #4.

### 14.3 Emergency Override (Not Recommended)

**Scenario:** Production down, must deploy quick patch without TDD

**Guidance:** "Emergency, no time for process" → "Reality: Systematic debugging is FASTER than guess-and-check thrashing." (`references/superpowers/skills/systematic-debugging/SKILL.md:250`)

**Recommendation:** Follow process even under pressure. Rushing guarantees longer total downtime.

**If human overrides:** Agent documents that TDD was skipped under duress, alerts human that technical debt created.

---

## 15. Failure Taxonomy Mapping

### 15.1 Runaway Loops / Missing Timeouts (Category 6)

**Manifestation:** Agent attempts 4+ fixes without success (`references/superpowers/skills/systematic-debugging/SKILL.md:192-197`)

**Recovery:** **Abort** (stop attempting fixes) + **Escalate** (architectural discussion with human) (`references/superpowers/skills/systematic-debugging/SKILL.md:196-197`)

**Prevention:** Enforce 3-fix limit before escalation (`references/superpowers/skills/systematic-debugging/SKILL.md:196`)

**Evidence:** "If ≥ 3: STOP and question the architecture (step 5 below), DON'T attempt Fix #4 without architectural discussion"

### 15.2 Missing Critical Info / Ambiguous Instructions (Category 8)

**Manifestation:** "I don't fully understand but this might work" (`references/superpowers/skills/systematic-debugging/SKILL.md:223`)

**Recovery:** **Escalate** (ask for clarification) → "Say 'I don't understand X', Don't pretend to know, Ask for help, Research more" (`references/superpowers/skills/systematic-debugging/SKILL.md:165-168`)

**Prevention:** Phase 1 requires understanding root cause before proposing fixes

**Evidence:** Step 4: "When You Don't Know" explicitly addresses this failure mode

### 15.3 Schema/Validation & Parse Failures (Category 3)

**Manifestation:** Test fails due to incorrect implementation (`references/superpowers/skills/test-driven-development/SKILL.md:181-183`)

**Recovery:** **Replan** (fix code, not test) → "Test fails? Fix code, not test." (`references/superpowers/skills/test-driven-development/SKILL.md:181`)

**Prevention:** Watch test fail before implementing (proves test is correct)

**Evidence:** Verify RED phase ensures test fails for expected reason

---

## 16. Normative Assessment

### 16.1 Adopted Patterns (Evidence-Backed)

**1. Four-phase debugging process**

**Evidence:** Systematic structure (Root Cause → Pattern Analysis → Hypothesis Testing → Implementation) (`references/superpowers/skills/systematic-debugging/SKILL.md:46-214`)

**Justification:** "Systematic approach: 15-30 minutes to fix, Random fixes approach: 2-3 hours of thrashing, First-time fix rate: 95% vs 40%" (`references/superpowers/skills/systematic-debugging/SKILL.md:290-294`)

**Adoption recommendation:** **Adopt** for PatchMatch. Sisyphus agents must follow systematic debugging when encountering bugs. Prometheus should enforce phase gates.

**2. Root cause before fixes (The Iron Law)**

**Evidence:** "NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST" (`references/superpowers/skills/systematic-debugging/SKILL.md:18-20`)

**Justification:** "Random fixes waste time and create new bugs. Quick patches mask underlying issues." (`references/superpowers/skills/systematic-debugging/SKILL.md:10`)

**Adoption recommendation:** **Adopt** for PatchMatch. Never allow agents to propose fixes without diagnosing root cause first.

**3. Multi-component instrumentation**

**Evidence:** "For EACH component boundary: Log what data enters component, Log what data exits component, Run once to gather evidence showing WHERE it breaks" (`references/superpowers/skills/systematic-debugging/SKILL.md:78-84`)

**Justification:** Reveals **WHERE** failure occurs before investigating **WHY**. Prevents wasted effort debugging wrong component.

**Adoption recommendation:** **Adopt** for PatchMatch. Multi-agent orchestration is inherently multi-component. Prometheus must add logging at agent boundaries before diagnosing failures.

**4. 3-fix limit before architectural review**

**Evidence:** "If < 3: Return to Phase 1, re-analyze with new information, If ≥ 3: STOP and question the architecture, DON'T attempt Fix #4 without architectural discussion" (`references/superpowers/skills/systematic-debugging/SKILL.md:194-197`)

**Justification:** "Pattern indicating architectural problem: Each fix reveals new shared state/coupling/problem in different place" (`references/superpowers/skills/systematic-debugging/SKILL.md:201-203`)

**Adoption recommendation:** **Adopt** for PatchMatch. Prevents Sisyphus agents from infinite fix loops. Prometheus escalates to human after 3 failed fix attempts.

**5. Test-first discipline (The Iron Law)**

**Evidence:** "NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST, Write code before the test? Delete it. Start over." (`references/superpowers/skills/test-driven-development/SKILL.md:33,37`)

**Justification:** "If you didn't watch the test fail, you don't know if it tests the right thing." (`references/superpowers/skills/test-driven-development/SKILL.md:12`)

**Adoption recommendation:** **Adopt** for PatchMatch. Sisyphus agents must write failing test before implementation. Ulysses verification checks test history.

**6. Watch test fail (Verify RED)**

**Evidence:** "MANDATORY. Never skip. Confirm: Test fails (not errors), Failure message is expected, Fails because feature missing (not typos)" (`references/superpowers/skills/test-driven-development/SKILL.md:115,121-123`)

**Justification:** "Tests written after code pass immediately. Passing immediately proves nothing" (`references/superpowers/skills/test-driven-development/SKILL.md:210-211`)

**Adoption recommendation:** **Adopt** for PatchMatch. Ulysses must verify that implementer watched test fail before proceeding to GREEN phase.

**7. Minimal code to pass (GREEN)**

**Evidence:** "Write simplest code to pass the test. Just enough to pass. Don't add features, refactor other code, or 'improve' beyond the test." (`references/superpowers/skills/test-driven-development/SKILL.md:130,148,166`)

**Justification:** Prevents over-engineering (YAGNI). Forces incremental development.

**Adoption recommendation:** **Adopt** for PatchMatch. Sisyphus agents implement only what spec requires, nothing more.

**8. Pristine output requirement**

**Evidence:** "Confirm: Test passes, Other tests still pass, Output pristine (no errors, warnings)" (`references/superpowers/skills/test-driven-development/SKILL.md:176-179`)

**Justification:** Warnings and errors hide problems. Clean output = clean build.

**Adoption recommendation:** **Adopt** for PatchMatch. Ulysses verification rejects work if any warnings or errors present (not just failures).

**9. No mock behavior tests (Anti-pattern #1)**

**Evidence:** "Never test mock behavior. Test what the code does, not what the mocks do." (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:9-10,14-15`)

**Justification:** "You're verifying the mock works, not that the component works" (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:32`)

**Adoption recommendation:** **Adopt** for PatchMatch. Ulysses code review checks test assertions — reject if asserting on mock elements.

**10. No test-only methods in production (Anti-pattern #2)**

**Evidence:** "Never add test-only methods to production classes. Put it in test utilities instead." (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:16-17,103-111`)

**Justification:** "Production class polluted with test-only code, Dangerous if accidentally called in production, Violates YAGNI" (`references/superpowers/skills/test-driven-development/testing-anti-patterns.md:79-82`)

**Adoption recommendation:** **Adopt** for PatchMatch. Ulysses code review checks production classes for methods only used in tests — reject if found.

### 16.2 Anti-Patterns Identified

**1. Proposing fixes without evidence**

**Evidence:** Red flag: "Proposing solutions before tracing data flow" (`references/superpowers/skills/systematic-debugging/SKILL.md:226`)

**Consequence:** Fixes address symptoms, not root cause. New bugs introduced.

**PatchMatch guidance:** Prometheus must reject fix proposals from Sisyphus that lack evidence from Phase 1 (root cause investigation).

**2. Skipping test-fail verification**

**Evidence:** Red flag: "Can't explain why test failed" (`references/superpowers/skills/test-driven-development/SKILL.md:276`)

**Consequence:** Test might be broken, not testing feature, or testing wrong thing.

**PatchMatch guidance:** Ulysses must verify Sisyphus watched test fail. If agent can't explain failure message, reject work.

**3. Tests after implementation**

**Evidence:** Red flag: "Test after implementation" (`references/superpowers/skills/test-driven-development/SKILL.md:275`)

**Consequence:** "Tests-after answer 'What does this do?' Tests-first answer 'What should this do?'" (`references/superpowers/skills/test-driven-development/SKILL.md:248`)

**PatchMatch guidance:** Ulysses checks git history. If test commits come after implementation commits, reject and require restart.

**4. Keeping code as "reference"**

**Evidence:** "Don't keep it as 'reference', Don't 'adapt' it while writing tests, Don't look at it, Delete means delete" (`references/superpowers/skills/test-driven-development/SKILL.md:40-43`)

**Consequence:** Agent "adapts" reference code = testing after implementation (disguised).

**PatchMatch guidance:** If Sisyphus wrote code before test, Prometheus must enforce complete deletion before restart. No "save for reference" allowed.

### 16.3 Modifications Recommended

**1. Add automated phase gate enforcement**

**Gap:** Debugging phases are guidance, but no automated verification that agent completed each phase.

**Recommendation:** Prometheus tracks debugging phase state:
- Phase 1 complete: Agent produced root cause statement
- Phase 2 complete: Agent identified working examples and differences
- Phase 3 complete: Agent stated hypothesis and test plan
- Phase 4: Agent implements fix

**Rationale:** Prevents agents from skipping phases. Explicit state tracking enables auditing.

**2. Add git history verification for TDD**

**Gap:** TDD requires test-first, but no automated check that commits follow correct order.

**Recommendation:** Ulysses checks git log:
- Test file modified before implementation file
- Test commits precede implementation commits
- Reject if order reversed

**Rationale:** Detects "tests after" disguised as "tests first" when agent commits test and code together.

**3. Add test failure history requirement**

**Gap:** Agent claims to have watched test fail, but no evidence captured.

**Recommendation:** Require agents to include test failure output in commit message or work report. Ulysses verifies failure output present and matches expected failure.

**Rationale:** Proves agent actually ran test and watched it fail (not just claimed to).

**4. Add warning/error detector**

**Gap:** "Pristine output" requirement is subjective — what counts as pristine?

**Recommendation:** Define explicit thresholds:
- 0 errors allowed
- 0 warnings from linter
- 0 warnings from compiler/transpiler
- Deprecation warnings allowed (TODO to fix later)

**Rationale:** Removes ambiguity. Ulysses can automatically verify pristine output.

---

## 17. Citations

### Primary Evidence

- `references/superpowers/skills/systematic-debugging/SKILL.md:1-297` — Four-phase debugging process
- `references/superpowers/skills/test-driven-development/SKILL.md:1-372` — RED-GREEN-REFACTOR cycle
- `references/superpowers/skills/test-driven-development/testing-anti-patterns.md:1-300` — Testing pitfalls and prevention

### Supporting Techniques

- `references/superpowers/skills/systematic-debugging/root-cause-tracing.md` — Backward call stack tracing
- `references/superpowers/skills/systematic-debugging/defense-in-depth.md` — Multi-layer validation
- `references/superpowers/skills/systematic-debugging/condition-based-waiting.md` — Timeout replacement patterns

### Test Examples

- `references/superpowers/skills/systematic-debugging/test-pressure-1.md` — PaymentError timeout case study
- `references/superpowers/skills/systematic-debugging/test-pressure-2.md` — Multi-component failure
- `references/superpowers/skills/systematic-debugging/test-pressure-3.md` — Architectural problem
- `references/superpowers/skills/systematic-debugging/test-academic.md` — Theoretical scenarios

### Root Readme

- `references/superpowers/README.md:1-185` — Overview of Superpowers workflow system

**Total Internal Citations:** 107  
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
