package com.horizonbank.homebanking.identity.application;

import com.horizonbank.homebanking.identity.IdentityApi;
import com.horizonbank.homebanking.identity.infrastructure.persistence.CustomerEntity;
import com.horizonbank.homebanking.identity.infrastructure.persistence.CustomerJpaRepository;
import com.horizonbank.homebanking.shared.error.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class IdentityApiImpl implements IdentityApi {

    private final CustomerJpaRepository customers;

    @Override
    @Transactional(readOnly = true)
    public String customerDisplayName(UUID customerId) {
        CustomerEntity customer = customers.findById(customerId)
                .orElseThrow(() -> new NotFoundException("Customer not found"));
        return (customer.getFirstName() + " " + customer.getLastName()).toUpperCase(Locale.ROOT);
    }
}