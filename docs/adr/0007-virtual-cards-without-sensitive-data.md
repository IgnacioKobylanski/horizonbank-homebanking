# ADR-0007: Virtual cards without sensitive card data

Status: Accepted

## Context

Showing and managing cards is expected in a banking app, but card numbers and security codes are regulated data (PCI DSS) that banks normally delegate to a specialised issuing provider.

## Decision

- Cards store only the brand, the last four digits, the expiry date, the holder name and the status. The full number and the security code are never generated nor stored.
- A card is a debit card linked to an active account of its owner, with a maximum of five per customer.
- The holder name is copied at issuance time, like the name printed on a physical card.
- Blocking and unblocking are idempotent and audited; repeating the call changes nothing and writes no extra audit entry.
- The `cards` module asks `identity` for the holder name through a public interface, without reading its tables.

## Consequences

- A leak of the cards table exposes nothing that can be used to pay.
- Card payments are out of scope: a real integration would receive a token from the issuer instead of a number.
- The five-card limit is checked without a lock, so two simultaneous requests could slightly exceed it.