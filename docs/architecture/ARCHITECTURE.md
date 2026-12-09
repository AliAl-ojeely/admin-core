# Architecture

## Boundaries

- `src/core/`: framework-independent domain contracts, permissions, configuration, translations and demo data.
- `src/core/providers/`: provider selection, REST request/response normalization and provider-specific auth contracts.
- `src/app/`: application composition, workspace session lifecycle, routes and the asynchronous resource hook.
- `src/components/`: layout, dialogs, feedback, avatars and Chart.js adapter.
- `src/features/`: independently organized auth, dashboard, users and settings screens.
- `src/styles/`: design tokens, responsive styling, charts and shared motion; logical properties support RTL.

Dependency direction: features and components depend on app/core contracts; core never imports React or feature components. `src/app/App.tsx` constructs a provider and maps the module registry to pages and guards. `src/app/context.tsx` binds the selected provider to the UI and handles session state.

## Data and auth

The default demo adapter operates on sample records in localStorage under a namespaced key. The tab-scoped simulated session uses sessionStorage. Direct mutations are denied for viewer sessions in demo mode. REST mode is explicit, uses server-managed cookies through a same-origin API path, validates runtime response shapes and never silently switches to demo data. See [authentication and data providers](AUTH_AND_DATA_PROVIDERS.md) for the contract and deployment requirements. Real authorization must be enforced server-side; the included UI role checks are not a security boundary.

## Design and dependencies

The starter uses React, Vite, TypeScript, React Router, React Icons, Chart.js and a dependency-light CSS token/motion system. ESLint, Prettier, core tests and Playwright support quality. This release introduces no npm dependencies. It retains the pitch-black design, reduced-motion support and responsive RTL/LTR behavior of v0.2.1. Later modules may adopt additional tooling based on concrete requirements.

## Routing

HashRouter and relative Vite base support static demos. For a production server with route rewrites, consider BrowserRouter. The public login screen depends on the provider mode, and the workspace is guarded by a server-validated session in REST mode. Unknown paths render a not-found screen. Only explicitly registered/enabled modules are available. Keep the overview enabled or change the landing route when extending.

## Module system (v0.5.0)

The framework-independent catalog and lazy app view registry now drive navigation and static routes. Enabled modules, permission checks and landing fallback share one policy. See [module system](MODULE_SYSTEM.md). Disabling Overview via configuration now redirects to the first accessible module; the root catalog entry remains registered.
