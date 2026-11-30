# ADR-0001: Modular monolith instead of microservices

Status: Accepted

## Context

A bank's core operations (transfers) need atomic updates across several accounts. The project is built and operated by a single developer.

## Decision

Build one deployable application split into modules (`identity`, `accounts`, `ledger`, `transfers`, `shared`). Modules interact through public interfaces in their root package and never share JPA entities. Cross-module integrity is still enforced by foreign keys in the database.

## Consequences

- A transfer is a plain ACID transaction: no sagas, no eventual consistency, no distributed tracing needed.
- Module boundaries are explicit, so a module can be extracted later if a real need appears.
- Boundaries are enforced by convention today; an automated check (ArchUnit or Spring Modulith) would make them verifiable.
- All modules scale together, which is acceptable at this size.