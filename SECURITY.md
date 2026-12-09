# Security

## Scope

AdminCore is a frontend starter. Demo identities and permissions are simulated and are not security boundaries for real data. Use the REST provider only with a compatible server that independently validates every session and authorizes every operation. Configure HTTPS, secure cookies, CSRF, rate limits and safe response handling on the server.

Never commit credentials, real records, session cookies, API keys or secrets. All `VITE_*` values can be exposed to the browser. Check the staged tree, public assets and Git history before publication. The filename policy and npm advisory checks do not constitute a full secret scan or penetration test.

## Reporting

Do not publish vulnerability details, credentials or personal information in a public issue. Use the repository's private vulnerability reporting feature if enabled. Otherwise, ask the maintainer for a private contact channel without disclosing sensitive details. Include affected versions, reproducible steps using fictional data and the expected versus observed behavior in the private report.

No guaranteed response time or formal security certification is claimed.
