# validator scorecard

This scorecard is the bridge between `DESIGN.md` and rendered UI review.

The goal is not aesthetic scoring.
The goal is to decide whether a generated output is **contract-aligned, reviewable, and reusable**.

---

## Rating scale

### PASS
The output is acceptable for the selected profile.
Minor polish may remain, but the contract and implementation are directionally sound.

### WARN
The output is usable, but the contract is underspecified or the implementation needs tightening.
A future failure is likely unless the rule is clarified. Required checks with insufficient Evidence are also WARN; acceptance remains pending. WARN must not imply usability was verified.

### FAIL
The output violates the contract, breaks readability or usability, or reveals that the contract is missing a required rule.

---

## Scorecard dimensions

| Dimension | PASS | WARN | FAIL |
|---|---|---|---|
| Locale clarity | Locale and profile are explicit | Locale or profile is implied but not explicit | Locale or profile is missing |
| Font fallback | Japanese fallback is explicit and reasonable | Fallback exists but platform behavior is uncertain | Japanese fallback is absent or unstable |
| Long paragraph readability | Long Japanese paragraphs are comfortable to read | Slightly dense or slightly loose but usable | Cramped, tiring, or visibly unstable |
| Heading wrapping | Headings wrap naturally at target widths | Some headings are borderline awkward | Headings wrap in clearly broken positions |
| Mixed-script stability | Japanese-English mixed text feels coherent | Some mixed text looks uneven | Mixed text visibly breaks rhythm or hierarchy |
| URL / long token overflow | Long tokens wrap without harming layout | Overflow handling works but hurts rhythm in places | Tokens overflow or force layout breakage |
| Table density | Tables remain scannable and readable | Density is borderline for repeated use | Tables are too tight, too loose, or visually unstable |
| Form readability | Labels, help text, errors, and controls stay readable | Form is usable but visually strained | Form copy becomes cramped or ambiguous |
| Mobile stability | Mobile layout remains readable and operable | Some areas need refinement | Mobile layout breaks readability or operability |
| Contract traceability | Problems can be mapped back to a contract rule | Some issues are only loosely traceable | Failures cannot be traced back to any contract rule |
| Accessibility (optional layer) | Keyboard walk and accessible names checked against `docs/accessibility-review.md` | Layer applied partially; unchecked items recorded as `Not verified` | A control has no accessible name, no visible focus, or no keyboard path |

---

## Review scope and acceptance

Record the contract rule, surface/state, method and Evidence separately from finding severity. The optional accessibility layer chooses additional review coverage; it never exempts a requirement already present in DESIGN.md or an existing gate.

- A verified violation of an applicable mandatory rule is FAIL.
- An unverified mandatory check remains WARN with acceptance pending; record `Not verified`.
- An optional check not performed is `Not verified`, not PASS. Do not claim full accessibility approval.
- A confirmed escalation trigger remains HIGH, including an incidental discovery outside the planned review scope. Record its impact and route it for review; HIGH alone does not assert a new contract rule, change automated CI, or certify WCAG conformance.
- An advisory observation without a violated mandatory rule stays a proposal. Aesthetic preference alone is not FAIL.
- Record inapplicable checks with the reason and the rule's exceptions; do not silently count them as passes.

Examples: an untested keyboard requirement is WARN/acceptance pending; a tested missing keyboard path required by the contract is FAIL/HIGH; a preferred color without a contract violation is a proposal.

## Finding severity

The overall rating above grades the output. Individual findings carry a severity, so a ranked report does not average a blocker away.

- `HIGH`: blocks a task, misleads the user, hides content or controls, risks data loss, or repeats systemically across screens.
- `MEDIUM`: meaningfully harms comprehension, efficiency, adaptability or consistency.
- `LOW`: isolated polish with limited task impact.

Within a severity, rank by reach: a finding against a shared token, template rule or common component outranks the same symptom in one leaf screen. Consolidate one root cause into one finding and list every confirmed location in it.

### Escalation triggers

Once confirmed by inspection, these are `HIGH` on sight, whatever the surface:

- An interactive control with no accessible name.
- A keyboard-reachable control with no visible focus indicator.
- A control or path reachable by pointer but not by keyboard.
- Motion or auto-playing content that ignores `prefers-reduced-motion`.
- Content or a control clipped, overlapped or unreachable at 320px width or 200% zoom.
- Text or a control whose rendered contrast pair fails the ratio required by `docs/accessibility-review.md`.
- State or meaning carried by color alone.
- A destructive action with no confirmation, undo or distinct treatment.
- Truncated content with no way to reach the full value.
- An error that names no way to recover from it.

Triggers set severity only; whether the symptom is present is decided by the check that owns the rule.

### Evidence and the cheaper fix

Every finding cites where it was observed (file, fixture, URL, viewport and state) and shows the current behavior. A check that could not be run is recorded as `Not verified`, never as a finding and never as a pass.

When more than one fix would work, prefer the earliest that does:

1. **Delete** what space, a native element or an existing rule already carries.
2. **Use the platform**: the native element or control instead of a custom rebuild.
3. **Reuse what the project has**: an existing token, spacing step or contract rule before any new value.
4. **Correct the value** in the owning layer.
5. **Add** a new token, wrapper or rule only when the above cannot fix it.

Severity and fix preference are adapted from `better-interface` in [jakubkrehel/skills](https://github.com/jakubkrehel/skills) (MIT; commit `672ae44ace6aaed65b86cbb1e2fd6fbea0e79578`, checked 2026-11-29), restructured for this repository's PASS / WARN / FAIL scale and Japanese UI scope. See `docs/accessibility-review.md` for the companion layer and full provenance.

---

## Review workflow

### Step 1. Static check
Review the contract before reviewing the screen.

Check:
- Locale is explicit
- Profile is explicit
- Typography rules are present
- Line-break / overflow strategy is stated
- Validation targets are written
- Global anti-patterns are not present

### Step 2. Visual check
Review the rendered output against actual UI fragments.

Check:
- Long paragraph
- Mixed-script heading
- Long URL or long token
- Table
- Form
- Mobile width

For visual cues such as repeated cards or decorative gradients, use [conditional visual review](../docs/conditional-visual-review.md). Record the observation, task impact and reason to keep or change it; aesthetic preference alone is not a contract FAIL.

### Step 3. Contract return
Every WARN or FAIL should be returned to one of these buckets:

- Missing rule
- Weak profile default
- Missing fixture
- Validator gap
- Implementation bug

---

## Review summary template

```md
## Summary
PASS / WARN / FAIL

## Profile
media / saas / docs / dashboard / base

## Static check
- Locale:
- Profile:
- Typography:
- Line-break / overflow:
- Validation targets:

## Visual check
- Long paragraph:
- Mixed-script heading:
- Long token overflow:
- Table:
- Form:
- Mobile:
- Accessibility (optional layer): checked / Not verified

## Findings (ranked by severity, then reach)
- Severity: HIGH / MEDIUM / LOW
- Location and state:
- Evidence:
- Not verified:

## Contract return
- Missing rule:
- Weak default:
- Missing fixture:
- Validator gap:
- Implementation bug:

## Next action
```
