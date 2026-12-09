# Release quality gate (v0.9.0)

## Local verification

Use Node 22 and the checked-in npm lockfile. Stop local servers on 4173–4177. After a version-only migration, synchronize the lockfile with `npm install --package-lock-only --ignore-scripts`. Run `npm run format`, then `npm run quality` to run the standard checks, build both artifacts, enforce size budgets, and check the repository filename policy and npm advisories. A failed or unreachable audit is not a passing security check. The moderate audit threshold blocks moderate and more severe advisories; investigate all findings before release.

For the cross-engine gate, install the additional Playwright browsers with `npx playwright install firefox webkit` and run `npm run test:e2e:cross-browser`. This builds the isolated public demo and runs the existing three deployment scenarios on both Firefox and WebKit. The Chromium suite remains part of the standard gate. The additional browsers are not application dependencies. CI and manual Pages publication run both gates; no publication occurs on patch installation.

## Build budgets

Sizes are measured in KiB (1024 bytes), with each file independently gzipped by Node. The entry budget includes script/modulepreload references in generated index.html. Total JavaScript counts emitted `.js` files, not network transfer or runtime heap. The budgets are deliberate regression ceilings, based on the v0.8.0 build log, not speed measurements or a Lighthouse score.

| Metric                            |   Limit |
| --------------------------------- | ------: |
| Entry JavaScript                  | 320 KiB |
| Entry JavaScript, gzip            | 110 KiB |
| Entry stylesheet                  |  40 KiB |
| Entry stylesheet, gzip            |  12 KiB |
| Largest non-entry JavaScript file | 220 KiB |
| All emitted JavaScript            | 600 KiB |
| All emitted JavaScript, gzip      | 220 KiB |

`npm run check:artifacts` checks `dist` and `dist-demo` after they are built. It also rejects missing, external or root-absolute script/link references and selected unexpected artifacts, including source maps and environment files. This is an artifact structure and filename check, not a complete static analyzer or secret-content scanner.

## Security scope

- Production authentication, authorization, cookie flags, CSRF enforcement, rate limiting, HTTPS and database security remain backend and hosting responsibilities.
- Do not store secrets in `VITE_*` variables, even when ignored by Git. They are public client configuration.
- `npm run check:repository` rejects tracked `.env`/`.env.*` files other than `.env.example`, and common generated directories. It does not inspect historical commits or arbitrary secret contents. Review staged changes and history before publication. Never commit real credentials; rotate any exposed secret.
- Invalid saved demo records are rejected without automatic replacement. In the public demo the administrator can use Settings to reset sample data intentionally. Normal demo users should back up damaged local sample data before clearing only the demo database key. No change to REST records or sessions is made by this recovery.
- Optional appearance/sidebar preferences fail softly if blocked; record writes and authentication do not. Branding and dashboard layout retain their existing failure indicators.
- Keyboard skip link and mobile Escape focus restoration are targeted accessibility improvements, not a complete WCAG audit.

## Before v2.0.0

Confirm all local and CI checks, inspect the public artifact, review licensing/ownership and README, verify repository metadata and Pages settings, and approve publication explicitly. No browser benchmark, full accessibility audit, independent penetration test, or production backend verification is claimed by this patch.
