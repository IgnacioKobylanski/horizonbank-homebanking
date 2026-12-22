package com.horizonbank.homebanking.identity;

import java.util.UUID;

public interface IdentityApi {

    String customerDisplayName(UUID customerId);
}