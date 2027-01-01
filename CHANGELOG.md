# Changelog

All notable changes to `jp-ui-contracts` are documented here.

## [Unreleased]

- Harden the notification-settings regression tests from an independent post-merge review: assert embedded initial errors do not take focus directly (not only via scroll position), compare stacked comparison frames against the content width instead of the raw viewport width, assert CLI error causes, and read the test server origin from the Playwright `baseURL`. Add state anchor links and visible frame borders to the comparison page, and give its section headings the IDs their `aria-labelledby` references expect.
- Add opt-in `check:ui --contract <DESIGN.md>` measurements using the existing Measured Elements table, with contract SHA-256 and per-check Evidence (schemaVersion 2). Preserve the default overflow-only CLI and schemaVersion 1.
- Add 19 subprocess regression cases for notification-settings: defective long labels, repaired states at three widths, declared scrolling/decorative counterexamples, legacy Evidence preservation and invalid inputs. The existing rendered CI runs these as resized desktop Chromium checks, not Pixel 7 emulation.

- Add a responsive notification-settings state comparison page reusing the existing before/after screens, with independent operations and four browser regression cases. Embedded initial errors no longer steal the host page focus; submitted errors still restore input focus.
- Separate mandatory acceptance, optional accessibility review coverage, finding severity and unverified checks in the review guidance. Existing contract rules and automated thresholds remain unchanged.

