const mysql = require("mysql2/promise");
(async () => {
  const db = await mysql.createConnection({
    host: "localhost", user: "root", password: "", database: "issue_tracking"
  });
  
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS event_attendance (
        attendance_id INT AUTO_INCREMENT PRIMARY KEY,
        event_id INT NOT NULL,
        user_id INT NOT NULL,
        guest_type ENUM('Resident', 'Guest') NOT NULL DEFAULT 'Resident',
        attendees INT NOT NULL DEFAULT 1,
        contact_number VARCHAR(15),
        food_preference ENUM('Jain', 'Regular') NOT NULL DEFAULT 'Regular',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY \`unique_attendance\` (event_id, user_id),
        FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
    `);
    console.log("✅ event_attendance table created.");
  } catch (e) {
    console.error("❌", e.message);
  }

  process.exit(0);
})();
