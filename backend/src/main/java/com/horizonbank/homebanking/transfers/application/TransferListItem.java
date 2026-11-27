package com.horizonbank.homebanking.transfers.application;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record TransferListItem(
        UUID id,
        UUID sourceAccountId,
        UUID destinationAccountId,
        BigDecimal amount,
        String status,
        String concept,
        String direction,
        Instant createdAt
) {
}