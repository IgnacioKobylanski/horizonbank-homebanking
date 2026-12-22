# Homebanking

Home banking app built as a **modular monolith**: Spring Boot 4 + PostgreSQL + Flyway on the backend, Angular frontend planned.

The backend covers registration and login (JWT with refresh-token rotation), accounts, simulated deposits and idempotent transfers on top of a **double-entry ledger**, account statements, transfer history and an audit log. Integration tests fire hundreds of concurrent operations and assert exact balances.

## Stack

- Java 21, Spring Boot 4, Spring Security (stateless, JWT HS256)
- PostgreSQL 16 (Docker Compose), Flyway migrations
- Testcontainers for integration tests

## Architecture

One deployable, split into business modules. Modules talk through small public interfaces (`AccountsApi`, `LedgerApi`) and never share JPA entities.

```mermaid
flowchart LR
    client["Angular client (planned)"] -->|REST + JWT| app
    subgraph app["Spring Boot application"]
        identity["identity<br/>users, auth, tokens"]
        transfers["transfers<br/>transfers, idempotency"]
        ledger["ledger<br/>entries, deposits, statement"]
        accounts["accounts<br/>accounts, balances"]
        shared["shared<br/>errors, audit, security helpers"]
        transfers --> ledger
        transfers --> accounts
        ledger --> accounts
    end
    app --> db[("PostgreSQL")]
```

`identity` has no dependency on the other modules: the access token carries a `customer_id` claim, which is how `accounts`, `ledger` and `transfers` know who is calling. Every module follows `domain / application / infrastructure / web`.

### Anatomy of a transfer

```mermaid
sequenceDiagram
    participant C as Client
    participant T as TransferService
    participant A as AccountsApi
    participant L as LedgerApi
    participant DB as PostgreSQL
    C->>T: POST /transfers + Idempotency-Key
    T->>DB: claim key (INSERT ... ON CONFLICT DO NOTHING)
    alt key already used
        T-->>C: 200 same transfer (or 422 if payload differs)
    else new key
        T->>A: check ownership, resolve destination
        T->>L: record debit and credit entries
        L->>A: apply movements
        A->>DB: SELECT balances FOR UPDATE (ordered by id)
        A->>DB: update balances, reject if funds are insufficient
        T->>DB: save transfer, write audit entry
        T-->>C: 201 created
    end
```

Everything inside the `else` branch runs in a single database transaction: if any step fails, nothing is persisted, including the idempotency key.

## Running locally

Requirements: JDK 21 and Docker.

```bash
cp .env.example .env              # then set a password
docker compose up -d
export JWT_SECRET="$(openssl rand -base64 48)"
export POSTGRES_PASSWORD=<same value as in .env>
cd backend
./mvnw spring-boot:run
```

Tests also need Docker (they start a throwaway Postgres):

```bash
./mvnw test
```

## API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Create customer and user |
| POST | `/api/v1/auth/login` | Access token (15 min) and refresh token |
| POST | `/api/v1/auth/refresh` | Rotate refresh token |
| POST | `/api/v1/accounts` | Create an account |
| GET | `/api/v1/accounts` | List own accounts |
| GET | `/api/v1/accounts/{id}` | Account detail (404 if not owned) |
| POST | `/api/v1/accounts/{id}/deposits` | Simulated deposit |
| GET | `/api/v1/accounts/{id}/movements` | Statement with running balance (cursor pagination: `limit`, `cursor`) |
| POST | `/api/v1/transfers` | Transfer between accounts (requires `Idempotency-Key` header) |
| GET | `/api/v1/transfers` | Own transfers, sent and received (cursor pagination) |
| GET | `/api/v1/movements` | Latest movements across all own accounts (cursor pagination: `limit`, `cursor`) |
| GET | `/api/v1/exchange/rates` | Current exchange rates, from the customer's point of view |
| POST | `/api/v1/exchange/quotes` | Request a quote, valid for 30 seconds |
| POST | `/api/v1/exchange/quotes/{id}/accept` | Accept a quote (safe to repeat: the exchange happens once) |
| GET | `/api/v1/cards` | Own virtual cards |
| POST | `/api/v1/cards` | Issue a debit card linked to an own account (max 5) |
| POST | `/api/v1/cards/{id}/block` | Block a card (idempotent) |
| POST | `/api/v1/cards/{id}/unblock` | Unblock a card (idempotent) |

Errors follow RFC 7807 (`application/problem+json`).

## Design decisions

Each one has a short ADR with context and trade-offs:

- [ADR-0001: Modular monolith instead of microservices](docs/adr/0001-modular-monolith.md)
- [ADR-0002: Double-entry ledger with materialized balances](docs/adr/0002-double-entry-ledger.md)
- [ADR-0003: Pessimistic locking in a fixed order](docs/adr/0003-pessimistic-locking-fixed-order.md)
- [ADR-0004: JWT (HS256) with refresh-token rotation](docs/adr/0004-jwt-hs256-refresh-rotation.md)
- [ADR-0005: Idempotent transfers](docs/adr/0005-idempotent-transfers.md)

Other choices worth knowing:

- Money is `NUMERIC(19,4)` / `BigDecimal`, never floating point.
- Ownership checks return 404, not 403, so ids can't be probed.
- Audit entries are written in the same transaction as the operation and hold ids and amounts only, never personal data.
- Lists use keyset (cursor) pagination, so rows are never skipped or repeated while paging.

## Testing

Integration tests run against a real PostgreSQL via Testcontainers and cover:

- 200 concurrent deposits on one account (balance, ledger and system cash must match to the cent). The test fails if the row lock is removed.
- 200 simultaneous cross transfers (A to B and B to A): no deadlocks, totals conserved.
- 20 concurrent requests with the same idempotency key: exactly one transfer is created.

## Known limitations

- Registration reveals whether an email is already registered.
- Account numbers are random, with no check digits.
- Rejected operations (for example insufficient funds) roll back with their transaction, so they are not audited.
- The statement computes the running balance with a window function over the account history. Fine at this scale; at larger volumes the balance would be stored on each entry.
- Deposits are simulated: there is no real money movement.

## Roadmap

- [x] Authentication with refresh-token rotation
- [x] Accounts, simulated deposits, double-entry ledger
- [x] Idempotent transfers, statement and transfer history
- [x] Audit log
- [x] Concurrency tests
- [x] Architecture diagrams and ADRs
- [ ] Angular frontend