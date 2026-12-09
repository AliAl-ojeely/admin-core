# v0.4.0 verification scope

- Input baseline: the user's verified v0.3.0, with 43 core and 14 browser tests passing.
- No provider, Chart.js, theme-token or existing motion changes. No new npm packages.
- Added 13 pure tests for sorting, filtering, pagination, selection, CSV and translation completeness, and six Playwright tests for the shared UI, actual CSV downloads, keyboard interaction, read-only behavior and RTL/mobile reduced motion.
- Packaging environment compiles and runs the pure core suite. The package registry is unavailable (DNS lookup failure), so the complete React dependency graph cannot be installed here. Execute all existing and new application/browser checks locally. Do not treat the planned 20 browser tests as already passed.
- Export operates on authorized records returned by the current provider, not an arbitrary backend database. No bulk mutations or server-side pagination are claimed.
