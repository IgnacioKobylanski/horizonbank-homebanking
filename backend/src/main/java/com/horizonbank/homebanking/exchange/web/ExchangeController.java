package com.horizonbank.homebanking.exchange.web;

import com.horizonbank.homebanking.exchange.application.AcceptResult;
import com.horizonbank.homebanking.exchange.application.CreateQuoteCommand;
import com.horizonbank.homebanking.exchange.application.ExchangeService;
import com.horizonbank.homebanking.exchange.application.QuoteView;
import com.horizonbank.homebanking.exchange.application.RateView;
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
@RequestMapping("/api/v1/exchange")
@RequiredArgsConstructor
public class ExchangeController {

    private final ExchangeService exchangeService;

    @GetMapping("/rates")
    public List<RateView> rates() {
        return exchangeService.listRates();
    }

    @PostMapping("/quotes")
    public ResponseEntity<QuoteView> quote(@AuthenticationPrincipal Jwt jwt,
                                           @Valid @RequestBody QuoteRequest request) {
        QuoteView view = exchangeService.createQuote(new CreateQuoteCommand(
                AuthenticatedCustomer.idFrom(jwt), request.side(), request.foreignAmount(),
                request.pesosAccountId(), request.foreignAccountId()));
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @PostMapping("/quotes/{id}/accept")
    public ResponseEntity<QuoteView> accept(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        AcceptResult result = exchangeService.accept(
                AuthenticatedCustomer.userIdFrom(jwt), AuthenticatedCustomer.idFrom(jwt), id);
        if (result.replayed()) {
            return ResponseEntity.ok().header("Idempotent-Replayed", "true").body(result.quote());
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(result.quote());
    }
}