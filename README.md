# AdminCore

A modular React and TypeScript starter kit for administrative web applications. Start with a working dashboard, then connect your own backend, enable the modules you need, and make it your own.

**Version 2.0.0 · React · TypeScript · Vite · Chart.js**

## Features

- **Dashboard:** seven configurable widgets, real Chart.js charts, date filters, drag-and-drop ordering, visibility controls and saved layouts.
- **User management:** create, edit and delete users, reusable data tables, search, filters, sorting, pagination, column visibility, cross-page selection and CSV export.
- **Modular architecture:** central module registry, permission-aware navigation, protected routes and lazy-loaded pages. Includes overview, users, activity, optional access overview and settings.
- **Data and authentication:** standalone demo provider and an explicit same-origin REST adapter with credential login, session handling, CSRF integration and response validation.
- **Design:** responsive pitch-black and light themes, six accent palettes, customizable identity, English and Arabic with RTL, keyboard controls and reduced-motion support.
- **Public demo:** separate static build with sample-only data, tab-scoped storage and confirmed administrator reset.
- **Quality:** strict TypeScript, ESLint, Prettier, core tests, Playwright browser tests, build size budgets and GitHub Actions.

## Quick start

Requirements: Node.js 22.13+ (supported LTS recommended), npm, and a modern browser. From the repository root:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Choose **Administrator** or **Viewer** to try the sample workspace without credentials. The normal demo stores sample records locally and uses a tab-scoped login. Never enter real personal data or credentials in demo mode.

To run the isolated public demo locally:

```sh
npm run dev:public-demo
```

It uses fictional data, defaults to English and Pitch Black, and enables all built-in modules subject to demo permissions. It does not use your local REST configuration. The static deployment is prepared, but no public URL is claimed until deployment is verified.

## Configuration

Copy `.env.example` to `.env` and restart Vite after changes. All `VITE_*` values are public client configuration; never put secrets there.

```dotenv
VITE_APP_NAME=My Admin
VITE_DATA_MODE=demo
VITE_DEFAULT_LOCALE=en
VITE_DEFAULT_THEME=dark
VITE_DEFAULT_ACCENT=indigo
VITE_ENABLED_MODULES=dashboard,users,activity,access,settings
```

Use `VITE_APP_SHORT_NAME` and `VITE_APP_LOGO` to set initials and a relative image path within `public/`. The six accents are `indigo`, `blue`, `teal`, `emerald`, `amber` and `rose`. Set `VITE_ALLOW_ACCENT_CUSTOMIZATION=false` to lock the accent. For a compatible backend, set `VITE_DATA_MODE=rest` and `VITE_API_BASE_PATH=/api`; see the [REST contract](docs/architecture/AUTH_AND_DATA_PROVIDERS.md). REST failures never fall back silently to sample accounts.

| Module          | Route       | Default                    |
| --------------- | ----------- | -------------------------- |
| Overview        | `/`         | Enabled                    |
| Users           | `/users`    | Enabled                    |
| Activity log    | `/activity` | Enabled                    |
| Access overview | `/access`   | Opt-in; administrator only |
| Settings        | `/settings` | Enabled                    |

The access overview is a read-only frontend policy display, not a role editor or production security audit log.

## Architecture

```text
src/
  app/           Workspace composition, routes, providers and preferences
  components/    Layout, charts, reusable tables and forms
  core/          Domain models, providers, modules, branding and widget logic
  features/      Dashboard, users, activity, access, settings and authentication
  hooks/         Shared React hooks
  styles/        Design tokens, layout, motion and component styles
```

- [Architecture](docs/architecture/ARCHITECTURE.md)
- [Adding a module](docs/development/ADDING_A_MODULE.md)
- [Adding a data provider](docs/development/ADDING_A_DATA_PROVIDER.md)
- [Reusable tables and forms](docs/development/REUSABLE_TABLES_FORMS.md)
- [Dashboard widgets](docs/architecture/WIDGET_SYSTEM.md)
- [Branding](docs/architecture/BRANDING.md)

## Quality and deployment

```sh
npx playwright install chromium firefox webkit
npm run release:verify
```

The release gate runs formatting, type checks, lint, core tests, Chromium suites, both production builds, artifact budgets, tracked-filename checks, npm advisory checks and public-demo smoke tests in Firefox and WebKit. On Linux CI, install Playwright system dependencies with `--with-deps` as needed. Do not treat an unreachable audit endpoint as a passing check.

`npm run build` writes the regular build to `dist/`. `npm run build:public-demo` writes the isolated public artifact to `dist-demo/`. The manual GitHub Pages workflow publishes only the latter after its checks. See [deployment](docs/development/PUBLIC_DEMO.md) and the [release checklist](docs/development/RELEASE.md).

The v0.9.0 baseline passed 117 core and 49 browser tests on the maintainer's Windows machine; see [baseline evidence](docs/reports/RELEASE_BASELINE.md). The maintainer also reported all 166 functional tests and release gates passing on v2.0.0 before rebranding. Rerun the gates after branding changes and verify CI before publication. These are functional regression checks, not a complete penetration test, accessibility certification or performance benchmark.

## Screenshots

![AdminCore dark overview](docs/screenshots/overview-dark.png)

<details>
<summary>More screenshots</summary>

![Light overview](docs/screenshots/overview-light.png)

![Users](docs/screenshots/users.png)

![Activity log](docs/screenshots/activity.png)

![Widget editor](docs/screenshots/widget-editor.png)

![Settings](docs/screenshots/settings.png)

![Demo login](docs/screenshots/login.png)

![Arabic RTL mobile](docs/screenshots/overview-ar-mobile.png)

</details>

Generate real screenshots from the built public demo using `npm run capture:screenshots`. See [screenshot instructions](docs/screenshots/README.md). Review the generated files before adding them to the repository.

## Scope and licensing

This is a frontend starter kit, not a complete backend or production authentication system. REST servers must enforce authorization, session/cookie security, CSRF protection and business rules independently. Tables currently operate on records returned by the provider; server-side pagination, shared widget-layout synchronization and arbitrary role editing are not implemented.

See [security](SECURITY.md), [contributing](CONTRIBUTING.md), [changelog](CHANGELOG.md) and [roadmap](ROADMAP.md).

**Licensing is pending maintainer approval.** No new license is granted by this release preparation. Confirm ownership of the active source, legacy history and assets, and choose an explicit license before making the project available as a reusable public template.
