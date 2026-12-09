# Contributing

Work on a dedicated branch. Use Node.js 22.13+ and `npm ci` with the committed lockfile. Follow the module, provider and table/form documentation linked in the README. Keep Arabic and English messages in sync, preserve RTL and reduced-motion support, and do not weaken permission checks or demo isolation.

```sh
npm run format
npm run release:verify
```

Install the Playwright browsers first if needed (`npx playwright install chromium firefox webkit`). Add tests for behavioral changes. Review diffs, keep generated builds and test results out of Git, and use fictional sample data only. If changing dependencies, review the lockfile and advisories. License and contribution terms must be approved by the maintainer before accepting public contributions.
