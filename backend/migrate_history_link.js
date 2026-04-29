const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost", user: "root", password: "", database: "issue_tracking"
  });
  
  try {
    await db.query("ALTER TABLE maintenance ADD COLUMN payment_record_id INT");
    console.log("✅ payment_record_id column added to maintenance.");
  } catch (e) {
    if (e.code === "ER_DUP_FIELDNAME") console.log("ℹ️  payment_record_id already exists.");
    else console.error("❌", e.message);
  }

  process.exit(0);
})();
