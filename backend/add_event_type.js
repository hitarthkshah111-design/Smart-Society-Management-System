const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost", user: "root", password: "", database: "issue_tracking"
  });
  // Add event_type column to events table if it doesn't exist
  try {
    await db.query("ALTER TABLE events ADD COLUMN IF NOT EXISTS event_type VARCHAR(20) DEFAULT 'society'");
    console.log("✅ event_type column added to events table (or already exists).");
  } catch (e) {
    // MySQL < 8.0.31 doesn't support IF NOT EXISTS on columns
    try {
      await db.query("ALTER TABLE events ADD COLUMN event_type VARCHAR(20) DEFAULT 'society'");
      console.log("✅ event_type column added to events table.");
    } catch (e2) {
      if (e2.code === "ER_DUP_FIELDNAME") {
        console.log("ℹ️  event_type column already exists — skipped.");
      } else {
        console.error("❌ Error:", e2.message);
      }
    }
  }
  process.exit(0);
})();
