# ADR-0005: Idempotent transfers

Status: Accepted

## Context

Clients retry requests after timeouts. A retried transfer must not move money twice.

## Decision

- `POST /transfers` requires an `Idempotency-Key` header, scoped per user.
- The key is claimed with `INSERT ... ON CONFLICT DO NOTHING` inside the same transaction as the transfer. Concurrent requests with the same key wait for each other, and the second one sees the first one's result.
- The stored record keeps a hash of the request and a reference to the created transfer.
- Same key with the same request returns `200` with the original transfer and an `Idempotent-Replayed: true` header. Same key with a different request returns `422`.
- If the transfer fails, the transaction rolls back and the key is released, so the client can retry.

## Consequences

- The response of a replay is rebuilt from the `transfers` table, which stays the source of truth.
- Keys are never purged yet; a retention job would be needed in production.