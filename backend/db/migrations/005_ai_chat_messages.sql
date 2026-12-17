-- Public AI advisor conversations. This table used to be created at startup by
-- db/mysql.ts (ensureTablesExist); the schema now lives only in migrations.
CREATE TABLE IF NOT EXISTS ai_chat_messages (
  id VARCHAR(64) NOT NULL,
  conversation_id VARCHAR(64) NOT NULL,
  visitor_name VARCHAR(128) DEFAULT NULL,
  role ENUM('visitor', 'advisor') NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_ai_chat_conversation (conversation_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Training payments are taken through PayU; record new rows with the right provider.
ALTER TABLE training_payments MODIFY COLUMN provider VARCHAR(32) NOT NULL DEFAULT 'PAYU';

