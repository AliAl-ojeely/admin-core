# Authentication and data providers (v0.3.0)

## Composition

`src/core/providers/index.ts` chooses a typed bundle at startup. The shared domain contract remains `src/core/model.ts`. The discriminated provider contract separates simulated role selection from credential authentication. Features use the shared `DataProvider`; they never import the REST or demo implementation. `src/app/App.tsx` owns construction and configuration errors; `src/app/context.tsx` owns current session state and preferences.

- `demo` (default): existing tab-scoped simulated session and namespaced sample records. No real authentication. Existing sample records and preferences are preserved by migration.
- `rest`: native Fetch adapter for the contract below. Real credentials are submitted to a compatible server. The frontend never stores real passwords, bearer tokens or session identifiers in browser storage. The browser transports the server's cookies; the server must issue and revoke them correctly. Session identity is read from the server on startup and reload.
- Unknown or empty explicit modes, unsafe base paths and insecure non-loopback origins are configuration errors. No implicit demo fallback.

## Configuration

```dotenv
VITE_DATA_MODE=rest
VITE_API_BASE_PATH=/api
```

These values are public, build-time Vite configuration. Restart the dev server after changing them and rebuild production output. The REST base must be a same-origin root-relative path such as `/api` or `/api/v1`; production requires HTTPS. HTTP is accepted only for localhost, 127.0.0.1 and IPv6 loopback. To integrate a separately hosted backend, configure a development and production reverse proxy under that path or implement a different adapter with an explicitly reviewed authentication policy. Cross-origin URLs are deliberately rejected in this adapter.

This release does not include a production backend, database, identity issuer, or a proxy to an arbitrary existing API. The following is a new, documented example integration contract, not a claim that the old university API implements it. The default demo does not contact these endpoints.

## REST contract

All paths are relative to the configured API base. Successful nonempty responses are JSON. The API must never redirect authentication errors to an HTML page. Use `Cache-Control: no-store` for sensitive responses.

| Method and path     | Request                                 | Successful response                                |
| ------------------- | --------------------------------------- | -------------------------------------------------- |
| GET `/auth/session` | cookie session                          | identity or JSON `null` (401 also means anonymous) |
| GET `/auth/csrf`    | before login and every mutation         | `{ "token": "opaque-csrf-value" }`                 |
| POST `/auth/login`  | `{ "email": "...", "password": "..." }` | identity and session cookie                        |
| POST `/auth/logout` | `{}`                                    | 204, revoke session and expire cookie              |
| GET `/users`        | cookie session                          | array of users                                     |
| GET `/activity`     | cookie session                          | array of activity entries                          |
| POST `/users`       | user input                              | 201, created user                                  |
| PUT `/users/:id`    | user input                              | updated user, same ID                              |
| DELETE `/users/:id` | `{}`                                    | 204                                                |

Every mutation includes `Content-Type: application/json` and `X-CSRF-Token` from the preceding CSRF response. All calls request JSON, use `credentials: same-origin`, reject redirects and disable caching. The client aborts requests at 12 seconds, including response parsing. There is no automatic retry of a write: a timeout or network error may have occurred after the server committed it. Reconcile current state before repeating a mutation.

Identity: `{ id: string, name: string, email: string, role: 'admin' | 'viewer' }`. A user adds `status: 'active' | 'inactive'` and `createdAt: ISO-8601 timestamp with offset`. User input contains only name, email, role and status. Activity: `{ id, action: 'created' | 'updated' | 'deleted', subject, at: ISO-8601 timestamp with offset }`. IDs are opaque 1–128 character URL-safe alphanumeric, underscore or hyphen strings. Arrays contain unique IDs. Extra response fields are discarded. Runtime decoders reject unknown roles/statuses/actions, malformed records, dates and response shapes. The API returns the full arrays in this version; server-side pagination and scalable analytics are deferred to later milestones. Creating a user does not automatically provision credentials; the backend owns account provisioning and password/reset policies.

## Error handling

401 from session lookup means anonymous; 401 from login means invalid credentials; authenticated data 401 invalidates the local session view and routes to login. Parallel failures are coalesced by session generation, and stale responses cannot invalidate a newer session. 403 means access denied without converting the error into a logout. A 409 with `{ "code": "duplicateEmail" }` is localized; other 409, 419, 422, 429 and 5xx, malformed JSON, network failures and timeouts receive controlled error labels. Server error strings and response bodies are not shown directly. A failed startup request presents a retry action instead of opening demo mode. Logout must succeed or indicate an already expired session; a network error is shown rather than claiming server logout. Session expiry is detected on API calls, not by a continuous heartbeat.

## Server responsibilities (mandatory before production)

Implement credential verification, password hashing, rate limiting, session fixation prevention/rotation, secure `HttpOnly` cookies with appropriate `SameSite`, `Secure` in production, explicit expiry/revocation, CSRF token validation and origin checks for state changes, and server-side authorization for every operation. Restrict access to user and activity data according to business rules. UI permission checks are presentation only and can be bypassed. The two built-in roles remain a reference model; custom roles require backend policy and domain mapping. Use proper output encoding, CSP, dependency review, logging and integration/security testing appropriate to your deployment. No client-side code can establish that a server actually enforces these policies.

Do not send real secrets to the demo. Do not expose mock endpoints as a production authentication service. The browser REST regression suite intercepts requests using a simulated backend; it verifies frontend behavior and the request contract, not real cookie issuance or server security.
