const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost", user: "root", password: "", database: "issue_tracking"
  });
  
  // Add advance_months to users table
  try {
    await db.query("ALTER TABLE users ADD COLUMN advance_months INT DEFAULT 0");
    console.log("✅ advance_months column added to users.");
  } catch (e) {
    if (e.code === "ER_DUP_FIELDNAME") console.log("ℹ️  advance_months already exists.");
    else { console.error("❌", e.message); }
  }

  // Add flat_type to users table
  try {
    await db.query("ALTER TABLE users ADD COLUMN flat_type ENUM('owned', 'rented') DEFAULT 'owned'");
    console.log("✅ flat_type column added to users.");
    // Migrate data from residency_type if possible
    await db.query("UPDATE users SET flat_type = 'rented' WHERE residency_type = 'Rented'");
    await db.query("UPDATE users SET flat_type = 'owned' WHERE residency_type = 'Owned'");
    console.log("✅ Migrated data from residency_type to flat_type.");
  } catch (e) {
    if (e.code === "ER_DUP_FIELDNAME") console.log("ℹ️  flat_type already exists.");
    else { console.error("❌", e.message); }
  }

  // Ensure payments table has months_paid column
  try {
    await db.query("ALTER TABLE payments ADD COLUMN months_paid INT DEFAULT 1");
    console.log("✅ months_paid column added to payments.");
  } catch (e) {
    if (e.code === "ER_DUP_FIELDNAME") console.log("ℹ️  months_paid already exists.");
    else if (e.code === "ER_NO_SUCH_TABLE") {
      await db.query(`
        CREATE TABLE IF NOT EXISTS payments (
          id INT AUTO_INCREMENT PRIMARY KEY,
          user_id INT NOT NULL,
          months_paid INT DEFAULT 1,
          amount_paid DECIMAL(10,2) NOT NULL,
          payment_id VARCHAR(100),
          order_id VARCHAR(100),
          payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        )
      `);
      console.log("✅ payments table created.");
    } else { console.error("❌", e.message); }
  }

  console.log("✅ Migration complete.");
  process.exit(0);
})();
