package com.horizonbank.homebanking.exchange.infrastructure.persistence;

import com.horizonbank.homebanking.exchange.domain.ExchangeSide;
import com.horizonbank.homebanking.exchange.domain.QuoteStatus;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "exchange_quotes")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ExchangeQuoteEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "customer_id", nullable = false, updatable = false)
    private UUID customerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 4, updatable = false)
    private ExchangeSide side;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(nullable = false, length = 3, updatable = false)
    private String currency;

    @Column(name = "foreign_amount", nullable = false, precision = 19, scale = 4, updatable = false)
    private BigDecimal foreignAmount;

    @Column(nullable = false, precision = 19, scale = 4, updatable = false)
    private BigDecimal rate;

    @Column(name = "local_amount", nullable = false, precision = 19, scale = 4, updatable = false)
    private BigDecimal localAmount;

    @Column(name = "pesos_account_id", nullable = false, updatable = false)
    private UUID pesosAccountId;

    @Column(name = "foreign_account_id", nullable = false, updatable = false)
    private UUID foreignAccountId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private QuoteStatus status = QuoteStatus.OPEN;

    @Column(name = "ledger_transaction_id")
    private UUID ledgerTransactionId;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "accepted_at")
    private Instant acceptedAt;

    public ExchangeQuoteEntity(UUID customerId, ExchangeSide side, String currency,
                               BigDecimal foreignAmount, BigDecimal rate, BigDecimal localAmount,
                               UUID pesosAccountId, UUID foreignAccountId, Instant expiresAt) {
        this.customerId = customerId;
        this.side = side;
        this.currency = currency;
        this.foreignAmount = foreignAmount;
        this.rate = rate;
        this.localAmount = localAmount;
        this.pesosAccountId = pesosAccountId;
        this.foreignAccountId = foreignAccountId;
        this.expiresAt = expiresAt;
    }

    public void accept(UUID ledgerTransactionId, Instant now) {
        this.status = QuoteStatus.ACCEPTED;
        this.ledgerTransactionId = ledgerTransactionId;
        this.acceptedAt = now;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}