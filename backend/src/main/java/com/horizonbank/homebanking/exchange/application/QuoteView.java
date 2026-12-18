package com.horizonbank.homebanking.exchange.application;

import com.horizonbank.homebanking.exchange.domain.ExchangeSide;
import com.horizonbank.homebanking.exchange.domain.QuoteStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record QuoteView(
        UUID id,
        ExchangeSide side,
        String currency,
        BigDecimal foreignAmount,
        BigDecimal rate,
        BigDecimal localAmount,
        UUID pesosAccountId,
        UUID foreignAccountId,
        QuoteStatus status,
        Instant expiresAt,
        long validForSeconds
) {
}