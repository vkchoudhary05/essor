CREATE TABLE IF NOT EXISTS student_registrations (
  id VARCHAR(64) NOT NULL PRIMARY KEY, registration_number VARCHAR(64) NOT NULL UNIQUE,
  course_id VARCHAR(64) NOT NULL, session_id VARCHAR(64) NULL, student_name VARCHAR(128) NOT NULL,
  student_email VARCHAR(191) NOT NULL, student_phone VARCHAR(32) NOT NULL, college_or_company VARCHAR(191) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING_PAYMENT', certificate_eligible TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_student_registration_course (course_id), INDEX idx_student_registration_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS training_payments (
  id VARCHAR(64) NOT NULL PRIMARY KEY, registration_id VARCHAR(64) NOT NULL, provider VARCHAR(32) NOT NULL DEFAULT 'RAZORPAY',
  provider_order_id VARCHAR(128) NOT NULL UNIQUE, provider_payment_id VARCHAR(128) NULL UNIQUE, amount_paise INT NOT NULL, currency CHAR(3) NOT NULL DEFAULT 'INR', status VARCHAR(32) NOT NULL DEFAULT 'CREATED',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_training_payment_registration FOREIGN KEY (registration_id) REFERENCES student_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS training_attendance (
  id VARCHAR(64) NOT NULL PRIMARY KEY, registration_id VARCHAR(64) NOT NULL, attendance_status VARCHAR(16) NOT NULL DEFAULT 'PRESENT', marked_by VARCHAR(128) NULL, marked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_training_attendance_registration FOREIGN KEY (registration_id) REFERENCES student_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS training_assessments (
  id VARCHAR(64) NOT NULL PRIMARY KEY, registration_id VARCHAR(64) NOT NULL, score DECIMAL(5,2) NULL, result VARCHAR(16) NOT NULL DEFAULT 'PENDING', remarks TEXT NULL, assessed_by VARCHAR(128) NULL, assessed_at DATETIME NULL,
  CONSTRAINT fk_training_assessment_registration FOREIGN KEY (registration_id) REFERENCES student_registrations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_requests (
  id VARCHAR(64) NOT NULL PRIMARY KEY, reference_number VARCHAR(64) NOT NULL UNIQUE, contact_name VARCHAR(128) NOT NULL, company_name VARCHAR(191) NOT NULL, email VARCHAR(191) NOT NULL, phone VARCHAR(32) NOT NULL,
  industry VARCHAR(128) NULL, facility_location VARCHAR(191) NULL, facility_size VARCHAR(64) NULL, requested_service VARCHAR(191) NULL, target_standard VARCHAR(128) NULL, current_certification_status VARCHAR(128) NULL, preferred_audit_date DATE NULL, message TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'NEW', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_audit_request_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_request_notes (
  id VARCHAR(64) NOT NULL PRIMARY KEY, audit_request_id VARCHAR(64) NOT NULL, author_name VARCHAR(128) NOT NULL, note TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_note_request FOREIGN KEY (audit_request_id) REFERENCES audit_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_request_status_history (
  id VARCHAR(64) NOT NULL PRIMARY KEY, audit_request_id VARCHAR(64) NOT NULL, previous_status VARCHAR(32) NOT NULL, new_status VARCHAR(32) NOT NULL, changed_by VARCHAR(128) NOT NULL, reason TEXT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_history_request FOREIGN KEY (audit_request_id) REFERENCES audit_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_proposals (
  id VARCHAR(64) NOT NULL PRIMARY KEY, audit_request_id VARCHAR(64) NOT NULL, proposal_number VARCHAR(64) NOT NULL UNIQUE, amount_paise INT NULL, currency CHAR(3) NOT NULL DEFAULT 'INR', scope TEXT NOT NULL, status VARCHAR(32) NOT NULL DEFAULT 'DRAFT', valid_until DATE NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_proposal_request FOREIGN KEY (audit_request_id) REFERENCES audit_requests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
