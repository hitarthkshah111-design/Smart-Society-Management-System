const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost", user: "root", password: "", database: "issue_tracking"
  });
  
  try {
    // Adding payment_months to store list of month IDs or names associated with a payment
    await db.query("ALTER TABLE payments ADD COLUMN payment_months JSON");
    console.log("✅ payment_months (JSON) column added to payments.");
  } catch (e) {
    if (e.code === "ER_DUP_FIELDNAME") console.log("ℹ️  payment_months already exists.");
    else console.error("❌", e.message);
  }

  process.exit(0);
})();
