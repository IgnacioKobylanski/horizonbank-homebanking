# ADR-0002: Double-entry ledger with materialized balances

Status: Accepted

## Context

Overwriting a balance column loses history and makes errors impossible to trace. Recomputing a balance from the full history on every read does not scale.

## Decision

- Every money movement is a transaction with immutable entries: a debit and a credit of the same amount.
- Balance = sum of credits minus sum of debits.
- `account_balances` holds the current balance of each account, updated in the same database transaction that inserts the entries.
- Deposits are balanced against internal `SYSTEM` cash accounts (one per currency), so every movement has a counterparty. Those accounts are expected to go negative.
- Amounts are `NUMERIC(19,4)` with a positive-amount check in the database.

## Consequences

- Full audit trail and a reconciliation query: the stored balance must equal the sum of entries.
- The materialized balance is a deliberate denormalization. It gives reads a single row lookup and gives writers a row to lock.
- Non-negative customer balances are enforced in the service under lock, not by a database constraint (system accounts must be allowed to go negative).