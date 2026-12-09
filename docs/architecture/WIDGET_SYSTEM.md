# Dashboard widget system (v0.6.0)

The Overview route still loads users and activity through the selected provider. `core/widgets/layout.ts` is a pure metadata catalog and layout engine. `Dashboard.tsx` maps the registered IDs to real widgets; `widgets/WidgetEditor.tsx` renders an optional editor. The default order is four metrics, two Chart.js charts, then recent activity. No new endpoint, dependency, permission or demo data is introduced.

## Customize

- Open Customize dashboard. Checkbox toggles immediately preview visibility; move earlier/later arrows work with keyboard or touch. Desktop users can drag a visible widget's move handle onto another visible widget. Hidden widgets remain in the editor's order list.
- Save layout persists only validated IDs, hidden IDs and a schema version in this browser. Cancel discards the entire draft. Reset layout restores defaults in the draft and requires Save to persist. Hiding all widgets is allowed and the editor remains reachable.
- Native drag-and-drop is intentionally desktop-oriented. Touch and keyboard users use the arrow buttons. Widget spans are predetermined by the catalog; arbitrary resizing is not part of this release. The grid stacks large widgets on narrow screens. The widget order follows reading direction.
- Preferences use a localStorage key scoped to provider mode, stable identity ID, configured app name and REST base path. They contain no credentials, records or permission changes. They do not synchronize across devices. Corrupt/unsupported stored preferences fall back to defaults; failed writes report an error and keep the draft. Browser storage is not an authorization boundary. Configuration changes can create a new preference scope.

## Extend

Add a unique ID, an existing bilingual message key and a span (`stat`, `wide`, `narrow`, or `full`) in `widgetCatalog`, and map the new ID to a real React view in `Dashboard.tsx`. Add translation keys in both dictionaries as needed. Update the tests for the new default catalog. The layout engine drops retired/unknown IDs, deduplicates and appends new IDs in catalog order. If a widget uses a new data resource, extend the provider contract and implement backend authorization before exposing it. Do not infer privileges from local layout preferences.
