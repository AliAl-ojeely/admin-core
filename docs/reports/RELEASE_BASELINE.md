# Verified v0.9.0 baseline

Source: maintainer-supplied PowerShell output for `D:\dev\admin-dashboard` on December 9, 2026. The installed package was `general-admin-dashboard@0.9.0`. Reapplying the migration was refused because the required source version was 0.8.0; no changes were made by those attempts.

| Check                          |            Reported result |
| ------------------------------ | -------------------------: |
| Core                           |                    117/117 |
| Demo Chromium                  |                      31/31 |
| REST Chromium (mock API)       |                        5/5 |
| Module configuration Chromium  |                        2/2 |
| Branding Chromium              |                        2/2 |
| Public demo Chromium           |                        3/3 |
| Public demo Firefox            |                        3/3 |
| Public demo WebKit             |                        3/3 |
| Total                          |                    166/166 |
| Formatting, TypeScript, ESLint |                       Pass |
| Regular and public builds      |                       Pass |
| Tracked-filename policy        |                       Pass |
| Artifact budgets               |                       Pass |
| npm audit                      | 0 vulnerabilities reported |

## Artifact sizes

Exact byte counts from the artifact-budget output:

| Metric                  | dist raw | dist gzip | dist-demo raw | dist-demo gzip |
| ----------------------- | -------: | --------: | ------------: | -------------: |
| Entry JavaScript        |   290680 |     92261 |        290633 |          92243 |
| Entry CSS               |    31032 |      6579 |         31032 |           6579 |
| All JavaScript          |   479910 |    159061 |        479863 |         159043 |
| Largest lazy JavaScript |   166366 |         — |        166366 |              — |

The regular and public builds each contained 8 JavaScript files. These are emitted-file measurements, not network transfer times, memory benchmarks or Lighthouse scores.

The cross-browser suites cover public-demo smoke scenarios, not every feature on every engine. REST browser scenarios use intercepted responses, not a deployed backend. The advisory result is time-specific and the filename check is not a secret-content scan. This baseline applies to v0.9.0; version 2.0.0 still requires final local and CI checks.
