package com.horizonbank.homebanking;

import com.horizonbank.homebanking.accounts.application.AccountService;
import com.horizonbank.homebanking.accounts.application.CreateAccountCommand;
import com.horizonbank.homebanking.accounts.domain.AccountType;
import com.horizonbank.homebanking.accounts.infrastructure.persistence.AccountBalanceJpaRepository;
import com.horizonbank.homebanking.exchange.application.AcceptResult;
import com.horizonbank.homebanking.exchange.application.CreateQuoteCommand;
import com.horizonbank.homebanking.exchange.application.ExchangeService;
import com.horizonbank.homebanking.exchange.application.QuoteView;
import com.horizonbank.homebanking.exchange.domain.ExchangeSide;
import com.horizonbank.homebanking.identity.application.RegisterUserCommand;
import com.horizonbank.homebanking.identity.application.RegisterUserService;
import com.horizonbank.homebanking.identity.application.RegisteredUser;
import com.horizonbank.homebanking.identity.domain.DocumentType;
import com.horizonbank.homebanking.ledger.application.LedgerService;
import com.horizonbank.homebanking.shared.error.BusinessRuleException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class ExchangeConcurrencyTest {

    private static final UUID CASH_ARS = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private static final UUID CASH_USD = UUID.fromString("00000000-0000-0000-0000-000000000002");

    @Autowired
    private RegisterUserService registerUserService;
    @Autowired
    private AccountService accountService;
    @Autowired
    private LedgerService ledgerService;
    @Autowired
    private ExchangeService exchangeService;
    @Autowired
    private AccountBalanceJpaRepository balances;
    @Autowired
    private JdbcClient jdbc;

    private record Holder(UUID userId, UUID customerId, UUID pesosAccountId, UUID usdAccountId) {
    }

    @Test
    void sameQuoteAcceptedConcurrentlyExchangesOnlyOnce() throws Exception {
        Holder holder = newHolder("100000.00");
        BigDecimal cashArsBefore = balanceOf(CASH_ARS);
        BigDecimal cashUsdBefore = balanceOf(CASH_USD);
        QuoteView quote = buyQuote(holder, "10.00");

        List<Callable<AcceptResult>> tasks = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            tasks.add(() -> exchangeService.accept(holder.userId(), holder.customerId(), quote.id()));
        }
        List<AcceptResult> results = ConcurrentTestSupport.runConcurrently(16, tasks);

        assertThat(results.stream().filter(result -> !result.replayed()).count()).isEqualTo(1);
        // 10 USD at the bank's sell rate (1050) = 10500.00 pesos
        assertThat(balanceOf(holder.pesosAccountId())).isEqualByComparingTo("89500.00");
        assertThat(balanceOf(holder.usdAccountId())).isEqualByComparingTo("10.00");
        assertThat(balanceOf(CASH_ARS).subtract(cashArsBefore)).isEqualByComparingTo("10500.00");
        assertThat(balanceOf(CASH_USD).subtract(cashUsdBefore)).isEqualByComparingTo("-10.00");
    }

    @Test
    void expiredQuoteIsRejectedAndMovesNothing() {
        Holder holder = newHolder("100000.00");
        QuoteView quote = buyQuote(holder, "10.00");
        jdbc.sql("update exchange_quotes set expires_at = now() - interval '1 second' where id = :id")
                .param("id", quote.id())
                .update();

        assertThatThrownBy(() -> exchangeService.accept(holder.userId(), holder.customerId(), quote.id()))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("expired");

        assertThat(balanceOf(holder.pesosAccountId())).isEqualByComparingTo("100000.00");
        assertThat(balanceOf(holder.usdAccountId())).isEqualByComparingTo("0.00");
    }

    private QuoteView buyQuote(Holder holder, String usd) {
        return exchangeService.createQuote(new CreateQuoteCommand(
                holder.customerId(), ExchangeSide.BUY, new BigDecimal(usd),
                holder.pesosAccountId(), holder.usdAccountId()));
    }

    private Holder newHolder(String pesos) {
        String unique = UUID.randomUUID().toString().replace("-", "");
        RegisteredUser user = registerUserService.register(new RegisterUserCommand(
                "Test", "Exchange", DocumentType.DNI, unique.substring(0, 12), null,
                LocalDate.of(1990, 1, 1), unique + "@example.com", "una-clave-segura-123"));
        UUID pesosAccount = accountService.create(
                new CreateAccountCommand(user.customerId(), "ARS", AccountType.SAVINGS, null)).id();
        UUID usdAccount = accountService.create(
                new CreateAccountCommand(user.customerId(), "USD", AccountType.SAVINGS, null)).id();
        ledgerService.deposit(user.userId(), user.customerId(), pesosAccount, new BigDecimal(pesos));
        return new Holder(user.userId(), user.customerId(), pesosAccount, usdAccount);
    }

    private BigDecimal balanceOf(UUID accountId) {
        return balances.findById(accountId).orElseThrow().getBalance();
    }
}