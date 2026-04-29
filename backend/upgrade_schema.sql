-- ============================================================
-- Society Management System - FINAL SAFE Schema Upgrade Script
-- (No duplicate errors, safe to run multiple times)
-- ============================================================

-- 1. Add priority column (only if not exists)
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'issues' 
  AND COLUMN_NAME = 'priority'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `issues` ADD COLUMN `priority` ENUM(''Low'',''Medium'',''High'') NOT NULL DEFAULT ''Medium'' AFTER `status`;',
  'SELECT "priority column already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 2. Add issue_code column (only if not exists)
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'issues' 
  AND COLUMN_NAME = 'issue_code'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `issues` ADD COLUMN `issue_code` VARCHAR(20) NULL AFTER `issue_id`;',
  'SELECT "issue_code column already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 3. Populate issue_code safely
UPDATE `issues`
SET `issue_code` = CONCAT('ISSUE-', LPAD(issue_id, 3, '0'))
WHERE `issue_code` IS NULL;


-- 4. Modify category (safe)
ALTER TABLE `issues`
MODIFY COLUMN `category`
ENUM('Personal','General','Electrical','Plumbing','Security','Cleaning') NOT NULL;


-- 5. Create events table
CREATE TABLE IF NOT EXISTS `events` (
  `event_id` INT(11) NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `event_date` DATE NOT NULL,
  `event_time` TIME DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `created_by` INT(11) NOT NULL,
  `created_by_role` ENUM('admin','secretary') NOT NULL DEFAULT 'secretary',
  `building_name` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- 6. Create maintenance table
CREATE TABLE IF NOT EXISTS `maintenance` (
  `maintenance_id` INT(11) NOT NULL AUTO_INCREMENT,
  `user_id` INT(11) NOT NULL,
  `month` VARCHAR(20) NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('Paid','Pending') NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`maintenance_id`),
  KEY `fk_maintenance_user` (`user_id`),
  CONSTRAINT `fk_maintenance_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- 7. Create OTP table
CREATE TABLE IF NOT EXISTS `otp_verifications` (
  `otp_id` INT(11) NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `otp` VARCHAR(10) NOT NULL,
  `purpose` ENUM('signup','forgot_password') NOT NULL DEFAULT 'forgot_password',
  `expires_at` DATETIME NOT NULL,
  `used` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`otp_id`),
  KEY `idx_email_purpose` (`email`, `purpose`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- 8. Add residency_type to users
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'users' 
  AND COLUMN_NAME = 'residency_type'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `users` ADD COLUMN `residency_type` ENUM(''Owned'', ''Rented'') NOT NULL DEFAULT ''Owned'';',
  'SELECT "residency_type column in users already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 8.1 Add tower to users
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'users' 
  AND COLUMN_NAME = 'tower'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `users` ADD COLUMN `tower` VARCHAR(50) DEFAULT NULL AFTER `building_name`;',
  'SELECT "tower column in users already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 9. Add residency_type to secretary
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'secretary' 
  AND COLUMN_NAME = 'residency_type'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `secretary` ADD COLUMN `residency_type` ENUM(''Owned'', ''Rented'') NOT NULL DEFAULT ''Owned'';',
  'SELECT "residency_type column in secretary already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 10. Add wing to events
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'events' 
  AND COLUMN_NAME = 'wing'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `events` ADD COLUMN `wing` VARCHAR(25) DEFAULT NULL;',
  'SELECT "wing column in events already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 11. Add tower to secretary
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'secretary' 
  AND COLUMN_NAME = 'tower'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `secretary` ADD COLUMN `tower` VARCHAR(50) DEFAULT NULL AFTER `building_name`;',
  'SELECT "tower column in secretary already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 12. Update maintenance table with due_date and late_fee
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'maintenance' 
  AND COLUMN_NAME = 'due_date'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `maintenance` ADD COLUMN `due_date` DATE NULL AFTER `amount`, ADD COLUMN `late_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER `due_date`;',
  'SELECT "due_date and late_fee columns in maintenance already exist";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 13. Create payments table for Razorpay transactions
CREATE TABLE IF NOT EXISTS `payments` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `user_id` INT(11) NOT NULL,
  `month` VARCHAR(20) NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'Pending',
  `payment_id` VARCHAR(100) DEFAULT NULL COMMENT 'Razorpay Payment ID',
  `order_id` VARCHAR(100) DEFAULT NULL COMMENT 'Razorpay Order ID',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_payments_user` (`user_id`),
  KEY `idx_payments_month` (`month`),
  CONSTRAINT `fk_payments_user` 
    FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) 
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- 14. Create payment_history view
CREATE OR REPLACE VIEW `payment_history` AS
SELECT 
    p.id AS payment_record_id,
    u.user_id,
    u.uname AS user_name,
    u.uemail AS user_email,
    u.wing,
    u.house_no,
    p.month,
    p.amount,
    p.status,
    p.payment_id AS razorpay_payment_id,
    p.order_id AS razorpay_order_id,
    p.created_at AS payment_date
FROM `payments` p
JOIN `users` u ON p.user_id = u.user_id;


-- 15. Add wing to issues
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'issues' 
  AND COLUMN_NAME = 'wing'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `issues` ADD COLUMN `wing` VARCHAR(25) DEFAULT NULL AFTER `building_name`;',
  'SELECT "wing column in issues already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;


-- 16. Add tower to issues
SET @col_exists = (
  SELECT COUNT(*) 
  FROM INFORMATION_SCHEMA.COLUMNS 
  WHERE TABLE_NAME = 'issues' 
  AND COLUMN_NAME = 'tower'
  AND TABLE_SCHEMA = DATABASE()
);

SET @sql = IF(@col_exists = 0, 
  'ALTER TABLE `issues` ADD COLUMN `tower` VARCHAR(50) DEFAULT NULL AFTER `wing`;',
  'SELECT "tower column in issues already exists";'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Update existing issues with wing/tower from users table where possible
UPDATE `issues` i
JOIN `users` u ON i.reporter_id = u.user_id AND i.reporter_type = 'User'
SET i.wing = u.wing, i.tower = u.tower
WHERE i.wing IS NULL OR i.tower IS NULL;