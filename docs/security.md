# Security notes

What is in place, how it is checked, and what is knowingly missing. This is a developer's review, not an independent penetration test.

## In place

| Area | Measure | Checked by |
|---|---|---|
| Passwords | Argon2id (19 MiB, 2 passes), 12-character minimum, never logged or returned | Unit + integration tests |
| Sessions | Random 256-bit tokens, stored only as SHA-256 hashes; HttpOnly, SameSite cookies, Secure in production; 30 days for customers, 12 hours for staff; expired sessions purged | Integration tests |
| Sign-in | Same error for wrong password and unknown email; equal timing; rate limits per address and per account | Integration tests |
| Password reset | Signed link, valid one hour, dies when the password changes, signs out every device; same answer for known and unknown emails | Integration tests |
| Staff password reset | From the sign-in screen. Signed link for a separate purpose, valid 30 minutes, single use, signs out every device and signs nobody in; same answer for known, unknown and switched-off accounts; rate limits per address and per account. It changes the password only: the second factor is untouched, so a stolen mailbox alone does not open the panel. Every request and every change is in the audit log, and the owners are emailed when a password is changed this way | `tests/integration/staffPasswordReset.test.ts` |
| Authorization | Every customer resolver and every admin service checks the session and role on the server | Integration tests per role |
| Admin separation | Separate cookie (SameSite=Strict), separate schema and endpoint; a customer session is not an admin session | Integration + browser tests |
| Cross-site requests | API accepts only same-origin POSTs with a JSON content type; server actions are origin-checked by Next.js | Integration + browser tests |
| Injection | All queries go through Prisma or tagged raw SQL with bound parameters; no string-built SQL | Integration test with hostile input |
| XSS | React escapes output; emails escape customer text; CSV exports neutralise spreadsheet formulas | Unit + integration tests |
| Payments | Card data never reaches this server; webhook signature verified on the raw body; amount must match the order; each event applied once | Integration tests with real signature maths |
| Stock | Reserved by a conditional update, so two buyers cannot take the last bottle | Concurrent integration test |
| Rate limiting | PostgreSQL-backed counters on sign-in, registration, reset, checkout, order lookup, lot lookup, contact, newsletter | Integration tests |
| API hardening | Query depth limit, 64 KB body limit, introspection off in production, internal errors never returned | Integration tests |
| Headers | CSP (no third-party origins), HSTS, nosniff, frame denial, referrer and permissions policies; no-referrer on pages with tokens in the address; admin never cached | Unit + browser tests |
| Audit | Staff changes, exports, sign-ins, erasures and payment mismatches are recorded | Integration tests |
| GDPR | Customer can download their data and delete their account; administrators can erase on request; newsletter is double opt-in; only strictly necessary cookies | Integration tests |
| Dependencies | `npm audit --omit=dev` reports 0 known vulnerabilities (12 Nov 2026) | Manual |

| Admin pages | Every admin page checks the session, the second factor and its own area before it reads anything. The layout's sign-in screen is not a protection: Next.js renders a page alongside its layout, so a page that relied on the layout put its data in the HTML anyway | `tests/unit/adminPages.test.ts` fails if a page leaves the check out |
| What customers see of a lot | A lot of a hidden or deleted product is answered as if it did not exist, everywhere (`publicBatch` in `src/server/provenance.ts`) | `tests/integration/provenance.test.ts` |
| Laboratory documents | Customers never get the uploaded original. A manager uploads a separate customer copy with every producer, grove, mill and sample-submitter name blacked out; it is rebuilt from its pages alone (no author, title or earlier revisions), and verifying it needs a ticked confirmation that every page was checked. A title naming a producer, supplier, grove or mill is refused | `tests/integration/provenance.test.ts` |
| Product photos | Re-encoded on upload, so GPS position, camera owner and other metadata never reach a visitor. `npm run photos:clean` cleans photos uploaded before this, under new addresses | `tests/integration/provenance.test.ts`, `backoffice.test.ts` |
| Guest order lookup | Limited per IP address, per email and per order number; the answer leaves out the street, postcode and town | `tests/integration/storefront.test.ts` |
| Refunds and stock | A unit can go back into stock once only, whatever number of refunds follows. Stock added through the admin API goes to waiting backorders first, as in the panel | `adminServices.test.ts`, `fulfilmentEngine.test.ts` |
| Assistants | A chat that belongs to an account is never reopened by the browser alone; signing out forgets it in the browser. Each reply sets money aside before it starts, under a lock, so replies at the same moment cannot all pass the budget; a shop-wide hourly limit applies as well as the per-visitor one. A help request records whether the email given is the order's, and warns staff when it is not | `tests/integration/assistant.test.ts` |

An assessment by a team of security reviewers was made in December 2026. Its report and proofs are private and kept out of the repository; the P0 findings it raised are fixed as listed above, except the payment page, which waits for a run in Stripe's test mode.

A review of the whole application was done on 2026-11-19; its checklist and results are in `production-readiness.md`. It was not an independent test.

## Known gaps

1. **Two-factor sign-in is compulsory for staff in production** (see `markets.md`). A staging copy can switch it off with `ADMIN_TWO_FACTOR=off`; the live shop cannot. It uses authenticator-app codes only: there are no hardware keys or passkeys, and no recovery codes. A lost phone is reset by an administrator, or from the server with `npm run admin:set-password`.
2. **CSP allows inline scripts.** Statically rendered pages cannot carry a per-request nonce. The policy still blocks all third-party script origins, framing and plugins.
3. **Rate limits are per IP address** as reported by the proxy header. Behind a host that does not set `x-forwarded-for` correctly they would be shared or bypassable; verify at deployment.
4. **No account lockout notification or new-device email.**
5. **Email verification is not required** to create an account.
6. **Admin sessions are not invalidated when a role changes** (only on deactivation); they expire within 12 hours.
7. **Secrets live in environment variables**; there is no rotation procedure yet (Phase 9).
8. **Backups, monitoring and alerting** do not exist yet (Phase 9).
9. **No independent penetration test, load test or legal review** has been done.
10. **The admin panel needs its own address on the live shop.** Without `ADMIN_HOST` the panel shares the shop's address; Admin → System status shows this as failing on a production server.
11. **Order link tokens appear in the address bar.** They are scoped to one order and protected by a no-referrer policy, but can remain in browser history.

## Reporting

There is no `security.txt` yet. Add one with a contact address before launch.
