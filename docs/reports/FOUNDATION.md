# Foundation verification

The original source was inspected through GitHub. The rebuild was authored in an isolated environment. Core TypeScript was compiled using the available TypeScript 5.8.3 compiler; all 16 Node core tests passed, including permission enforcement, validation, persistence, CRUD and translations.

The environment cannot resolve registry.npmjs.org. Therefore dependencies for the rebuilt React application could not be installed here. Full TypeScript checking against the actual React libraries, lint, Vite build, npm audit, browser visual checks and Playwright tests must be executed on the target workstation. The supplied browser tests are not claimed to have passed. The installer is Python-based and was exercised against a disposable Git fixture (7/7 checks passed: main protection, unknown source protection, read-only dry run, apply with preserved lockfile/Git history/custom asset, repeat protection, byte-identical restore, current-state backup); Windows-specific execution remains to be verified by the user.

Status: FOUNDATION_LOCAL_VALIDATION_REQUIRED.
