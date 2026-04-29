const mysql = require("mysql2/promise");

async function fixEnum() {
  const db = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "issue_tracking"
  });

  // Check current ENUM values
  const [cols] = await db.query(`
    SELECT COLUMN_TYPE 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'issue_tracking' 
      AND TABLE_NAME = 'otp_verifications' 
      AND COLUMN_NAME = 'purpose'
  `);
  console.log("Current purpose column type:", cols[0]?.COLUMN_TYPE);

  // Alter to include 'reset'
  await db.query(`
    ALTER TABLE otp_verifications 
    MODIFY COLUMN purpose ENUM('signup','update','reset') NOT NULL DEFAULT 'signup'
  `);
  console.log("✅ ENUM updated to include 'signup', 'update', 'reset'");

  await db.end();
}

fixEnum().catch(console.error);
