const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'issue_tracking'
  });

  try {
    // Add 'update' to the purpose enum
    await conn.query(
      "ALTER TABLE otp_verifications MODIFY COLUMN purpose ENUM('signup','forgot_password','update') NOT NULL DEFAULT 'signup'"
    );
    console.log('✅ SUCCESS: purpose ENUM updated to include update');

    // Verify
    const [cols] = await conn.query("SHOW COLUMNS FROM otp_verifications WHERE Field = 'purpose'");
    console.log('New column definition:', cols[0].Type);

    // Show recent OTP records after fix
    const [rows] = await conn.query(
      "SELECT otp_id, email, otp, purpose, used, expires_at, NOW() as server_now FROM otp_verifications ORDER BY created_at DESC LIMIT 5"
    );
    console.log('Recent OTP records:', JSON.stringify(rows, null, 2));

  } finally {
    await conn.end();
  }
})().catch(e => console.error('ERROR:', e.message));
