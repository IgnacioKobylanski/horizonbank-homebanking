package com.horizonbank.homebanking.ledger.web;

import com.horizonbank.homebanking.ledger.application.MovementQueryService;
import com.horizonbank.homebanking.ledger.application.RecentMovementPage;
import com.horizonbank.homebanking.shared.security.AuthenticatedCustomer;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/movements")
@RequiredArgsConstructor
public class RecentMovementController {

    private final MovementQueryService movementQueryService;

    @GetMapping
    public RecentMovementPage list(@AuthenticationPrincipal Jwt jwt,
                                   @RequestParam(required = false) Integer limit,
                                   @RequestParam(required = false) Long cursor) {
        return movementQueryService.listForCustomer(AuthenticatedCustomer.idFrom(jwt), limit, cursor);
    }
}