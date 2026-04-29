const mysql = require("mysql2/promise");
const fs = require("fs");
const path = require("path");

async function run() {
  const connection = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "issue_tracking",
    multipleStatements: true
  });

  console.log("Connected to database...");

  try {
    const sql = fs.readFileSync(path.join(__dirname, "upgrade_schema.sql"), "utf8");
    await connection.query(sql);
    console.log("Migration executed successfully.");
  } catch (error) {
    console.error("Migration error:", error);
  } finally {
    await connection.end();
  }
}
run();
