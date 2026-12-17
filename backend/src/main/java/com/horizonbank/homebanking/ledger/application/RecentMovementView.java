package com.horizonbank.homebanking.ledger.application;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record RecentMovementView(
        long id,
        UUID accountId,
        UUID transactionId,
        String type,
        String description,
        String direction,
        BigDecimal amount,
        Instant createdAt
) {
}