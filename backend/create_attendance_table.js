const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "issue_tracking"
  });
  await db.query(`
    CREATE TABLE IF NOT EXISTS event_attendance (
      id INT AUTO_INCREMENT PRIMARY KEY,
      event_id INT NOT NULL,
      user_id INT NOT NULL,
      status VARCHAR(20) NOT NULL,
      members INT DEFAULT 0,
      wing VARCHAR(50),
      house_no VARCHAR(50),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_user_event (user_id, event_id),
      FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    )
  `);
  console.log("Table created");
  process.exit(0);
})();
