# Design system — v0.2.0

The theme tokens in `src/styles/tokens.css` are the shared palette and layout variables. Dark mode uses pure black (#000000) for the viewport and navigation chrome, neutral #090909 surfaces and restrained accent colors. The global styles preserve common controls, table, form and dialog behavior. Chart-specific layout lives in `src/styles/charts.css`.

The sidebar uses a labelled icon-only toggle with logical-direction CSS, accessible names, and browser-local collapse preference. Mobile navigation is independent from the desktop collapsed preference. Redundant eyebrows, repeated demo markers and login illustration were removed. The workspace footer retains one explicit demo-data disclosure.

## Chart.js

- `ChartCanvas.tsx` registers only the required controllers, elements and tooltip plugin. It owns a chart instance and destroys it when its configuration changes or the route unmounts.
- `palette.ts` mirrors the light and dark chart color tokens. Keep both files synchronized when editing the palette.
- `DashboardCharts.tsx` implements a bar chart and a doughnut chart with localized labels, a calendar range filter, accessible tabular values and a role legend.
- `core/analytics.ts` computes data from the current provider records. The join-date chart is a distribution of **current** accounts, not historical acquisition analytics. Deleted accounts do not appear; invalid or future dates are excluded from the time range.
- Chart.js animation is disabled to avoid distracting redraws and to support reduced motion. No external chart service or CDN is used.

The same components may be reused for future optional dashboard modules. The data provider, authentication contract and local demo data format are unchanged.
