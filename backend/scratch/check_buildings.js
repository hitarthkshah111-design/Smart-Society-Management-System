const mysql = require("mysql2/promise");

async function checkBuildings() {
  const db = await mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "issue_tracking"
  });

  const [rows] = await db.query("SELECT DISTINCT building_name FROM secretary");
  console.log("Buildings in Secretary table:", rows);

  const [all] = await db.query("SELECT * FROM secretary");
  console.log("Total secretaries:", all.length);
  
  await db.end();
}

checkBuildings().catch(console.error);
