# Module system

The core catalog in `src/core/modules/registry.ts` is the source of truth for module IDs, static route paths, translation keys, route permissions, defaults and optional provider-mode constraints. It is framework-independent and validated for duplicate IDs, duplicate paths, reserved routes and invalid permission or provider metadata. The app binding registry in `src/app/moduleViews.ts` maps those IDs to lazily imported pages and icon components. Its TypeScript record requires a view for every catalog entry.

`App.tsx` and `Layout.tsx` use the same access policy. Dashboard actions use it too. Disabled modules and modules unavailable in the selected provider mode are hidden and direct navigation returns a not-found state. Enabled modules denied by the role policy return an access-denied state. Unauthenticated requests go to login. The root workspace route prefers Overview, then the first accessible module in catalog order; if there are no accessible modules, it shows an explicit empty-workspace state instead of redirecting forever. Keep the root catalog entry when extending the starter.

## Configuration

`VITE_ENABLED_MODULES` is a build-time allowlist of public module IDs. Unset or `*` uses registered defaults. An explicit comma-separated value replaces those defaults; whitespace and duplicates are normalized. An explicitly empty value disables all modules. Unknown IDs make the module configuration invalid; the application shows a configuration error rather than silently enabling defaults. Restart Vite (or rebuild production assets) after changing `.env`.

| ID        | Route       | Default | Required frontend permission |
| --------- | ----------- | ------- | ---------------------------- |
| dashboard | `/`         | on      | dashboard:read               |
| users     | `/users`    | on      | users:read                   |
| activity  | `/activity` | on      | users:read                   |
| access    | `/access`   | off     | users:write                  |
| settings  | `/settings` | on      | settings:read                |

Examples:

```dotenv
# Enable the optional access overview as well
VITE_ENABLED_MODULES=dashboard,users,activity,access,settings
# Or create an activity-focused workspace
# VITE_ENABLED_MODULES=activity,settings
```

These are frontend navigation/route controls, not a security boundary. Disabling a module does not revoke its data permissions or disable backend endpoints. For example, Overview can still request users and activity even if their standalone pages are disabled. Server authorization, data visibility and any tenant policy remain the responsibility of the backend. The access overview displays only the built-in frontend policy, not the server's policy; it does not edit roles. Activity uses the existing `listActivity()` contract and is not a tamper-proof audit trail. Demo history is capped at 100 records by the existing demo provider. REST history is whatever the server returns.

No new npm dependencies are required. Page loading uses React.lazy and Suspense; separate module chunks are expected in production, subject to Vite's bundling decisions. The shared CSS, RTL behavior, motion system and Chart.js are unchanged.
