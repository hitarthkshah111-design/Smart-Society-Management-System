-- ============================================================
-- Fix Missing Columns After XAMPP Restore
-- Run this in phpMyAdmin or MySQL CLI
-- ============================================================

USE issue_tracking;

-- ============================================================
-- 1. FIX: issues table - add missing wing, tower, priority, issue_code
-- ============================================================

-- Add 'wing' column if missing
ALTER TABLE issues
  ADD COLUMN IF NOT EXISTS wing VARCHAR(10) DEFAULT NULL AFTER building_name;

-- Add 'tower' column if missing
ALTER TABLE issues
  ADD COLUMN IF NOT EXISTS tower VARCHAR(10) DEFAULT NULL AFTER wing;

-- Add 'priority' column if missing
ALTER TABLE issues
  ADD COLUMN IF NOT EXISTS priority ENUM('Low','Medium','High') DEFAULT 'Medium' AFTER status;

-- Add 'issue_code' column if missing
ALTER TABLE issues
  ADD COLUMN IF NOT EXISTS issue_code VARCHAR(20) DEFAULT NULL AFTER issue_id;

-- Backfill issue_code for existing rows that don't have one
UPDATE issues SET issue_code = CONCAT('ISSUE-', LPAD(issue_id, 3, '0')) WHERE issue_code IS NULL;

-- ============================================================
-- 2. FIX: notifications table - add missing secretary_id column
-- ============================================================

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS secretary_id INT DEFAULT NULL AFTER user_id;

-- ============================================================ 
-- 3. FIX: secretary table - add missing 'status' and 'updated_at' if missing
-- ============================================================

ALTER TABLE secretary
  ADD COLUMN IF NOT EXISTS status ENUM('active','inactive') DEFAULT 'active' AFTER role;

ALTER TABLE secretary
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE secretary
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- ============================================================
-- 4. FIX: users table - add missing 'tower' if somehow missing
-- ============================================================

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS tower VARCHAR(10) DEFAULT NULL AFTER building_name;

-- ============================================================
-- 5. FIX: events table - ensure 'wing' exists
-- ============================================================

ALTER TABLE events
  ADD COLUMN IF NOT EXISTS wing VARCHAR(10) DEFAULT NULL AFTER building_name;

-- ============================================================
-- Verify - show column counts per table
-- ============================================================
SELECT TABLE_NAME, COUNT(*) AS column_count
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'issue_tracking'
GROUP BY TABLE_NAME
ORDER BY TABLE_NAME;
