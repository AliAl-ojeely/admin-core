# Public demo deployment

`npm run build:public-demo` creates a separate `dist-demo` directory. The `public-demo` Vite mode overrides application deployment configuration, enables all built-in modules (still subject to their demo role checks), and defaults to Pitch Black and English. The normal `npm run build` remains unchanged. VITE settings are public; do not put secrets in the source, public assets or any VITE variable. Review `public/` before publishing.

The public artifact uses tab-scoped sessionStorage namespaced by deployment path for demo records, demo login and preferences. A page refresh retains the session. Independently opened tabs do not share mutations. A duplicated tab or window opened with an opener may initially copy sessionStorage; later modifications are independent. Browser restore behavior can also retain session data. It is not a secure private workspace: enter fictional data only. The reset control in Settings is administrator-only, requires confirmation, and removes only the current tab's sample database (users and activities). Theme, language, layout and login remain intact. The next data read seeds the original records. No production API is called by the public configuration.

## Local preview and verification

- `npm run dev:public-demo` runs the same public mode locally.
- `npm run test:e2e:public-demo` builds the public artifact with deliberately conflicting REST configuration and serves it at `/admin-core/` on port 4177 using a strict static host. Tests check the route, asset loading, no API requests, tab isolation and confirmed reset.
- `npm run test:e2e` includes the existing demo, REST, module and branding suites plus the public demo suite.

## GitHub Pages

1. Complete local verification, review licensing/ownership and assets, then commit and merge the reviewed branch into the repository's default branch.
2. In repository Settings > Pages > Build and deployment, set Source to GitHub Actions. Configure deployment protection for the default branch.
3. In Actions, run **Publish public demo** from the default branch. It is deliberately manual; no deployment is triggered by applying this patch or by an ordinary push. The workflow checks TypeScript, lint, formatting, core tests and the public demo browser suite before uploading `dist-demo` and deploying it. The deploy job has Pages and OIDC permissions; the build job has read-only repository permissions.
4. Open the deployment URL shown by GitHub. After renaming the repository to admin-core, the expected URL (not verified as live) is `https://alial-ojeely.github.io/admin-core/`.

Reference: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
