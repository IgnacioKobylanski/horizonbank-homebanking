package com.horizonbank.homebanking.cards.web;

import com.horizonbank.homebanking.cards.domain.CardBrand;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreateCardRequest(
        @NotNull UUID accountId,
        @NotNull CardBrand brand
) {
}