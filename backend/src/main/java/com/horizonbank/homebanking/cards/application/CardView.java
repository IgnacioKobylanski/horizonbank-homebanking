package com.horizonbank.homebanking.cards.application;

import com.horizonbank.homebanking.cards.domain.CardBrand;
import com.horizonbank.homebanking.cards.domain.CardStatus;

import java.time.Instant;
import java.util.UUID;

public record CardView(
        UUID id,
        UUID accountId,
        CardBrand brand,
        String last4,
        String holderName,
        int expiryMonth,
        int expiryYear,
        CardStatus status,
        Instant createdAt
) {
}