# Adding a module

1. Create an actual feature page under `src/features/<feature>/`. Reuse the shared table, form, loading, error and permission primitives. Keep feature data access behind the existing provider interfaces; extend them deliberately if the feature needs new data.
2. Add the module metadata to `src/core/modules/registry.ts`. Use a unique lowercase ID and static lowercase path. `/login` is reserved and paths cannot contain dynamic parameters or wildcards. Add an appropriate permission and optional provider modes (`demo` or `rest`). Use `defaultEnabled: false` for opt-in modules. Do not remove the root dashboard descriptor; disable it with configuration instead.
3. Add the module's translation key in both dictionaries in `src/core/i18n.ts`.
4. Register its page loader and icon once in `src/app/moduleViews.ts`. The record type will require an entry for each ID. No edits to App, Layout or Login are needed to register ordinary static routes.
5. If adding permissions, extend `permissionList` and the role mapping in `src/core/model.ts`, and update the access overview labels. Real backend authorization must independently enforce every permission. If the module needs backend integration, update provider contracts, decoding and fixtures before claiming support.
6. Enable opt-in modules in `.env` by listing their IDs with all other desired modules. For default modules, leave `VITE_ENABLED_MODULES` unset or use `*`. Restart the dev server.
7. Test route access, disabled direct navigation, error/empty/loading states, data permissions, Arabic and English, mobile, keyboard and reduced motion. Run `npm run test:e2e` for the default demo, REST fixture and explicit module-selection suites.

Example metadata (illustrative; do not register a page that does not exist):

```ts
{
  id: 'products',
  path: '/products',
  label: 'products',
  permission: 'users:read', // Replace with a dedicated, enforced product permission.
  defaultEnabled: false,
  modes: ['rest'],
}
```

For a real new feature use its own appropriate permission and provider contract; do not repurpose a users permission simply to bypass policy. Disabled UI routes do not protect backend data. See [module system](../architecture/MODULE_SYSTEM.md).
