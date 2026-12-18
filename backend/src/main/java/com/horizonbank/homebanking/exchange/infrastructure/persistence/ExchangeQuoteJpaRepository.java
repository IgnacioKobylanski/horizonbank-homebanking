package com.horizonbank.homebanking.exchange.infrastructure.persistence;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ExchangeQuoteJpaRepository extends JpaRepository<ExchangeQuoteEntity, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select q from ExchangeQuoteEntity q where q.id = :id and q.customerId = :customerId")
    Optional<ExchangeQuoteEntity> findForUpdate(@Param("id") UUID id,
                                                @Param("customerId") UUID customerId);
}