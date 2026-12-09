# Motion system (v0.2.1)

Motion is an enhancement, not a dependency of interaction. CSS uses named timing and easing tokens: 140 ms feedback, 200 ms component transitions, 220 ms entrance and 240 ms layout. Chart.js uses its own 420 ms animation. No new npm package is required.

- `motion.css`: interactive buttons, tab and navigation feedback, table rows, fields, dashboard cards, dialog entrance/backdrop, route entrance, chart disclosure and mobile drawer entrance.
- `Layout.tsx`: route wrapper keyed by pathname; switching locale, changing filters or query parameters does not remount the route.
- `useReducedMotion.ts`: subscribes to the actual media query and feeds Chart.js; CSS independently respects the same preference. The reduced-motion spinner is static.
- Keep native selects and dialogs accessible. Native select popups are rendered by the OS/browser and are not custom-animated. Dialog and drawer close immediately to preserve existing focus/visibility semantics; no delayed dismissal or artificial navigation timers.
- Do not animate colors on the full document, use `transition: all`, animate every table cell independently, introduce continuous decorative movement or make content depend on animation completion.
- Keep the pitch-black palette and logical direction. Mobile drawers enter from inline-start (left in LTR, right in RTL).

Chart configuration is memoized; ChartCanvas destroys each instance when its configuration or motion preference changes. A change of chart data, date range or theme can replay the short entrance. Real backend and module development are outside this patch.
