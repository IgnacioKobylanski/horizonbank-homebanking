package com.horizonbank.homebanking.ledger.application;

import com.horizonbank.homebanking.accounts.AccountsApi;
import com.horizonbank.homebanking.accounts.AccountsApi.AccountRef;
import com.horizonbank.homebanking.accounts.AccountsApi.Movement;
import com.horizonbank.homebanking.ledger.LedgerApi;
import com.horizonbank.homebanking.ledger.domain.EntryDirection;
import com.horizonbank.homebanking.ledger.domain.LedgerTransactionType;
import com.horizonbank.homebanking.ledger.infrastructure.persistence.LedgerEntryEntity;
import com.horizonbank.homebanking.ledger.infrastructure.persistence.LedgerEntryJpaRepository;
import com.horizonbank.homebanking.ledger.infrastructure.persistence.LedgerTransactionEntity;
import com.horizonbank.homebanking.ledger.infrastructure.persistence.LedgerTransactionJpaRepository;
import com.horizonbank.homebanking.shared.audit.AuditLogger;
import com.horizonbank.homebanking.shared.error.BusinessRuleException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LedgerService implements LedgerApi {

    private static final BigDecimal MAX_DEPOSIT = new BigDecimal("1000000");

    private final AccountsApi accountsApi;
    private final LedgerTransactionJpaRepository transactions;
    private final LedgerEntryJpaRepository entries;
    private final AuditLogger audit;

    @Transactional
    public DepositReceipt deposit(UUID userId, UUID customerId, UUID accountId, BigDecimal amount) {
        if (amount.signum() <= 0 || amount.stripTrailingZeros().scale() > 2) {
            throw new BusinessRuleException("Invalid amount");
        }
        if (amount.compareTo(MAX_DEPOSIT) > 0) {
            throw new BusinessRuleException("Amount exceeds the limit per deposit");
        }

        AccountRef target = accountsApi.requireActiveOwned(customerId, accountId);
        AccountRef cash = accountsApi.systemCashAccount(target.currencyCode());

        LedgerTransactionEntity transaction = transactions.save(
                new LedgerTransactionEntity(LedgerTransactionType.DEPOSIT, "Simulated deposit"));
        entries.saveAll(List.of(
                new LedgerEntryEntity(transaction.getId(), cash.id(), EntryDirection.DEBIT, amount),
                new LedgerEntryEntity(transaction.getId(), target.id(), EntryDirection.CREDIT, amount)));

        Map<UUID, BigDecimal> newBalances = accountsApi.applyMovements(List.of(
                new Movement(cash.id(), amount.negate()),
                new Movement(target.id(), amount)));


        audit.log(userId, "DEPOSIT_CREATED", "LEDGER_TRANSACTION", transaction.getId().toString(),
                Map.of("accountId", target.id().toString(), "amount", amount.toPlainString()));
        return new DepositReceipt(transaction.getId(), target.id(), amount, newBalances.get(target.id()));
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public UUID recordTransfer(UUID sourceAccountId, UUID destinationAccountId,
                               BigDecimal amount, String description) {
        LedgerTransactionEntity transaction = transactions.save(
                new LedgerTransactionEntity(LedgerTransactionType.TRANSFER, description));
        entries.saveAll(List.of(
                new LedgerEntryEntity(transaction.getId(), sourceAccountId, EntryDirection.DEBIT, amount),
                new LedgerEntryEntity(transaction.getId(), destinationAccountId, EntryDirection.CREDIT, amount)));
        accountsApi.applyMovements(List.of(
                new Movement(sourceAccountId, amount.negate()),
                new Movement(destinationAccountId, amount)));
        return transaction.getId();
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public UUID recordExchange(AccountRef accountA, BigDecimal deltaA,
                               AccountRef accountB, BigDecimal deltaB, String description) {
        if (deltaA.signum() * deltaB.signum() >= 0) {
            throw new IllegalArgumentException("Exchange legs must have opposite signs");
        }
        LedgerTransactionEntity transaction = transactions.save(
                new LedgerTransactionEntity(LedgerTransactionType.EXCHANGE, description));

        List<LedgerEntryEntity> newEntries = new ArrayList<>();
        List<Movement> movements = new ArrayList<>();
        addLeg(transaction.getId(), accountA, deltaA, newEntries, movements);
        addLeg(transaction.getId(), accountB, deltaB, newEntries, movements);

        entries.saveAll(newEntries);
        accountsApi.applyMovements(movements);
        return transaction.getId();
    }

    private void addLeg(UUID transactionId, AccountRef account, BigDecimal delta,
                        List<LedgerEntryEntity> newEntries, List<Movement> movements) {
        AccountRef cash = accountsApi.systemCashAccount(account.currencyCode());
        BigDecimal amount = delta.abs();
        boolean customerPays = delta.signum() < 0;

        newEntries.add(new LedgerEntryEntity(transactionId, account.id(),
                customerPays ? EntryDirection.DEBIT : EntryDirection.CREDIT, amount));
        newEntries.add(new LedgerEntryEntity(transactionId, cash.id(),
                customerPays ? EntryDirection.CREDIT : EntryDirection.DEBIT, amount));

        movements.add(new Movement(account.id(), delta));
        movements.add(new Movement(cash.id(), delta.negate()));
    }
}