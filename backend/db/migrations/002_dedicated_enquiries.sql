-- Dedicated relational storage for public website enquiries.
-- This safely upgrades the legacy enquiries table and imports the records
-- previously stored in platform_records.
CREATE TABLE IF NOT EXISTS enquiries (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(128) NOT NULL,
  company_name VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  service_type VARCHAR(191) NOT NULL DEFAULT 'General Compliance Advisory',
  facility_size VARCHAR(128) NULL,
  message TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'NEW',
  assigned_to VARCHAR(128) NULL,
  priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM',
  ip_address VARCHAR(45) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE enquiries
  MODIFY COLUMN phone VARCHAR(32) NOT NULL DEFAULT '',
  MODIFY COLUMN service_type VARCHAR(191) NOT NULL DEFAULT 'General Compliance Advisory',
  MODIFY COLUMN status VARCHAR(32) NOT NULL DEFAULT 'NEW',
  ADD COLUMN reference_number VARCHAR(64) NULL AFTER id,
  ADD COLUMN industry VARCHAR(128) NULL AFTER facility_size,
  ADD COLUMN service_id VARCHAR(64) NULL AFTER industry,
  ADD COLUMN audit_standard VARCHAR(128) NULL AFTER service_id,
  ADD COLUMN preferred_contact_method VARCHAR(16) NOT NULL DEFAULT 'EMAIL' AFTER audit_standard,
  ADD COLUMN source_page VARCHAR(255) NOT NULL DEFAULT '/' AFTER assigned_to,
  ADD COLUMN privacy_acknowledged TINYINT(1) NOT NULL DEFAULT 0 AFTER source_page,
  ADD UNIQUE KEY uq_enquiries_reference_number (reference_number),
  ADD INDEX idx_enquiries_status_created (status, created_at),
  ADD INDEX idx_enquiries_email (email);

CREATE TABLE IF NOT EXISTS enquiry_notes (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  enquiry_id VARCHAR(64) NOT NULL,
  author_name VARCHAR(128) NOT NULL,
  author_email VARCHAR(191) NOT NULL,
  note TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enquiry_notes_enquiry FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
  INDEX idx_enquiry_notes_enquiry_created (enquiry_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enquiry_status_history (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  enquiry_id VARCHAR(64) NOT NULL,
  previous_status VARCHAR(32) NOT NULL,
  new_status VARCHAR(32) NOT NULL,
  changed_by_name VARCHAR(128) NOT NULL,
  changed_by_email VARCHAR(191) NOT NULL,
  reason TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enquiry_history_enquiry FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
  INDEX idx_enquiry_history_enquiry_created (enquiry_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO enquiries (
  id, reference_number, name, company_name, email, phone, service_type,
  industry, service_id, audit_standard, preferred_contact_method, message,
  status, assigned_to, source_page, privacy_acknowledged, created_at, updated_at
)
SELECT
  id,
  JSON_UNQUOTE(JSON_EXTRACT(payload, '$.referenceNumber')),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.name')), ''),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.companyName')), ''),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.email')), ''),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.phone')), ''),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.serviceTitle')), 'General Compliance Advisory'),
  JSON_UNQUOTE(JSON_EXTRACT(payload, '$.industry')),
  JSON_UNQUOTE(JSON_EXTRACT(payload, '$.serviceId')),
  JSON_UNQUOTE(JSON_EXTRACT(payload, '$.auditStandard')),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.preferredContactMethod')), 'EMAIL'),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.message')), ''),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.status')), 'NEW'),
  JSON_UNQUOTE(JSON_EXTRACT(payload, '$.assignedTo')),
  COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.sourcePage')), '/'),
  COALESCE(JSON_EXTRACT(payload, '$.privacyAcknowledged'), 0),
  created_at,
  updated_at
FROM platform_records
WHERE entity_type = 'enquiries';
