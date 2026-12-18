ALTER TABLE ledger_transactions DROP CONSTRAINT ck_ledger_transactions_type;
ALTER TABLE ledger_transactions ADD CONSTRAINT ck_ledger_transactions_type
    CHECK (type IN ('DEPOSIT', 'TRANSFER', 'EXCHANGE'));

CREATE TABLE exchange_rates (
    currency   CHAR(3)        PRIMARY KEY REFERENCES currencies (code),
    buy_rate   NUMERIC(19, 4) NOT NULL,
    sell_rate  NUMERIC(19, 4) NOT NULL,
    updated_at TIMESTAMPTZ    NOT NULL DEFAULT now(),
    CONSTRAINT ck_exchange_rates_positive CHECK (buy_rate > 0 AND sell_rate >= buy_rate)
);

INSERT INTO exchange_rates (currency, buy_rate, sell_rate) VALUES ('USD', 1000.0000, 1050.0000);

CREATE TABLE exchange_quotes (
    id                    UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id           UUID           NOT NULL REFERENCES customers (id),
    side                  VARCHAR(4)     NOT NULL,
    currency              CHAR(3)        NOT NULL REFERENCES currencies (code),
    foreign_amount        NUMERIC(19, 4) NOT NULL,
    rate                  NUMERIC(19, 4) NOT NULL,
    local_amount          NUMERIC(19, 4) NOT NULL,
    pesos_account_id      UUID           NOT NULL REFERENCES accounts (id),
    foreign_account_id    UUID           NOT NULL REFERENCES accounts (id),
    status                VARCHAR(10)    NOT NULL DEFAULT 'OPEN',
    ledger_transaction_id UUID           REFERENCES ledger_transactions (id),
    expires_at            TIMESTAMPTZ    NOT NULL,
    created_at            TIMESTAMPTZ    NOT NULL DEFAULT now(),
    accepted_at           TIMESTAMPTZ,
    CONSTRAINT ck_exchange_quotes_side CHECK (side IN ('BUY', 'SELL')),
    CONSTRAINT ck_exchange_quotes_status CHECK (status IN ('OPEN', 'ACCEPTED')),
    CONSTRAINT ck_exchange_quotes_amounts CHECK (foreign_amount > 0 AND rate > 0 AND local_amount > 0)
);

CREATE INDEX idx_exchange_quotes_customer ON exchange_quotes (customer_id, created_at DESC);