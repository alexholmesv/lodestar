# Engineering standards

These rules apply to the entire Familiar, including its app, Chrome helper, build scripts, and tests. This is a portfolio project that demonstrates both the app and Kotodama's ability to host it. [Guía en español](docs/engineering.es.md)

## Keep code readable

- Write the smallest implementation that expresses the behavior clearly. Use descriptive names, explicit inputs and outputs, and small modules with a clear responsibility. Prefer straightforward control flow and established patterns.
- Keep rendering and browser event handling separate from search, screening, approval, and export rules. Keep storage and network access at clear boundaries. Prefer pure functions for decisions that can be tested without a browser.
- Reuse existing code when its responsibility fits. Remove dead code and consolidate actual duplication. Add abstractions and dependencies only when they simplify a concrete problem. Preserve existing behavior and saved data during refactors.
- Leave touched code easier to follow. Keep refactors focused and reviewable. Pair any intentional behavior change with an explanation and test evidence.

## Document decisions and behavior

- Start each module with its responsibility and its dependencies. Document each function and event handler by purpose. Include its inputs, return value, important callers, failure behaviour, and effects on saved data or external systems where applicable. Explain why code blocks exist when their intent would be unclear to a future maintainer.
- Comment non-obvious logic, invariants, compatibility requirements, and security boundaries next to the relevant code. Explain why the rule exists. Let clear names and structure explain routine statements.
- Keep setup, usage, testing, and release instructions current in English and Spanish. Record decisions that affect the architecture, including the Familiar hosting contract and limits.

## Review size and dependencies

- Keep authored JavaScript, HTML, CSS, and JSON in the app, helper, and tests at or below 600 lines per file. Split by responsibility before reaching the limit. Keep markup and control flow readable on individual lines.
- Update the [dependency inventory](docs/dependencies.md) when adding or changing a runtime, package, integration, or CI action. Review its support window and fallback against the next 12 months.

## Review before every commit

- Read the staged diff and trace the changed workflow. Explain module responsibilities, function intent, and any non-obvious side effects, compatibility requirements or security decisions. Simplify dense control flow and remove redundant logic in the changed area.
- Run `node scripts/check.mjs --staged`. It checks whitespace, rejects partially staged files and runs the same syntax and regression checks as CI. Review comments and design by reading the diff and relevant callers.
- Exercise the normal entry point for changed behaviour. Use a real browser for menu, focus, layout or script-loading changes. Run `python3 -B packaging/check.py` when changing the launcher, installer, storage or packaged files. Record results with the commit or PR.

## Test and review before release

- Test changed behavior and add regression tests for bug fixes. Cover the normal workflow and relevant edge cases. Use fictional fixtures and mock external services in automated checks.
- For each PR, summarize the change, why it is needed, how to verify it, and any effect on saved data, accessibility, or deployment. Before merge, require the configured checks to pass and review the diff for clarity, correctness, and documentation.
- Develop on focused branches targeting `staging`. Test the release candidate from `staging` in CI and locally. Promote through a reviewed `staging → main` release. Verify the production Familiar and record its revision and rollback steps.
- Keep private workspace data and credentials out of the repo and release artifacts. Keep the Familiar independent of tenant databases and Vessel modules. Preserve the host's isolation boundaries. Treat a Kotodama change as separate work with its own review and tests.
