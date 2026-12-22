CREATE TABLE cards (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id  UUID         NOT NULL REFERENCES customers (id),
    account_id   UUID         NOT NULL REFERENCES accounts (id),
    brand        VARCHAR(12)  NOT NULL,
    last4        VARCHAR(4)   NOT NULL,
    holder_name  VARCHAR(200) NOT NULL,
    expiry_month INTEGER      NOT NULL,
    expiry_year  INTEGER      NOT NULL,
    status       VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    version      BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT ck_cards_brand CHECK (brand IN ('VISA', 'MASTERCARD')),
    CONSTRAINT ck_cards_last4 CHECK (last4 ~ '^[0-9]{4}$'),
    CONSTRAINT ck_cards_expiry_month CHECK (expiry_month BETWEEN 1 AND 12),
    CONSTRAINT ck_cards_status CHECK (status IN ('ACTIVE', 'BLOCKED'))
);

CREATE INDEX idx_cards_customer ON cards (customer_id, created_at DESC);