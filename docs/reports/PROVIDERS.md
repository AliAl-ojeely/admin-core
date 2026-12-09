# v0.3.0 verification scope

User-provided v0.2.1 evidence: format, typecheck, lint, production build, 23/23 core tests and 10/10 Chromium tests passed; npm audit reported zero vulnerabilities. The two corrected regressions (version assertion and advancing test clock) are preserved by the migration.

This delivery adds 20 provider tests, including an actual loopback HTTP transport fixture, and four browser tests using an intercepted REST API. It keeps the previous 23 core and 10 browser tests. The REST fixture is not a production server.

The packaging environment has Node and a global TypeScript compiler but cannot resolve the npm registry. Core tests and strict core compilation were executed here. Full React typecheck, lint, production build, browser suites and dependency audit must run on the target checkout. See the ZIP's VERIFICATION.txt for executed checks. No real backend has been configured or validated.

Acceptance: 43 core tests and 14 browser tests pass, all required quality commands succeed, no application errors on demo and mock REST paths. Integration with a real backend remains a separate acceptance criterion before production use.
