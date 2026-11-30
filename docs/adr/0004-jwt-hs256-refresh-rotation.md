# ADR-0004: JWT (HS256) with refresh-token rotation

Status: Accepted

## Context

The API is stateless and consumed by a browser client. A single process both issues and validates tokens.

## Decision

- Access tokens are JWTs signed with HS256 and valid for 15 minutes. The secret comes from an environment variable and must be at least 32 bytes.
- Tokens carry `sub` (user id), `customer_id` and `roles` claims.
- Refresh tokens are opaque random values. Only their SHA-256 hash is stored.
- Every refresh revokes the used token and issues a new one. Presenting an already revoked token revokes all of that user's tokens, because it signals theft or replay.
- Login returns the same generic error for an unknown email, a wrong password and a blocked user.

## Consequences

- Validation needs no network call or key distribution.
- If tokens must be validated by other services, move to RS256 with a public/private key pair.
- Access tokens cannot be revoked before they expire; the 15-minute lifetime bounds the exposure.