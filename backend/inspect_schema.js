const mysql = require('mysql2/promise');
async function run() {
  const db = await mysql.createConnection({ host: 'localhost', user: 'root', password: '', database: 'issue_tracking' });
  const [rows] = await db.query('DESCRIBE issues');
  console.log(JSON.stringify(rows, null, 2));
  await db.end();
}
run();
