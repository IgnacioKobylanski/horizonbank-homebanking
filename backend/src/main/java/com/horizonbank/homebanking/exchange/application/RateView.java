package com.horizonbank.homebanking.exchange.application;

import java.math.BigDecimal;

public record RateView(String currency, BigDecimal clientBuysAt, BigDecimal clientSellsAt) {
}