# Civic Legacy implementation status

Document owner: Civic Legacy platform engineering
Revision date: 2026-12-26
Status: Implemented in source; live deployment requires separate verification
Document version: 2026-12-26.1

## Financial safety

Government and payment mutations persist to PostgreSQL before success is reported. Required database readiness returns HTTP 503. A2U payout intents are persisted before external submission, receive an idempotency key and external operation identifier, and uncertain outcomes remain in needs_review for reconciliation. Automatic refunds remain Testnet-only.

## Roles

The existing `ADMIN_PI_USERNAMES`, `STAFF_PI_USERNAMES`, and UID binding variables remain supported. Additional variables are `DEVELOPER_PI_USERNAMES`, `DEVELOPER_PI_UIDS`, `COFOUNDER_PI_USERNAMES`, and `COFOUNDER_PI_UIDS`. Developer access is read-only. Co-Founder access is explicit and must not be inferred from Platform Admin membership.

## Agreement model

Agreement records preserve `ref` and `signedOn` and add version, text reference/hash, organization, signatory identity and role, acceptance/evidence fields, verification fields, and superseded history. Presentation and acceptance do not create a legal signature without professional legal review.

## Mainnet/Testnet isolation

`NETWORK` is required and must be `mainnet` or `testnet`. Mainnet contributions remain disabled by default; Mainnet transfers and returns remain disabled unless their separate switches are explicitly enabled.

## Remaining live verification

Real Pi identity, PostgreSQL availability, A2U submissions, Testnet refunds/transfers, and official Pi Browser endpoints require configured live services and separate authorization.
