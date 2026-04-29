const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'issue_tracking'
});

async function run() {
  try {
    console.log('Updating issues category enum...');
    const [result] = await connection.promise().query("ALTER TABLE `issues` MODIFY COLUMN `category` ENUM('Personal','General','Electrical','Plumbing','Security','Cleaning') NOT NULL");
    console.log('Successfully updated category enum.', result);
  } catch (err) {
    console.error('Error updating category enum:', err);
  } finally {
    connection.end();
  }
}

run();
