const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'issue_tracking'
});

connection.query('DESCRIBE issues', (err, rows) => {
  if (err) {
    console.error('Error describing issues table:', err);
  } else {
    console.log('Columns in issues table:');
    rows.forEach(row => console.log(`- ${row.Field} (${row.Type})`));
  }
  connection.end();
});
