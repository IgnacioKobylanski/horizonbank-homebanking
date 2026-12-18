package com.horizonbank.homebanking.exchange.application;

import com.horizonbank.homebanking.accounts.AccountsApi;
import com.horizonbank.homebanking.accounts.AccountsApi.AccountRef;
import com.horizonbank.homebanking.exchange.domain.ExchangeSide;
import com.horizonbank.homebanking.exchange.domain.QuoteStatus;
import com.horizonbank.homebanking.exchange.infrastructure.persistence.ExchangeQuoteEntity;
import com.horizonbank.homebanking.exchange.infrastructure.persistence.ExchangeQuoteJpaRepository;
import com.horizonbank.homebanking.exchange.infrastructure.persistence.ExchangeRateEntity;
import com.horizonbank.homebanking.exchange.infrastructure.persistence.ExchangeRateJpaRepository;
import com.horizonbank.homebanking.ledger.LedgerApi;
import com.horizonbank.homebanking.shared.audit.AuditLogger;
import com.horizonbank.homebanking.shared.error.BusinessRuleException;
import com.horizonbank.homebanking.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ExchangeService {

    private static final String LOCAL_CURRENCY = "ARS";
    private static final BigDecimal MAX_FOREIGN_AMOUNT = new BigDecimal("10000");

    private final AccountsApi accountsApi;
    private final LedgerApi ledgerApi;
    private final ExchangeRateJpaRepository rates;
    private final ExchangeQuoteJpaRepository quotes;
    private final AuditLogger audit;

    @Value("${app.exchange.quote-ttl:30s}")
    private Duration quoteTtl;

    @Transactional(readOnly = true)
    public List<RateView> listRates() {
        return rates.findAll().stream()
                .map(rate -> new RateView(rate.getCurrency(), rate.getSellRate(), rate.getBuyRate()))
                .toList();
    }

    @Transactional
    public QuoteView createQuote(CreateQuoteCommand command) {
        BigDecimal foreignAmount = command.foreignAmount();
        if (foreignAmount.signum() <= 0 || foreignAmount.stripTrailingZeros().scale() > 2) {
            throw new BusinessRuleException("Invalid amount");
        }
        if (foreignAmount.compareTo(MAX_FOREIGN_AMOUNT) > 0) {
            throw new BusinessRuleException("Amount exceeds the limit per operation");
        }

        AccountRef pesos = accountsApi.requireActiveOwned(command.customerId(), command.pesosAccountId());
        AccountRef foreign = accountsApi.requireActiveOwned(command.customerId(), command.foreignAccountId());
        if (!LOCAL_CURRENCY.equals(pesos.currencyCode())) {
            throw new BusinessRuleException("The pesos account must be in ARS");
        }
        ExchangeRateEntity rate = rates.findById(foreign.currencyCode())
                .orElseThrow(() -> new BusinessRuleException("Currency not available for exchange"));

        BigDecimal applied = command.side() == ExchangeSide.BUY ? rate.getSellRate() : rate.getBuyRate();
        BigDecimal localAmount = foreignAmount.multiply(applied).setScale(2, RoundingMode.HALF_UP);

        ExchangeQuoteEntity quote = quotes.save(new ExchangeQuoteEntity(
                command.customerId(), command.side(), foreign.currencyCode(), foreignAmount,
                applied, localAmount, pesos.id(), foreign.id(), Instant.now().plus(quoteTtl)));
        return toView(quote);
    }

    @Transactional
    public AcceptResult accept(UUID userId, UUID customerId, UUID quoteId) {
        ExchangeQuoteEntity quote = quotes.findForUpdate(quoteId, customerId)
                .orElseThrow(() -> new NotFoundException("Quote not found"));

        if (quote.getStatus() == QuoteStatus.ACCEPTED) {
            return new AcceptResult(toView(quote), true);
        }
        Instant now = Instant.now();
        if (!quote.getExpiresAt().isAfter(now)) {
            throw new BusinessRuleException("Quote expired");
        }

        AccountRef pesos = accountsApi.requireActiveOwned(customerId, quote.getPesosAccountId());
        AccountRef foreign = accountsApi.requireActiveOwned(customerId, quote.getForeignAccountId());

        boolean buy = quote.getSide() == ExchangeSide.BUY;
        BigDecimal pesosDelta = buy ? quote.getLocalAmount().negate() : quote.getLocalAmount();
        BigDecimal foreignDelta = buy ? quote.getForeignAmount() : quote.getForeignAmount().negate();
        String description = (buy ? "Compra de " : "Venta de ") + quote.getCurrency() + " "
                + quote.getForeignAmount().stripTrailingZeros().toPlainString() + " a $"
                + quote.getRate().stripTrailingZeros().toPlainString();

        UUID ledgerTransactionId = ledgerApi.recordExchange(pesos, pesosDelta, foreign, foreignDelta, description);
        quote.accept(ledgerTransactionId, now);

        audit.log(userId, "EXCHANGE_COMPLETED", "EXCHANGE_QUOTE", quote.getId().toString(),
                Map.of("side", quote.getSide().name(),
                        "currency", quote.getCurrency(),
                        "foreignAmount", quote.getForeignAmount().toPlainString(),
                        "localAmount", quote.getLocalAmount().toPlainString()));
        return new AcceptResult(toView(quote), false);
    }

    private QuoteView toView(ExchangeQuoteEntity quote) {
        return new QuoteView(
                quote.getId(),
                quote.getSide(),
                quote.getCurrency(),
                quote.getForeignAmount().setScale(2, RoundingMode.UNNECESSARY),
                quote.getRate(),
                quote.getLocalAmount().setScale(2, RoundingMode.UNNECESSARY),
                quote.getPesosAccountId(),
                quote.getForeignAccountId(),
                quote.getStatus(),
                quote.getExpiresAt(),
                quoteTtl.toSeconds());
    }
}