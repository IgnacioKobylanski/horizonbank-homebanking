package com.horizonbank.homebanking.exchange.application;

import com.horizonbank.homebanking.exchange.domain.ExchangeSide;

import java.math.BigDecimal;
import java.util.UUID;

public record CreateQuoteCommand(
        UUID customerId,
        ExchangeSide side,
        BigDecimal foreignAmount,
        UUID pesosAccountId,
        UUID foreignAccountId
) {
}