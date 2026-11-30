# ADR-0003: Pessimistic locking in a fixed order

Status: Accepted

## Context

Concurrent operations on the same account can lose updates. Two transfers in opposite directions (A to B and B to A) can deadlock if they lock rows in different orders.

## Decision

- Balance rows involved in an operation are locked with `SELECT ... FOR UPDATE`, all in one query ordered by account id.
- A `@Version` column on balances stays as a second safety net.
- Concurrency tests (parallel deposits, cross transfers) assert exact balances.

## Consequences

- Operations on the same account are serialized, which is the right behavior for money.
- A consistent lock order removes the deadlock between cross transfers.
- Removing the lock makes the concurrency test fail with optimistic-lock conflicts, so the test guards the design.
- Hot accounts (for example the system cash account) become a contention point at high throughput.