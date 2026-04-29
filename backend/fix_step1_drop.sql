-- ============================================================
-- STEP 1: Force-drop all corrupted tables
-- Run this FIRST in phpMyAdmin on the `issue_tracking` database
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- These statements are intentionally split so phpMyAdmin runs
-- each one even if a previous one has an error.
-- If any DROP fails, just skip it and continue.

DROP TABLE IF EXISTS `payment_history`;
DROP VIEW IF EXISTS `payment_history`;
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

SELECT 'Step 1 complete. Now run fix_step2_create.sql' AS result;
