# Legacy migration map

The original frontend was inspected via GitHub, not executed with the legacy server. The installation package replaces its active source tree on a separate branch after saving its files in `.git/general-admin-backups/`. Git history remains intact. No Laravel server or real records are changed.

| Legacy feature                                        | New foundation                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------ |
| UST branding / fixed majors, branches and staff roles | Removed from active UI; generic configuration and roles            |
| Login with bearer token and Sanctum CSRF              | Simulated demo sign-in only; no production auth migration          |
| Admin route guard                                     | Demo role and permission checks; real server checks not supplied   |
| Overview                                              | Counts derived from local sample users and recent changes          |
| Users                                                 | Generic sample CRUD, filters, sorting and pagination               |
| Posts                                                 | Deferred optional content module; old code in backup/history       |
| Reports                                               | Deferred optional reports module; old code in backup/history       |
| Search                                                | User search within the sample users module; global search deferred |

## Observed legacy endpoints (not verified against a server)

From `src/services/api.js`, `src/pages/{Users,Posts,Reports,Search,Dashboard}.jsx` in the original source:

- `POST /api/v1/login`, `POST /api/v1/logout`, `GET /sanctum/csrf-cookie`.
- `GET /api/v1/admin/users`, `POST /api/v1/admin/register/student`, `POST /api/v1/admin/register/staff`, `PUT /api/v1/admin/user/:id`, `DELETE /api/v1/admin/users/:id`.
- `GET /api/v1/posts?page=...&limit=...`, `DELETE /api/v1/posts/:id`.
- `GET /api/v1/admin/reports`, `PUT /api/v1/admin/reports/:id`.
- `GET /api/v1/admin/search/users?text=...`.

Original client used both localhost and 127.0.0.1, inconsistent token keys and direct Axios calls. Real contracts, status codes, CSRF and role enforcement require verification with the backend before a real adapter is written.
