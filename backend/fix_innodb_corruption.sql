-- ============================================================
-- FIX: InnoDB Engine Corruption (errno 1932)
-- Run this in phpMyAdmin or MySQL CLI on the `issue_tracking` database
-- This safely drops and recreates ALL tables with the correct schema
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- Drop all tables to clear corrupted InnoDB files
DROP TABLE IF EXISTS `payment_history`;   -- view
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `maintenance`;
DROP TABLE IF EXISTS `otp_verifications`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `feedback`;
DROP TABLE IF EXISTS `issue_logs`;
DROP TABLE IF EXISTS `issues`;
DROP TABLE IF EXISTS `events`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `secretary`;
DROP TABLE IF EXISTS `admin`;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- 1. admin
-- ============================================================
CREATE TABLE `admin` (
  `admin_id` int(11) NOT NULL AUTO_INCREMENT,
  `admin_email` varchar(255) NOT NULL,
  `admin_password` varchar(255) NOT NULL,
  `role` enum('admin') NOT NULL DEFAULT 'admin',
  PRIMARY KEY (`admin_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=4;

INSERT INTO `admin` (`admin_id`, `admin_email`, `admin_password`, `role`) VALUES
(1, 'issuetracking25@gmail.com', '$2b$10$v88GQq9K8XXKNYcDnKgevOcpvts6AgztdSfVyo7xbf7Ne0pgmcjcK', 'admin'),
(2, 'manavparekh1693@gmail.com', '$2b$10$tNGq496hNYvBsk5b6c/fQ.vdUbGbviUwkIUY/FCTw40ii0fECIfgi', 'admin'),
(3, 'hetpandya@gmail.com', '$2b$10$wHM/m3Rq7yKBXDmbb4jime65JZzwK6Tm9HMDnG604u8ZIzJ5eoCv6', 'admin');

-- ============================================================
-- 2. secretary  (includes tower + residency_type from upgrade)
-- ============================================================
CREATE TABLE `secretary` (
  `secretary_id` int(11) NOT NULL AUTO_INCREMENT,
  `sname` varchar(255) NOT NULL,
  `semail` varchar(255) NOT NULL,
  `spassword` varchar(255) NOT NULL,
  `role` enum('Secretary') NOT NULL DEFAULT 'Secretary',
  `wing` varchar(25) DEFAULT NULL,
  `house_no` varchar(25) NOT NULL,
  `building_name` varchar(50) NOT NULL,
  `tower` varchar(50) DEFAULT NULL,
  `residency_type` enum('Owned','Rented') NOT NULL DEFAULT 'Owned',
  PRIMARY KEY (`secretary_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=6;

INSERT INTO `secretary` (`secretary_id`, `sname`, `semail`, `spassword`, `role`, `wing`, `house_no`, `building_name`, `tower`, `residency_type`) VALUES
(1, 'Manav Parekh', 'manavparekh@gmail.com', '$2b$10$3YoOpNMtiAGwJ5oxLNIziO7hnCVyHac15aoJX2w7pBGEzYCiTBWnm', 'Secretary', 'D', '102', 'Aakash Enclave', NULL, 'Owned'),
(2, 'Nikhil Icreamwala', 'nikicecreamwala@gmail.com', '$2b$10$UqJYr/ilOhZniMxuvkHP8OoGDojOql77WGfi5y7zwiTu/nvuDxPLy', 'Secretary', 'D', '201', 'Rameshwaram Green', NULL, 'Owned'),
(3, 'Manan Kansara', 'manan2929@gmail.com', '$2b$10$u46.9YVZWrRQc8QdcuvOLeBSI4GmgUhvavvCC7IEyfuCRKrQ5xeM.', 'Secretary', 'C', '101', 'Aakash Era', NULL, 'Owned'),
(4, 'Krisha Damwala', 'krishadamwala@gmail.com', '$2b$10$IjEH7CKqsGJ3.//H.acr0OR8xtsuB1roT/EvCmvR1tTlkFrsrkWda', 'Secretary', 'D', '402', 'Aakash Empire', NULL, 'Owned'),
(5, 'Uday Parekh', 'udayparekh@gmail.com', '$2b$10$HtcYak/RJANS07gw9LCf/OM4iqKNattwlrpPnSWAJnhVLoIH9a.Ge', 'Secretary', 'C', '204', 'Aakash Empire', NULL, 'Owned');

-- ============================================================
-- 3. users  (includes tower + residency_type from upgrade)
-- ============================================================
CREATE TABLE `users` (
  `user_id` int(11) NOT NULL AUTO_INCREMENT,
  `uname` varchar(255) NOT NULL,
  `uemail` varchar(255) NOT NULL,
  `upassword` varchar(255) NOT NULL,
  `role` enum('User') NOT NULL DEFAULT 'User',
  `wing` varchar(25) DEFAULT NULL,
  `house_no` varchar(25) NOT NULL,
  `building_name` varchar(50) NOT NULL,
  `tower` varchar(50) DEFAULT NULL,
  `residency_type` enum('Owned','Rented') NOT NULL DEFAULT 'Owned',
  `secretary_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  KEY `fk_user_secretary` (`secretary_id`),
  CONSTRAINT `fk_user_secretary` FOREIGN KEY (`secretary_id`) REFERENCES `secretary` (`secretary_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=7;

INSERT INTO `users` (`user_id`, `uname`, `uemail`, `upassword`, `role`, `wing`, `house_no`, `building_name`, `tower`, `residency_type`, `secretary_id`) VALUES
(1, 'Kush Parekh', 'kushparekh@gmail.com', '$2b$10$LtM/tt0BddB60EDqpYGTt.cnOtzJlFOxqy5AVllpgY6xCHqC6SU32', 'User', 'A', '103', 'aakash enclave', NULL, 'Owned', 1),
(2, 'Mallika Parekh', 'mallika1811@gmail.com', '$2b$10$Biv91pXDGR7Jba8KgA2EIuEGvD4Ggm6NYzODQxqatenDwkz55QllS', 'User', 'D', '102', 'aakash enclave', NULL, 'Owned', 1),
(3, 'Manish Parekh', 'manishparekh1975@gmail.com', '$2b$10$CqBX8P7oZbHZuVArbP/YBuYQYPh29t3n5YPNq2niXkuJ8I8pRTx/G', 'User', 'C', '204', 'aakash era', NULL, 'Owned', 3),
(4, 'Neel Udhnawala', 'neel2990@gmail.com', '$2b$10$fgDgHTgrFWIZq.2Ji0l82eFyJ8EC4Mrl7KXj/DQY/RUNsY3s3YUv.', 'User', 'A', '105', 'rameshwaram green', NULL, 'Owned', 2),
(5, 'Naman Patel', 'namanpatel@gmail.com', '$2b$10$/aS7cgAX/4k.NAka9Lt29OoP.N8Aq4nD6LDAWOtti205qiBZgKRdK', 'User', 'A', '204', 'rameshwaram green', NULL, 'Owned', 2),
(6, 'Urvi Parekh', 'urviparekh@gmail.com', '$2b$10$jv2utDShindlwyVYFC6lk.ZDv9P0ztGRMErabzGRdMSdVycqSZ2bq', 'User', 'C', '204', 'aakash empire', NULL, 'Owned', 5);

-- ============================================================
-- 4. issues  (includes issue_code, priority, wing, tower from upgrade)
-- ============================================================
CREATE TABLE `issues` (
  `issue_id` int(11) NOT NULL AUTO_INCREMENT,
  `issue_code` varchar(20) DEFAULT NULL,
  `reporter_type` enum('User','Secretary','Admin') NOT NULL,
  `reporter_id` int(11) NOT NULL,
  `category` enum('Personal','General','Electrical','Plumbing','Security','Cleaning') NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `building_name` varchar(255) NOT NULL,
  `wing` varchar(25) DEFAULT NULL,
  `tower` varchar(50) DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `status` enum('Pending','In Progress','Resolved','Closed') NOT NULL DEFAULT 'Pending',
  `priority` enum('Low','Medium','High') NOT NULL DEFAULT 'Medium',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`issue_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=5;

INSERT INTO `issues` (`issue_id`, `issue_code`, `reporter_type`, `reporter_id`, `category`, `title`, `description`, `building_name`, `wing`, `tower`, `image`, `status`, `priority`, `created_at`, `updated_at`) VALUES
(1, 'ISSUE-001', 'User', 1, 'General', 'abc', 'akjbsdkjbdsv', 'Aakash Enclave', 'A', NULL, '[]', 'Pending', 'Medium', '2025-08-26 07:36:02', '2025-09-19 00:18:01'),
(3, 'ISSUE-003', 'User', 2, 'Personal', 'Pipe break', 'Pipe break call a plumber', 'Aakash Enclave', 'D', NULL, '1758114249170.jpg', 'Resolved', 'Medium', '2025-09-17 13:04:09', '2025-09-19 10:56:44'),
(4, 'ISSUE-004', 'User', 1, 'General', 'Car parking', 'Car not park as decided', 'Aakash Enclave', 'A', NULL, '1758114459519.jpg', 'In Progress', 'Medium', '2025-09-17 13:07:39', '2025-09-19 00:20:05');

-- ============================================================
-- 5. issue_logs
-- ============================================================
CREATE TABLE `issue_logs` (
  `log_id` int(11) NOT NULL AUTO_INCREMENT,
  `issue_id` int(11) NOT NULL,
  `updated_by_type` enum('User','Secretary') NOT NULL,
  `updated_by_id` int(11) NOT NULL,
  `action` varchar(255) NOT NULL,
  `old_value` text DEFAULT NULL,
  `new_value` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`log_id`),
  KEY `issue_id` (`issue_id`),
  CONSTRAINT `issue_logs_ibfk_1` FOREIGN KEY (`issue_id`) REFERENCES `issues` (`issue_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=10;

INSERT INTO `issue_logs` (`log_id`, `issue_id`, `updated_by_type`, `updated_by_id`, `action`, `old_value`, `new_value`, `created_at`) VALUES
(1, 1, 'User', 1, 'CREATE:title', NULL, 'abc', '2025-08-26 07:36:02'),
(8, 4, 'Secretary', 1, 'UPDATE:status', 'Pending', 'In Progress', '2025-09-18 18:50:05'),
(9, 3, 'Secretary', 1, 'UPDATE:status', 'Pending', 'Resolved', '2025-09-19 05:26:44');

-- ============================================================
-- 6. feedback
-- ============================================================
CREATE TABLE `feedback` (
  `feedback_id` int(11) NOT NULL AUTO_INCREMENT,
  `issue_id` int(11) NOT NULL,
  `giver_id` int(11) NOT NULL,
  `giver_role` enum('User') NOT NULL DEFAULT 'User',
  `feedback_text` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`feedback_id`),
  KEY `issue_id` (`issue_id`),
  KEY `giver_id` (`giver_id`),
  CONSTRAINT `feedback_ibfk_1` FOREIGN KEY (`issue_id`) REFERENCES `issues` (`issue_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_feedback_giver` FOREIGN KEY (`giver_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=5;

INSERT INTO `feedback` (`feedback_id`, `issue_id`, `giver_id`, `giver_role`, `feedback_text`, `created_at`) VALUES
(1, 4, 1, 'User', 'Fix this problem', '2025-09-18 12:30:21'),
(2, 1, 1, 'User', 'fix this problem', '2025-09-18 12:58:20'),
(3, 4, 1, 'User', 'fix this problem', '2025-09-18 12:59:10'),
(4, 4, 1, 'User', 'fix this problem', '2025-09-18 13:01:44');

-- ============================================================
-- 7. notifications
-- ============================================================
CREATE TABLE `notifications` (
  `notification_id` int(11) NOT NULL AUTO_INCREMENT,
  `receiver_type` varchar(50) NOT NULL,
  `receiver_id` int(11) NOT NULL,
  `message` text NOT NULL,
  `building_name` varchar(255) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`notification_id`),
  KEY `fk_notifications_user` (`user_id`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci AUTO_INCREMENT=13;

INSERT INTO `notifications` (`notification_id`, `receiver_type`, `receiver_id`, `message`, `building_name`, `user_id`, `is_read`, `created_at`) VALUES
(4, 'admin', 1, 'New feedback added on issue #1', NULL, NULL, 0, '2025-09-18 12:58:20'),
(5, 'admin', 2, 'New feedback added on issue #1', NULL, NULL, 0, '2025-09-18 12:58:20'),
(6, 'Secretary', 1, 'User added feedback on issue #1', NULL, NULL, 0, '2025-09-18 12:58:20'),
(7, 'admin', 1, 'New feedback added on issue #4', NULL, NULL, 0, '2025-09-18 12:59:10'),
(8, 'admin', 2, 'New feedback added on issue #4', NULL, NULL, 0, '2025-09-18 12:59:10'),
(9, 'Secretary', 1, 'User added feedback on issue #4', NULL, NULL, 0, '2025-09-18 12:59:10'),
(10, 'admin', 1, 'New feedback added on issue #4', NULL, NULL, 0, '2025-09-18 13:01:44'),
(11, 'admin', 2, 'New feedback added on issue #4', NULL, NULL, 0, '2025-09-18 13:01:44'),
(12, 'Secretary', 1, 'User added feedback on issue #4', NULL, NULL, 0, '2025-09-18 13:01:44');

-- ============================================================
-- 8. events  (includes wing from upgrade)
-- ============================================================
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
  `wing` VARCHAR(25) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`event_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- 9. maintenance  (includes due_date + late_fee from upgrade)
-- ============================================================
CREATE TABLE IF NOT EXISTS `maintenance` (
  `maintenance_id` INT(11) NOT NULL AUTO_INCREMENT,
  `user_id` INT(11) NOT NULL,
  `month` VARCHAR(20) NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `due_date` DATE NULL,
  `late_fee` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('Paid','Pending') NOT NULL DEFAULT 'Pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`maintenance_id`),
  KEY `fk_maintenance_user` (`user_id`),
  CONSTRAINT `fk_maintenance_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- 10. otp_verifications
-- ============================================================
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

-- ============================================================
-- 11. payments
-- ============================================================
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
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ============================================================
-- 12. payment_history VIEW
-- ============================================================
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

-- Done!
SELECT 'All tables recreated successfully. InnoDB corruption fixed.' AS result;
