package com.horizonbank.homebanking.transfers.application;

import java.util.List;

public record TransferPage(List<TransferListItem> items, String nextCursor) {
}