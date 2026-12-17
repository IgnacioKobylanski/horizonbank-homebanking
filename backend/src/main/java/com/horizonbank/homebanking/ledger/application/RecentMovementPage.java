package com.horizonbank.homebanking.ledger.application;

import java.util.List;

public record RecentMovementPage(List<RecentMovementView> items, Long nextCursor) {
}