-- Enquiry fields that were only kept in the JSON store and were lost in MySQL mode:
-- the lead category and the confirmation-email delivery status.
ALTER TABLE enquiries ADD COLUMN category VARCHAR(32) NULL AFTER audit_standard;
ALTER TABLE enquiries ADD COLUMN email_status VARCHAR(32) NULL AFTER category;
ALTER TABLE enquiries ADD COLUMN email_from VARCHAR(255) NULL AFTER email_status;

-- Backfill the category for existing student bookings and guidance requests.
UPDATE enquiries SET category = 'STUDENT_TRAINING' WHERE category IS NULL AND reference_number LIKE 'ESTR-%';
UPDATE enquiries SET category = 'STUDENT_TRAINING' WHERE category IS NULL AND reference_number LIKE 'ESSG-%';
