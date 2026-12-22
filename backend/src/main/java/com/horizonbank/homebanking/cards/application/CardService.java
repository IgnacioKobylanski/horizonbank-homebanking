package com.horizonbank.homebanking.cards.application;

import com.horizonbank.homebanking.accounts.AccountsApi;
import com.horizonbank.homebanking.cards.domain.CardBrand;
import com.horizonbank.homebanking.cards.domain.CardStatus;
import com.horizonbank.homebanking.cards.infrastructure.persistence.CardEntity;
import com.horizonbank.homebanking.cards.infrastructure.persistence.CardJpaRepository;
import com.horizonbank.homebanking.identity.IdentityApi;
import com.horizonbank.homebanking.shared.audit.AuditLogger;
import com.horizonbank.homebanking.shared.error.BusinessRuleException;
import com.horizonbank.homebanking.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CardService {

    private static final int MAX_CARDS_PER_CUSTOMER = 5;
    private static final int VALIDITY_YEARS = 5;

    private final SecureRandom random = new SecureRandom();

    private final AccountsApi accountsApi;
    private final IdentityApi identityApi;
    private final CardJpaRepository cards;
    private final AuditLogger audit;

    @Transactional
    public CardView create(UUID userId, UUID customerId, UUID accountId, CardBrand brand) {
        accountsApi.requireActiveOwned(customerId, accountId);
        if (cards.countByCustomerId(customerId) >= MAX_CARDS_PER_CUSTOMER) {
            throw new BusinessRuleException("Card limit reached");
        }

        YearMonth expiry = YearMonth.now(ZoneOffset.UTC).plusYears(VALIDITY_YEARS);
        CardEntity card = cards.save(new CardEntity(
                customerId, accountId, brand, lastFourDigits(),
                identityApi.customerDisplayName(customerId),
                expiry.getMonthValue(), expiry.getYear()));

        audit.log(userId, "CARD_CREATED", "CARD", card.getId().toString(),
                Map.of("accountId", accountId.toString(), "brand", brand.name()));
        return toView(card);
    }

    @Transactional(readOnly = true)
    public List<CardView> list(UUID customerId) {
        return cards.findAllByCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(this::toView)
                .toList();
    }

    @Transactional
    public CardView block(UUID userId, UUID customerId, UUID cardId) {
        CardEntity card = findOwned(customerId, cardId);
        if (card.getStatus() != CardStatus.BLOCKED) {
            card.block();
            audit.log(userId, "CARD_BLOCKED", "CARD", card.getId().toString(), Map.of());
        }
        return toView(card);
    }

    @Transactional
    public CardView unblock(UUID userId, UUID customerId, UUID cardId) {
        CardEntity card = findOwned(customerId, cardId);
        if (card.getStatus() != CardStatus.ACTIVE) {
            card.unblock();
            audit.log(userId, "CARD_UNBLOCKED", "CARD", card.getId().toString(), Map.of());
        }
        return toView(card);
    }

    private CardEntity findOwned(UUID customerId, UUID cardId) {
        return cards.findByIdAndCustomerId(cardId, customerId)
                .orElseThrow(() -> new NotFoundException("Card not found"));
    }

    private String lastFourDigits() {
        return String.format("%04d", random.nextInt(10_000));
    }

    private CardView toView(CardEntity card) {
        return new CardView(card.getId(), card.getAccountId(), card.getBrand(), card.getLast4(),
                card.getHolderName(), card.getExpiryMonth(), card.getExpiryYear(),
                card.getStatus(), card.getCreatedAt());
    }
}