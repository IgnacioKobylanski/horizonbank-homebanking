package com.horizonbank.homebanking;

import com.horizonbank.homebanking.accounts.application.AccountService;
import com.horizonbank.homebanking.accounts.application.CreateAccountCommand;
import com.horizonbank.homebanking.accounts.domain.AccountType;
import com.horizonbank.homebanking.cards.application.CardService;
import com.horizonbank.homebanking.cards.application.CardView;
import com.horizonbank.homebanking.cards.domain.CardBrand;
import com.horizonbank.homebanking.cards.domain.CardStatus;
import com.horizonbank.homebanking.identity.application.RegisterUserCommand;
import com.horizonbank.homebanking.identity.application.RegisterUserService;
import com.horizonbank.homebanking.identity.application.RegisteredUser;
import com.horizonbank.homebanking.identity.domain.DocumentType;
import com.horizonbank.homebanking.shared.error.BusinessRuleException;
import com.horizonbank.homebanking.shared.error.NotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class CardServiceTest {

    @Autowired
    private RegisterUserService registerUserService;
    @Autowired
    private AccountService accountService;
    @Autowired
    private CardService cardService;
    @Autowired
    private JdbcClient jdbc;

    private record Holder(UUID userId, UUID customerId, UUID accountId) {
    }

    @Test
    void cardIsIssuedOnOwnAccountAndExposesOnlyLastFourDigits() {
        Holder holder = newHolder();

        CardView card = cardService.create(holder.userId(), holder.customerId(),
                holder.accountId(), CardBrand.VISA);

        assertThat(card.last4()).matches("\\d{4}");
        assertThat(card.holderName()).isEqualTo("TEST CARDS");
        assertThat(card.status()).isEqualTo(CardStatus.ACTIVE);
        assertThat(card.expiryYear()).isEqualTo(YearMonth.now(ZoneOffset.UTC).plusYears(5).getYear());
        assertThat(cardService.list(holder.customerId())).extracting(CardView::id).contains(card.id());
    }

    @Test
    void cannotIssueOrManageCardsOfAnotherCustomer() {
        Holder owner = newHolder();
        Holder stranger = newHolder();
        CardView card = cardService.create(owner.userId(), owner.customerId(),
                owner.accountId(), CardBrand.MASTERCARD);

        assertThatThrownBy(() -> cardService.create(stranger.userId(), stranger.customerId(),
                owner.accountId(), CardBrand.VISA)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> cardService.block(stranger.userId(), stranger.customerId(), card.id()))
                .isInstanceOf(NotFoundException.class);
        assertThat(cardService.list(stranger.customerId())).isEmpty();
    }

    @Test
    void blockingTwiceIsIdempotentAndAuditedOnce() {
        Holder holder = newHolder();
        CardView card = cardService.create(holder.userId(), holder.customerId(),
                holder.accountId(), CardBrand.VISA);

        cardService.block(holder.userId(), holder.customerId(), card.id());
        CardView second = cardService.block(holder.userId(), holder.customerId(), card.id());

        assertThat(second.status()).isEqualTo(CardStatus.BLOCKED);
        long audited = jdbc.sql("select count(*) from audit_log where action = 'CARD_BLOCKED' and entity_id = :id")
                .param("id", card.id().toString())
                .query(Long.class)
                .single();
        assertThat(audited).isEqualTo(1);

        CardView unblocked = cardService.unblock(holder.userId(), holder.customerId(), card.id());
        assertThat(unblocked.status()).isEqualTo(CardStatus.ACTIVE);
    }

    @Test
    void customerCannotHoldMoreThanFiveCards() {
        Holder holder = newHolder();
        for (int i = 0; i < 5; i++) {
            cardService.create(holder.userId(), holder.customerId(), holder.accountId(), CardBrand.VISA);
        }

        assertThatThrownBy(() -> cardService.create(holder.userId(), holder.customerId(),
                holder.accountId(), CardBrand.VISA))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("limit");
    }

    private Holder newHolder() {
        String unique = UUID.randomUUID().toString().replace("-", "");
        RegisteredUser user = registerUserService.register(new RegisterUserCommand(
                "Test", "Cards", DocumentType.DNI, unique.substring(0, 12), null,
                LocalDate.of(1990, 1, 1), unique + "@example.com", "una-clave-segura-123"));
        UUID accountId = accountService.create(
                new CreateAccountCommand(user.customerId(), "ARS", AccountType.SAVINGS, null)).id();
        return new Holder(user.userId(), user.customerId(), accountId);
    }
}