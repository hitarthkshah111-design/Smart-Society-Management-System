const mysql = require('mysql2/promise');
(async () => {
  const conn = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'issue_tracking' });
  const [rows] = await conn.query("SELECT * FROM otp_verifications WHERE email LIKE '%krunals%' ORDER BY created_at DESC LIMIT 5");
  console.log(JSON.stringify(rows, null, 2));
  await conn.end();
})().catch(console.error);
