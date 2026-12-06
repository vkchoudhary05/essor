CREATE TABLE IF NOT EXISTS student_guidance_requests (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  reference_number VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(128) NOT NULL,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  college_or_company VARCHAR(191) NULL,
  career_goal VARCHAR(255) NULL,
  course_interest VARCHAR(191) NULL,
  message TEXT NOT NULL,
  preferred_contact_method VARCHAR(16) NOT NULL DEFAULT 'EMAIL',
  status VARCHAR(32) NOT NULL DEFAULT 'NEW',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_student_guidance_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS company_guidance_requests (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  reference_number VARCHAR(64) NOT NULL UNIQUE,
  contact_name VARCHAR(128) NOT NULL,
  company_name VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  industry VARCHAR(128) NULL,
  facility_location VARCHAR(191) NULL,
  target_standard VARCHAR(128) NULL,
  message TEXT NOT NULL,
  amount_paise INT NOT NULL DEFAULT 99900,
  payment_status VARCHAR(32) NOT NULL DEFAULT 'PENDING_PAYMENT',
  consultation_status VARCHAR(32) NOT NULL DEFAULT 'AWAITING_PAYMENT',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_company_guidance_payment (payment_status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS company_guidance_payments (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  guidance_request_id VARCHAR(64) NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'RAZORPAY',
  provider_order_id VARCHAR(128) NOT NULL UNIQUE,
  provider_payment_id VARCHAR(128) NULL UNIQUE,
  amount_paise INT NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  status VARCHAR(32) NOT NULL DEFAULT 'CREATED',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_company_guidance_payment FOREIGN KEY (guidance_request_id) REFERENCES company_guidance_requests(id) ON DELETE CASCADE,
  INDEX idx_company_guidance_payment_request (guidance_request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
