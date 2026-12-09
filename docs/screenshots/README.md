# Screenshots

Run `npm run capture:screenshots` from the repository root after installing Chromium with Playwright. The command builds the public demo and uses its strict static subpath host. It captures real browser PNGs using only fictional sample data in a fresh test context. The capture suite is separate from the 166-test functional release gate.

Find the images under `test-results/release-screenshots/` (inside the test's output folder):

- `login.png`
- `overview-dark.png`
- `users.png`
- `activity.png`
- `widget-editor.png`
- `settings.png`
- `overview-light.png`
- `overview-ar-mobile.png`

Review the images before publication. Copy approved images into this directory and link them from the main README, for example `![Dark overview](docs/screenshots/overview-dark.png)`. No placeholder or fabricated screenshots are supplied. Do not publish screenshots from a real REST deployment or containing personal data.
