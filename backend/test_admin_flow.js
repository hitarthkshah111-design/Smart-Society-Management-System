const axios = require('axios');
const mysql = require('mysql2/promise');

(async () => {
  // Directly simulate sending OTP for update and verifying it
  const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'issue_tracking' });
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  await conn.query("INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, ?, ?)", ['test_admin_flow@test.com', '123123', 'update', expiresAt]);

  const [rows] = await conn.query("SELECT * FROM otp_verifications WHERE email='test_admin_flow@test.com'");
  console.log('Inserted OTP:', rows[0]);
  
  await conn.query("DELETE FROM otp_verifications WHERE email='test_admin_flow@test.com'");
  await conn.end();
})();
