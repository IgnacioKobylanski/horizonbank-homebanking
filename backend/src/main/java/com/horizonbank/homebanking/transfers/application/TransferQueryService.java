package com.horizonbank.homebanking.transfers.application;

import com.horizonbank.homebanking.accounts.AccountsApi;
import com.horizonbank.homebanking.shared.error.BusinessRuleException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TransferQueryService {

    private static final int DEFAULT_LIMIT = 20;
    private static final int MAX_LIMIT = 100;

    private record Cursor(Instant createdAt, UUID id) {
    }

    private final AccountsApi accountsApi;
    private final JdbcClient jdbc;

    @Transactional(readOnly = true)
    public TransferPage list(UUID customerId, Integer requestedLimit, String cursorToken) {
        List<UUID> accountIds = accountsApi.accountIdsOwnedBy(customerId);
        if (accountIds.isEmpty()) {
            return new TransferPage(List.of(), null);
        }
        Set<UUID> owned = new HashSet<>(accountIds);
        int limit = requestedLimit == null
                ? DEFAULT_LIMIT
                : Math.min(Math.max(requestedLimit, 1), MAX_LIMIT);
        Cursor cursor = (cursorToken == null || cursorToken.isBlank()) ? null : decode(cursorToken);

        StringBuilder sql = new StringBuilder("""
                select t.id, t.source_account_id, t.destination_account_id, t.amount,
                       t.status, t.concept, t.created_at
                from transfers t
                where (t.source_account_id in (:ids) or t.destination_account_id in (:ids))
                """);
        if (cursor != null) {
            sql.append(" and (t.created_at, t.id) < (:cursorAt, :cursorId)");
        }
        sql.append(" order by t.created_at desc, t.id desc limit :limit");

        JdbcClient.StatementSpec query = jdbc.sql(sql.toString())
                .param("ids", accountIds)
                .param("limit", limit + 1);
        if (cursor != null) {
            query = query
                    .param("cursorAt", OffsetDateTime.ofInstant(cursor.createdAt(), ZoneOffset.UTC))
                    .param("cursorId", cursor.id());
        }

        List<TransferListItem> rows = query
                .query((rs, rowNum) -> {
                    UUID source = rs.getObject("source_account_id", UUID.class);
                    return new TransferListItem(
                            rs.getObject("id", UUID.class),
                            source,
                            rs.getObject("destination_account_id", UUID.class),
                            rs.getBigDecimal("amount").setScale(2, RoundingMode.UNNECESSARY),
                            rs.getString("status"),
                            rs.getString("concept"),
                            owned.contains(source) ? "SENT" : "RECEIVED",
                            rs.getObject("created_at", OffsetDateTime.class).toInstant());
                })
                .list();

        boolean hasMore = rows.size() > limit;
        List<TransferListItem> items = List.copyOf(hasMore ? rows.subList(0, limit) : rows);
        String next = hasMore ? encode(items.get(items.size() - 1)) : null;
        return new TransferPage(items, next);
    }

    private String encode(TransferListItem last) {
        String raw = last.createdAt() + "|" + last.id();
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    private Cursor decode(String token) {
        try {
            String raw = new String(Base64.getUrlDecoder().decode(token), StandardCharsets.UTF_8);
            String[] parts = raw.split("\\|");
            return new Cursor(Instant.parse(parts[0]), UUID.fromString(parts[1]));
        } catch (RuntimeException e) {
            throw new BusinessRuleException("Invalid cursor");
        }
    }
}