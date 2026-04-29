const mysql = require('mysql2/promise');

async function migrate() {
  const db = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'issue_tracking'
  });

  console.log("Connected to database for table upgrade...");

  try {
    // Drop old table to ensure we have the new schema
    console.log("Dropping old 'event_attendance' table...");
    await db.query(`DROP TABLE IF EXISTS event_attendance`);

    console.log("Creating new 'event_attendance' table with updated schema...");
    const createTableQuery = `
      CREATE TABLE event_attendance (
        attendance_id INT AUTO_INCREMENT PRIMARY KEY,
        event_id INT NOT NULL,
        user_id INT NOT NULL,
        guest_type ENUM('Resident', 'Guest') NOT NULL DEFAULT 'Resident',
        attendees INT NOT NULL DEFAULT 1,
        contact_number VARCHAR(15),
        food_preference ENUM('Jain', 'Regular') NOT NULL DEFAULT 'Regular',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_participation (event_id, user_id),
        FOREIGN KEY (event_id) REFERENCES events(event_id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
      )
    `;
    await db.query(createTableQuery);

    console.log("✅ Table 'event_attendance' upgraded successfully.");
  } catch (err) {
    console.error("❌ Error during migration:", err.message);
  } finally {
    await db.end();
  }
}

migrate();
