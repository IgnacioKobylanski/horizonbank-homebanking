package com.horizonbank.homebanking.cards.infrastructure.persistence;

import com.horizonbank.homebanking.cards.domain.CardBrand;
import com.horizonbank.homebanking.cards.domain.CardStatus;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "cards")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CardEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "customer_id", nullable = false, updatable = false)
    private UUID customerId;

    @Column(name = "account_id", nullable = false, updatable = false)
    private UUID accountId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12, updatable = false)
    private CardBrand brand;

    @Column(nullable = false, length = 4, updatable = false)
    private String last4;

    @Column(name = "holder_name", nullable = false, length = 200, updatable = false)
    private String holderName;

    @Column(name = "expiry_month", nullable = false, updatable = false)
    private int expiryMonth;

    @Column(name = "expiry_year", nullable = false, updatable = false)
    private int expiryYear;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private CardStatus status = CardStatus.ACTIVE;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    private Long version;

    public CardEntity(UUID customerId, UUID accountId, CardBrand brand, String last4,
                      String holderName, int expiryMonth, int expiryYear) {
        this.customerId = customerId;
        this.accountId = accountId;
        this.brand = brand;
        this.last4 = last4;
        this.holderName = holderName;
        this.expiryMonth = expiryMonth;
        this.expiryYear = expiryYear;
    }

    public void block() {
        this.status = CardStatus.BLOCKED;
    }

    public void unblock() {
        this.status = CardStatus.ACTIVE;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}