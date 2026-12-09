# v0.9.0 verification scope

Baseline: user confirmed 104 core tests, 39 Chromium browser tests across all five suites, successful normal/public builds and zero npm audit vulnerabilities for v0.8.0 (after exact Overview locator fix).

This patch preserves the existing CSS, motion system, Chart.js, REST contracts, modules, tables, widgets, branding and public-demo storage namespace. Changes are limited to validated sample database reads, optional preference fault handling, targeted keyboard access, single-pass dashboard aggregation, build budgets, tracked-filename policy and release CI. New Firefox/WebKit coverage repeats the public-demo deployment scenarios.

See `docs/development/RELEASE_QUALITY.md` for the exact gate and limitations. Local browser/build/lint and audit results must be obtained on the target checkout; passing pure logic tests alone is not release approval.
