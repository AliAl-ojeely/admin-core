# Adding a data provider

The provider registry is `src/core/providers/index.ts`; shared contracts are in `src/core/model.ts` and `src/core/providers/contract.ts`. The demo implementation is in `src/core/demo.ts`, and the reference REST adapter is in `src/core/providers/rest.ts` with response decoders in `decode.ts`.

1. Read the [REST contract and security boundaries](../architecture/AUTH_AND_DATA_PROVIDERS.md).
2. If the server follows that contract, configure its same-origin API path and explicitly choose `rest`. For a different contract, create an adapter that maps its endpoints and validates response shapes; do not insert HTTP calls into page components.
3. Implement the authentication flow, session restoration and invalidation, and data operations through the shared contracts. Add an explicit selection branch in the composition root and retain the distinction between demo role selection and real credentials. Document any additional authentication modes instead of pretending they are already implemented.
4. Keep credentials/session secrets out of `VITE_*`, localStorage and logs. Enforce authorization on the server, not just in the interface. Do not silently fall back to mocks.
5. Add contract tests and integration tests with the actual backend before deploying. The existing REST tests use fixtures; they are not production authorization verification.

For large datasets, plan server-side filters, sorting and pagination with the next milestone rather than downloading an unbounded array.
