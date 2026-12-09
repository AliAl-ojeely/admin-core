# Reusable tables and forms

`DataTable<T>` accepts an already authorized collection and typed column definitions. It does not call an API, mutate records, or assume a particular domain. `Users` remains responsible for fetching data, mapping domain-specific columns, opening mutation dialogs, and enforcing UI permissions. Backend authorization remains mandatory.

## Adding a table

- Set `rows`, stable unique `rowId`, readable `rowLabel`, `columns`, `searchValues`, `searchLabel`, `initialSort`, `filename`, loading/error state and a retry handler.
- A column supplies `id`, `label`, `cell`, optional `sortValue` and `exportValue`, and optional `required` (cannot be hidden). IDs must be unique. Sort values should be strings or finite numbers; use numeric timestamps for date sorting.
- Filters supply `id`, `label`, `options` and a row value function. The reserved value `all` means no restriction. Search and all active filters are combined. The search is case-insensitive and checks the supplied fields.
- Page sizes are 8, 16 and 32. Page selection persists across pages and sorting. Changing search or filters clears selection; export excludes IDs that no longer appear in the current matching records. Column visibility and other table state are scoped to the mounted page.
- CSV exports selected matching records, or every matching record when none are selected; not just the current page. It includes visible columns with explicit export accessors, not action cells. The CSV has a UTF-8 BOM, quoted cells and CRLF. Formula-like strings are prefixed with an apostrophe; spreadsheet import behavior varies. Do not expose sensitive data in export accessors. Current viewers can export the records they are already authorized to read. A future provider can introduce more restrictive export policies where required.
- This is client-side processing over the returned collection. For large or server-paginated datasets, use a separate server query/pagination contract rather than claiming this implementation exports the entire server database. No bulk write operations are introduced.

## Forms

`TextField`, `FormField`, `SelectField<T>` and `useAsyncForm<T>` are reusable building blocks. `SelectField` is a controlled select-only combobox, with keyboard navigation, Escape, selection by label initial, click-away dismissal and reduced-motion styling. `above` opens the list above the trigger, useful in modal forms and table footers. It does not perform API calls. `useAsyncForm` guards concurrent submissions and exposes typed field updates, busy state and errors. The feature supplies validation, saving and success behavior. Existing modal focus behavior and server error mapping remain in place. Native text and email constraints are retained; the provider also validates input.

Use typed form values and explicit options. Validate data at the provider and server boundaries. Do not treat hidden actions or disabled controls as security boundaries.

## Design

The shared `tables.css` uses the existing theme/motion tokens, logical CSS properties and reduced-motion preferences. Pitch Black, Chart.js and existing page/sidebar/modal motion remain unchanged. Horizontal table scrolling is contained within the table on narrow screens.
