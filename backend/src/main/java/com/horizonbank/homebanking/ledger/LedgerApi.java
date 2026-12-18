package com.horizonbank.homebanking.ledger;

import com.horizonbank.homebanking.accounts.AccountsApi.AccountRef;

import java.math.BigDecimal;
import java.util.UUID;

public interface LedgerApi {

    UUID recordTransfer(UUID sourceAccountId, UUID destinationAccountId,
                        BigDecimal amount, String description);

    UUID recordExchange(AccountRef accountA, BigDecimal deltaA,
                        AccountRef accountB, BigDecimal deltaB, String description);
}