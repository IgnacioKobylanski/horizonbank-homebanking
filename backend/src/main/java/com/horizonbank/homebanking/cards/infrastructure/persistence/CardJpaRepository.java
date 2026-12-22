package com.horizonbank.homebanking.cards.infrastructure.persistence;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CardJpaRepository extends JpaRepository<CardEntity, UUID> {

    List<CardEntity> findAllByCustomerIdOrderByCreatedAtDesc(UUID customerId);

    Optional<CardEntity> findByIdAndCustomerId(UUID id, UUID customerId);

    long countByCustomerId(UUID customerId);
}