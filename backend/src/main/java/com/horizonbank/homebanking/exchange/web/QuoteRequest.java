package com.horizonbank.homebanking.exchange.web;

import com.horizonbank.homebanking.exchange.domain.ExchangeSide;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.UUID;

public record QuoteRequest(
        @NotNull ExchangeSide side,
        @NotNull @DecimalMin("0.01") @Digits(integer = 9, fraction = 2) BigDecimal foreignAmount,
        @NotNull UUID pesosAccountId,
        @NotNull UUID foreignAccountId
) {
}