- Correct local-URL overflow measurements in quirks mode by measuring body when it is the scrolling element and the root scrollbar gutter is auto; retain root measurements otherwise (PR #33). Keep the 1 CSS px tolerance and document unverified combinations.
- Add condition-specific failure screenshots and failure-attribution JSON to rendered test Evidence, including a fallback for Chromium startup failures (PR #34). Preserve existing acceptance checks and state Chromium-only scope.
- Align validation documentation with the current measurement implementation and distinguish notification state coverage from the unimplemented side-by-side presentation requirement.

- Add finding severity (HIGH / MEDIUM / LOW), escalation triggers, evidence and `Not verified` recording, and a cheaper-fix preference order to the scorecard, adapted from `better-interface` in jakubkrehel/skills (MIT).
- Add an optional accessibility review layer (`docs/accessibility-review.md`): keyboard and accessible-name walks tied to WCAG 2.2 criteria, wired into the scorecard, review checklist and the review skill. It is a manual layer; no automated gate changes.
- Add a state coverage rule to the fixture matrix (normal / long / empty / error / loading rendered side by side), adapted from the `break` and `state-machine` skills in jakubkrehel/skills.
- Add narrow-width (320px) and 200% text-resize rules and a matching validation target to the base contract; add tabular-figures rules for changing numeric values to the base and dashboard contracts; note the iOS 16px input-zoom rule in the base contract and review checklist.
- Add `motion-expand` fixture, `recipes/motion.css`, and Japanese motion rules in the base contract (Section 10): animated surfaces must not clip Japanese text, state-changing labels must reserve their widest width, and `prefers-reduced-motion` must be honored.
- Add conditional visual review: separate required contract failures from contextual recommendations; retain source attribution for adapted review cues.
- Add a synthetic notification-settings before/after example with shared content and behavior across normal, long, empty and error states.
- Read opt-in measured elements directly from DESIGN.md; check font size, line height and local overflow with negative regression cases and screenshot/JSON Evidence. The local-URL CLI remains unchanged.
- Add one strict example contract and 16 browser cases across the two Chromium projects; retain all existing fixture and CLI coverage.
- Align current documentation with the published v0.3.1 release; preserve frozen preparation metadata and all published tags/assets.

## [0.3.1] — 2026-11-02

Published as [v0.3.1](https://github.com/hirokaji/jp-ui-contracts/releases/tag/v0.3.1) at `1a6b1e2baed6217aba649927669e03f5cb159f35`.

[Main validation](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41427743810), [verification only](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41428191857) and [publication](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41429015097) succeeded. Evidence artifact: `13132727036`. Strict contracts: 7; Python: 30; CLI: passed; browser: 27 passed, 1 intentional skip. The release retains its own Evidence ZIP and verification JSON, without reusing v0.3.0 Evidence.

- Validate publication walkthrough overflow with the CLI's 1px tolerance instead of requiring the captured before width of 549px. Retain the 412px Chromium gate, check evidence consistency and preserve observed widths.
- Preserve v0.3.0 manifest, tag and published assets. Candidate metadata and preparation notes remain frozen historical inputs; the GitHub Release records publication.

## [0.3.0] — 2026-11-02

Published as [v0.3.0 — local UI checks and onboarding](https://github.com/hirokaji/jp-ui-contracts/releases/tag/v0.3.0).

Release tag target: `ace9117f06ee337524dcaca097aa9372a73570e1`. [Main validation](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41414252638) and [manual publication](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41417707636) succeeded. The original `rendered-validation-evidence.zip` and `release-verification.json` are attached to the release.

### Added

- Local-URL Chromium horizontal-overflow checker with separate PASS / FAIL / ERROR outcomes, per-run screenshot/JSON Evidence, and explicit untested scope.
- CLI regression coverage for intended overflow, repaired output, HTTP and readiness failures, redirects, connection errors, and the hidden-content limitation.
- Synthetic Japanese-label before/after walkthrough, beginner setup guide, and validation coverage map.
- README comparison screenshots and measured results with commit/run provenance, plus separate user-app and repository-maintenance entry points.


### Changed

- Upgrade actions/checkout, actions/setup-node, actions/upload-artifact and actions/setup-python to v7.
- Update the pinned `@playwright/test` development dependency from 1.63.0 to 1.64.1.
- Keep the existing Japanese UI contracts, desktop/Pixel 7 Chromium gates, and screenshot/JSON/report Evidence workflow unchanged.

### Publication safeguards

- Finalize the v0.3.0 [release notes](docs/releases/v0.3.0.md) and [publication gate](docs/v0.3-release-gate.md).
- Add a manual publisher that verifies the exact main commit/run/artifact, preserves the original Evidence ZIP as a release asset, and refuses conflicting tags or mismatched assets.
- Preserve the v0.2.0 manifest unchanged and retire its metadata writer. Add publication guard and historical-preservation regression tests.

## [0.2.0] — 2026-09-14

Published as [`v0.2.0 — executable contract validation`](https://github.com/hirokaji/jp-ui-contracts/releases/tag/v0.2.0).

Release tag target: `ba4f44c65b18c27ba784d9171a80859f798c5c89`.

### Added

- zero-dependency `validators/contract.py`
  - parses Contract Metadata from `DESIGN.md`
  - validates locale, profile, review status, and validation targets
  - rejects `word-break: break-all` inside fenced CSS examples
  - supports stricter repository checks
  - exports a machine-readable JSON projection
- v0.2 `design-contract.schema.json` for generated projections
- `skills/japanese-ui-contract-review/SKILL.md`
- GitHub Actions contract validation workflow
- unit tests for parser and validator behavior
- release metadata consistency tests for `VERSION`, `package.json`, and `RELEASE_MANIFEST.json`
- fixture completeness gate for required P0/P1/P2 fixtures
- executable P0 fixture pages and review criteria for:
  - long Japanese paragraphs
  - mixed-script headings
  - long URL / machine token overflow
  - Japanese forms / IME / error states
- executable P1 fixture pages and review criteria for:
  - dense tables
  - mobile wrapping stress
- executable P2 fixture page and review criteria for:
  - Japanese technical prose + inline code + code blocks + callouts + tables
- Playwright 1.63.0 rendered validation harness
  - desktop Chromium project
  - mobile Chromium project using the Pixel 7 device profile
  - explicit Chromium browser binding for both projects
  - document-level horizontal overflow gate across all required fixtures
  - dense-table local overflow containment check
  - form label / helper / error / control inspection
  - mobile 44px minimum action-height check
  - docs code/table local overflow containment and callout inspection
- rendered Evidence capture
  - full-page screenshots
  - JSON render metrics
  - retained failure traces
  - Playwright HTML report
  - GitHub Actions artifact retention for 14 days
- explicit [`docs/v0.2-release-gate.md`](docs/v0.2-release-gate.md)
- [`docs/releases/v0.2.0.md`](docs/releases/v0.2.0.md) release notes
- `RELEASE_MANIFEST.json` and root `VERSION`
- weekly scheduled validation and manual `workflow_dispatch`
- Dependabot version-update proposals for npm / Playwright and GitHub Actions
- [`docs/maintenance.md`](docs/maintenance.md) low-touch maintenance loop
- root [`AGENTS.md`](AGENTS.md) repository contract for coding agents
- evidence-oriented pull request template

### Changed

- repositioned the repository from a template collection toward a Japanese UI contract + validation loop
- clarified that `DESIGN.md` remains the human-edited source and JSON is generated, not maintained independently
- replaced the stale README roadmap with implemented status and release-gate conditions
- made failure attribution explicit: missing rule / weak profile default / fixture gap / validator gap / implementation bug
- extended the core loop from static contract checks to rendered browser Evidence
- corrected the mobile project from an iPhone descriptor that implicitly selected WebKit to a Chromium-bound Pixel 7 profile, keeping the declared browser gate aligned with installed CI dependencies
- promoted `docs-prose-code` from a future P2 placeholder into the v0.2 required fixture set
- shifted maintenance from ad hoc human memory toward scheduled drift detection plus reviewable dependency PRs
- expanded CI path coverage so release metadata and documentation changes also execute the release gates

### Compatibility

- Existing `DESIGN.md` files remain the editable contract source.
- Machine-readable JSON is generated and does not become a second file that users must maintain.
- Adoption of the Python validator and rendered browser harness can be incremental.

### Known non-goals

- pixel-perfect screenshot baseline comparison
- Firefox / WebKit release gating
- automated visual-diff approval workflow
- package / CLI distribution beyond direct Python invocation
- hosted gallery / GitHub Pages

### Rollback

The previous public release is `v0.1.0`.

## [0.1.0] — 2026-04-19

Initial public preview.

Included:
- `DESIGN.md` templates for base / media / saas / docs / dashboard
- CSS recipes for Japanese text, mixed-script headings, forms, and overflow handling
- validation rules and review checklist
- Issue Forms for broken output reports and profile gap requests
- early fixture definitions and profile selector documents
