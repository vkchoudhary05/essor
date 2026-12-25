-- "Forgot password" codes. They used to live only in the server's memory, so a restart
-- (Hostinger stops idle apps) made a correct code fail. Only an HMAC of the code is stored.
CREATE TABLE IF NOT EXISTS password_reset_codes (
  email VARCHAR(191) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  expires_at BIGINT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  sent_at BIGINT NOT NULL,
  PRIMARY KEY (email),
  INDEX idx_password_reset_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
