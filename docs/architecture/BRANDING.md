# Branding & customization (v0.7.0)

Brand identity is deployment configuration, not a user-controlled authorization setting. Copy `.env.example` to `.env` if needed, or add these variables to the existing `.env`:

```dotenv
VITE_APP_NAME=Atlas Operations
VITE_APP_SHORT_NAME=AO
VITE_APP_LOGO=branding/logo.svg
VITE_DEFAULT_THEME=dark
VITE_DEFAULT_ACCENT=teal
VITE_ALLOW_ACCENT_CUSTOMIZATION=true
```

Put your own logo in `public/branding/logo.svg` (not `src/`). Leave `VITE_APP_LOGO` empty to retain the default mark or initials. The path is relative to `public/`, using only letters, numbers, hyphens, underscores and path separators; supported image extensions are SVG, PNG, WEBP, JPG/JPEG and ICO. URLs, absolute paths and traversal are rejected. If an image fails to load, the visible brand mark uses initials (the standard mark for the default name). A configured logo is also used for the browser favicon. Only use trusted brand assets you own. Vite's base path is included in logo URLs. The browser title is the configured application name.

Supported accents: `indigo`, `blue`, `teal`, `emerald`, `amber`, `rose`. The default palette preserves the previous indigo look. Six tokens are applied consistently to controls, navigation, focus, brand mark, Chart.js and legends; neutral surfaces and semantic status colors remain unchanged. Dark chrome/background is still `#000000`. Palette definitions in `src/core/branding/palette.ts` include separate light and dark colors with contrast tests. Add developer-defined presets there and supply both translations. Arbitrary color input is intentionally not offered.

Settings changes take effect immediately and are stored per deployment name, provider mode and REST path in this browser. They are shared between accounts on the same deployment, like theme and language, not server-persisted. Reset removes the override; `VITE_ALLOW_ACCENT_CUSTOMIZATION=false` ignores it and hides the controls. If storage fails, the current session still previews the selection and displays an error. Existing theme and locale preferences override their configured defaults; the accent has its own key. Restart Vite or rebuild the deployment after editing `.env`. A changed app name intentionally changes the existing widget-preference namespace as well; user records and API contracts are not migrated or altered.

All `VITE_*` variables are public. Branding is not a security boundary. For REST, keep backend authorization and session controls in force. No new npm dependencies. No upload or server synchronization of logos/preferences is implemented.
