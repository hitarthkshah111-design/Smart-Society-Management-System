const mysql = require("mysql2/promise");

async function createRulesTable() {
  const db = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "issue_tracking"
  });

  await db.query(`
    CREATE TABLE IF NOT EXISTS rules (
      rule_id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      category ENUM('General','Building','Security','Maintenance','Events','Parking','Other') DEFAULT 'General',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  console.log("✅ 'rules' table created successfully.");

  await db.end();
}

createRulesTable().catch(console.error);
