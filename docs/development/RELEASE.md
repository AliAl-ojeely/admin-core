# Release checklist — v2.0.0

This version finalizes the starter-kit documentation and adds release verification and screenshot capture. It does not rewrite the tested application, add dependencies, change API contracts, commit changes, create a tag or publish anything.

## Local gate

1. Stop any local servers on ports 4173–4177. Confirm the project is on `develop/v2` (or another non-protected development branch) and that the intended source is installed.
2. Synchronize the version in the npm lockfile using `npm install --package-lock-only --ignore-scripts`. Run `npm run format`.
3. Run `npm run release:verify`. It invokes `npm run quality` and `npm run test:e2e:cross-browser` sequentially, failing on any nonzero exit. Expect 117 core tests, 43 Chromium tests and 6 Firefox/WebKit public-demo tests if no tests were added or changed. These are target counts, not results for 2.0.0 yet.
4. Run `npm run capture:screenshots` and review actual PNGs in `test-results/release-screenshots/`. Capture uses a new browser context and the public static build, not a real backend. See [screenshot instructions](../screenshots/README.md).
5. Review functionality manually, including the dashboard editor, charts, users, activity, roles, Settings, Arabic RTL and narrow layouts. Do not publish if any release gate fails.

## Repository review (manual approval required)

- Confirm ownership and permission to publish the active source, legacy UST-specific Git history, images and other assets. Inspect the historical commits for secrets or confidential material; the automated tracked-filename policy is not enough. Rotate exposed credentials if discovered. Decide whether publication from the existing history is appropriate before pushing.
- Choose and approve a license, then add the exact license text and update the README and package metadata consistently. The patch deliberately does not choose a license. MIT is a possible permissive option for a reusable starter kit if all relevant rights are held by the maintainer.
- Review the actual screenshots, copy only the approved files into `docs/screenshots/`, and add the gallery links to the README. Do not commit `test-results/` or generated build directories.
- Inspect `git status --short`, `git diff`, and staged files. Review new/untracked files as well as changes to tracked files. Confirm `.env`, sensitive files and generated output are not staged; include `package-lock.json`. Run the repository filename check after staging too.
- After approval, commit the reviewed changes to the development branch, push it, and merge a reviewed PR into the default branch. Confirm the Quality workflow succeeds on the actual commit. Do not force-push or bypass a failed gate.
- In GitHub repository settings, select the intended visibility and enable Template repository only after licensing and ownership approval. Set a description such as “Modular React + TypeScript admin dashboard starter with Chart.js, REST integration and Arabic RTL.” Suggested topics: `react`, `typescript`, `vite`, `admin-dashboard`, `starter-kit`, `chartjs`, `rtl`, `dashboard`.

## Public demo and release

The existing Pages workflow is manual and restricted to the default branch. Set the Pages source to GitHub Actions, then run **Publish public demo** only after approving the release. Confirm the resulting URL and visit it in a fresh browser session. The build and deployment use `dist-demo`, not the regular REST-capable build. Add the real verified demo link to README/repository metadata after successful deployment.

Create the `v2.0.0` release/tag only for the reviewed commit that passed CI. Suggested title: **AdminCore v2.0.0**. Use the [changelog](../../CHANGELOG.md) and README for release notes. Do not attach actual credentials or private data. The npm package remains `private: true` to avoid accidental registry publication.

No GitHub settings, commits, tags or deployment are changed by the migration or verification commands. Local success does not establish CI or hosting success. If the release needs changes after testing, rerun the relevant gates before tagging or publishing.
