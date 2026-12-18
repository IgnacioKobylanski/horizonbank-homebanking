# ADR-0006: Currency exchange with expiring quotes

Status: Accepted

## Context

A customer must know the exact price before confirming a currency exchange, and an exchange must never be applied twice.

## Decision

- Rates live in a table (simulated, editable). Quotes are persisted with the rate applied and an expiry (30 seconds by default).
- Accepting a quote locks the quote row (`SELECT ... FOR UPDATE`), so concurrent or repeated acceptances serialize. The second one sees the quote already accepted and returns the same result.
- An exchange is a single ledger transaction with four entries: each currency's customer account is balanced against the bank's cash account of that currency. Debits equal credits within each currency.
- The quote id acts as the idempotency key, so no separate header is needed.

## Consequences

- The customer cannot be surprised by a price change between seeing and confirming.
- A failed acceptance (for example insufficient funds) rolls back and leaves the quote open until it expires.
- Rates are fixed for now; a pricing source would plug in behind the same table.