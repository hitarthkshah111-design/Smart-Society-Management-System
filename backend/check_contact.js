const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'issue_tracking'
  });
  const [rows] = await conn.query("SELECT sname, semail, contact_number FROM secretary WHERE sname LIKE '%Hitarth%'");
  console.log(JSON.stringify(rows, null, 2));
  await conn.end();
})().catch(console.error);
