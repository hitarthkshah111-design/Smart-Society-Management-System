// Verify that a new 'update' purpose OTP now saves correctly
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost', user: 'root', password: '', database: 'issue_tracking'
  });

  // Insert a test OTP with purpose='update' to confirm enum now accepts it
  const testOtp = '999999';
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await conn.query(
    "INSERT INTO otp_verifications (email, otp, purpose, expires_at) VALUES (?, ?, 'update', ?)",
    ['test@verify.com', testOtp, expiresAt]
  );

  const [rows] = await conn.query(
    "SELECT otp_id, email, otp, purpose, used, expires_at, (expires_at > NOW()) as is_valid FROM otp_verifications WHERE email = 'test@verify.com' ORDER BY created_at DESC LIMIT 1"
  );

  console.log('Test OTP record:', JSON.stringify(rows[0], null, 2));

  if (rows[0].purpose === 'update' && rows[0].is_valid === 1) {
    console.log('✅ CONFIRMED: OTP now stores purpose=update correctly and is valid!');
  } else {
    console.log('❌ Still broken. purpose =', rows[0].purpose, 'is_valid =', rows[0].is_valid);
  }

  // Clean up test record
  await conn.query("DELETE FROM otp_verifications WHERE email = 'test@verify.com'");
  await conn.end();
})().catch(e => console.error('ERROR:', e.message));
