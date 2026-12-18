package com.horizonbank.homebanking.exchange.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ExchangeRateJpaRepository extends JpaRepository<ExchangeRateEntity, String> {
}