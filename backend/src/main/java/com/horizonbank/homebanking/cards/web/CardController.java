package com.horizonbank.homebanking.cards.web;

import com.horizonbank.homebanking.cards.application.CardService;
import com.horizonbank.homebanking.cards.application.CardView;
import com.horizonbank.homebanking.shared.security.AuthenticatedCustomer;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cards")
@RequiredArgsConstructor
public class CardController {

    private final CardService cardService;

    @GetMapping
    public List<CardView> list(@AuthenticationPrincipal Jwt jwt) {
        return cardService.list(AuthenticatedCustomer.idFrom(jwt));
    }

    @PostMapping
    public ResponseEntity<CardView> create(@AuthenticationPrincipal Jwt jwt,
                                           @Valid @RequestBody CreateCardRequest request) {
        CardView view = cardService.create(AuthenticatedCustomer.userIdFrom(jwt),
                AuthenticatedCustomer.idFrom(jwt), request.accountId(), request.brand());
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @PostMapping("/{id}/block")
    public CardView block(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return cardService.block(AuthenticatedCustomer.userIdFrom(jwt),
                AuthenticatedCustomer.idFrom(jwt), id);
    }

    @PostMapping("/{id}/unblock")
    public CardView unblock(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return cardService.unblock(AuthenticatedCustomer.userIdFrom(jwt),
                AuthenticatedCustomer.idFrom(jwt), id);
    }
}